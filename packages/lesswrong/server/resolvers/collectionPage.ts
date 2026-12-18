import { PostsViews } from "@/lib/collections/posts/views";
import { loadByIds, primeLoader } from "@/lib/loaders";
import { accessFilterMultiple, accessFilterSingle } from "@/lib/utils/schemaUtils";
import { viewTermsToQuery } from "@/lib/utils/viewUtils";
import type { CollectionViewSet } from "@/lib/views/collectionViewSet";
import { postgresIdentifier } from "@/server/sql/Query";
import SelectQuery from "@/server/sql/SelectQuery";
import { getSqlClientOrThrow } from "@/server/sql/sqlClient";
import { createHash } from "crypto";
import { z } from "zod";

// The GraphQL inputs allow only the applicable subset of these fields on each collection.
export interface CollectionWhere extends PostWhereInput, CommentWhereInput, UserWhereInput, TagWhereInput {}

function decodeCursor(cursor: string, key: string) {
  try {
    const json = Buffer.from(cursor, "base64url");
    if (json.toString("base64url") !== cursor) throw new Error();
    const [, time, id] = z.tuple([z.literal(key), z.iso.datetime(), z.string()]).parse(JSON.parse(json.toString()));
    return { time, id };
  } catch {
    throw new Error("Invalid cursor for this collection and where filter");
  }
}

async function getPageFilter<N extends CollectionNameString>(
  viewSet: CollectionViewSet<N, Record<string, ViewFunction<N>>>,
  where: CollectionWhere,
  context: ResolverContext,
  argOffset: number,
  limit?: number,
) {
  const { selector, options } = await viewTermsToQuery<CollectionNameString>(viewSet, { limit }, undefined, context);
  const { ids, userIds, slugs, postIds, tagId, postedAt, createdAt } = where;
  const range = postedAt ?? createdAt;
  const filters = {
    ...(ids && { _id: { $in: ids } }),
    ...(userIds && { userId: { $in: userIds } }),
    ...(slugs && { slug: { $in: slugs } }),
    ...(postIds && { postId: { $in: postIds } }),
    ...((range?.gte || range?.lt) && {
      [postedAt ? "postedAt" : "createdAt"]: {
        ...(range.gte && { $gte: range.gte }),
        ...(range.lt && { $lt: range.lt }),
      },
    }),
  };
  const combined = Object.keys(filters).length ? { $and: [selector, filters] } : selector;
  const query = new SelectQuery<DbObject>(context[viewSet.collectionName].getTable());
  const { sql, args } = query.compileAtoms(query.compileSelector(combined), argOffset);
  const whereClause = sql || "TRUE";
  if (tagId == null) return { sql: whereClause, args, limit: options.limit };

  // Pass tagId as a parameter so it's always a single JSON key, even if it contains a dot.
  const tagIdParam = argOffset + args.length + 1;
  return {
    sql: `${whereClause} AND ("tagRelevance" -> $${tagIdParam}::text)::integer >= 1`,
    args: [...args, tagId],
    limit: options.limit,
  };
}

export async function getCollectionPage<N extends CollectionNameString>(
  viewSet: CollectionViewSet<N, Record<string, ViewFunction<N>>>,
  { where, cursor, limit: requestedLimit }: { where: CollectionWhere, cursor?: string, limit?: number },
  context: ResolverContext,
) {
  type Doc = ObjectsByCollectionName[N];
  const { collectionName } = viewSet;
  const table = postgresIdentifier(context[collectionName].getTable().getName());
  const date = collectionName === "Posts" || collectionName === "Comments" ? '"postedAt"' : '"createdAt"';
  const key = createHash("sha256").update(JSON.stringify([context.forumType, collectionName, where])).digest("base64url");
  let after = cursor == null ? null : decodeCursor(cursor, key);

  // The first three parameters are the batch size, timestamp and _id.
  const { sql: filterWhereClause, args: filterArgs, limit } = await getPageFilter(viewSet, where, context, 3, requestedLimit ?? 100);
  const postFilter = where.post && await getPageFilter(PostsViews, where.post, context, 3 + filterArgs.length);
  const results: Partial<Doc>[] = [];
  let nextCursor: string | null = null;
  let batchSize = limit + 1;

  // Keep the timestamp as a string for the cursor. Converting to a JS Date loses microseconds.
  while (true) {
    const rows = await getSqlClientOrThrow().any<Doc & { cursorTime: string, postId?: string | null }>(`
      -- getCollectionPage
      SELECT *, to_char(${date} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "cursorTime"
      FROM ${table}
      WHERE ${filterWhereClause}
        AND ($2::timestamptz IS NULL OR (${date}, "_id") < ($2::timestamptz, $3))
        ${postFilter ? `AND "postId" IN (SELECT _id FROM "Posts" WHERE ${postFilter.sql})` : ""}
      ORDER BY ${date} DESC, "_id" DESC
      LIMIT $1
    `, [batchSize, after?.time, after?.id, ...filterArgs, ...(postFilter?.args ?? [])]);

    // A comment can be readable even when its post isn't (e.g. a logged-in-only post).
    // The subquery applies the posts view, but we still need the document access check.
    let candidates = rows;
    if (where.post) {
      const postIds = [...new Set(rows.flatMap(row => row.postId ? [row.postId] : []))];
      const posts = await loadByIds(context, "Posts", postIds);
      const readablePosts = await accessFilterMultiple(context.currentUser, "Posts", posts, context);
      const readablePostIds = new Set(readablePosts.map(post => post._id));
      candidates = rows.filter(row => row.postId && readablePostIds.has(row.postId));
    }
    const visible = await Promise.all(candidates.map(row => accessFilterSingle(context.currentUser, collectionName, row, context)));
    for (const [index, doc] of visible.entries()) {
      if (!doc) continue;
      // Only return a cursor if there's another result the reader can see.
      if (results.length === limit) return { results, nextCursor };
      primeLoader(context, collectionName, candidates[index]);
      results.push(doc);
      if (results.length === limit) {
        nextCursor = Buffer.from(JSON.stringify([key, candidates[index].cursorTime, doc._id])).toString("base64url");
      }
    }
    if (rows.length < batchSize) return { results, nextCursor: null };
    const last = rows[rows.length - 1];
    after = { time: last.cursorTime, id: last._id };
    // Fetch what's still missing, in batches of at least 50 in case many rows aren't readable.
    batchSize = Math.max(50, limit + 1 - results.length);
  }
}
