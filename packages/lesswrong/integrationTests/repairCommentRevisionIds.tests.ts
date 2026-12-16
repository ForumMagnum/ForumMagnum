import "./integrationTestSetup";
import { createDummyComment, createDummyPost, createDummyRevision, createDummyUser } from "./utils";
import { getStoredOriginalContentsForRevision } from "@/lib/collections/revisions/helpers";
import { getDenormalizedEditableResolver } from "@/lib/editor/make_editable";
import { sleep } from "@/lib/helpers";
import { checkRemainingCommentRevisionIds, repairCommentRevisionIds } from "@/scripts/repairCommentRevisionIds";
import { Comments } from "@/server/collections/comments/collection";
import { updateComment } from "@/server/collections/comments/mutations";
import { getSqlClientOrThrow } from "@/server/sql/sqlClient";
import { createAdminContext, createAnonymousContext } from "@/server/vulcan-lib/createContexts";

const originalContents = { type: "markdown", data: "A **historical** comment" } as const;

async function legacyComment(user: DbUser, post: DbPost) {
  const comment = await createDummyComment(user, { postId: post._id, contents: { originalContents } });
  if (!comment.contents_latest) throw new Error("Expected a revision");
  const db = getSqlClientOrThrow();
  await db.none(`
    UPDATE "Comments" c SET contents_latest = NULL,
      contents = c.contents || jsonb_build_object('originalContents', o."originalContents")
    FROM "Revisions" r JOIN "RevisionOriginalContents" o ON o._id = r."originalContentsId"
    WHERE c._id = $(id) AND r._id = c.contents_latest
  `, { id: comment._id });
  return { id: comment._id, revisionId: comment.contents_latest };
}

async function readComment(id: string) {
  const context = createAnonymousContext();
  const comment = await context.loaders.Comments.load(id);
  if (!comment) throw new Error("Expected a comment");
  const revision = await getDenormalizedEditableResolver("Comments", "contents")(comment, {}, context);
  const source = revision && await getStoredOriginalContentsForRevision(revision, context);
  return { latestRevisionId: comment.contents_latest, contents: comment.contents, source };
}

it("repairs only the missing revision ID, preserves reads and allows a subsequent edit", async () => {
  const user = await createDummyUser({ isAdmin: true });
  const post = await createDummyPost(user);
  const { id, revisionId } = await legacyComment(user, post);
  const before = await readComment(id);
  expect(before).toMatchObject({ latestRevisionId: null, source: originalContents });
  expect(await repairCommentRevisionIds()).toMatchObject({ matched: 1, repaired: 0 });
  expect(await readComment(id)).toEqual(before);
  expect(await repairCommentRevisionIds({ dryRun: false })).toMatchObject({ matched: 1, repaired: 1 });
  expect(await readComment(id)).toEqual({ ...before, latestRevisionId: revisionId });
  expect(await repairCommentRevisionIds({ dryRun: false })).toMatchObject({ matched: 0, repaired: 0 });

  await updateComment({
    selector: { _id: id },
    data: { contents: { originalContents: { type: "markdown", data: "Revised comment" } } },
  }, createAdminContext({ currentUser: user }));
  const edited = await readComment(id);
  expect(edited.source?.data).toBe("Revised comment");
  expect(edited.latestRevisionId).not.toBe(revisionId);
});

it("resumes after the last scanned comment, including a batch with no matching revision", async () => {
  const user = await createDummyUser();
  const post = await createDummyPost(user);
  const comments = [await legacyComment(user, post), await legacyComment(user, post), await legacyComment(user, post)];
  const [first, second, third] = await Comments.find(
    { _id: { $in: comments.map(comment => comment.id) } }, { sort: { _id: 1 } }, { _id: 1 }
  ).fetch();
  await Comments.rawUpdateOne({ _id: second._id }, { $set: { "contents.originalContents.data": "Different" } });

  expect(await checkRemainingCommentRevisionIds()).toEqual({ scanned: 3, matched: 2 });
  const partial = await repairCommentRevisionIds({ dryRun: false, batchSize: 1, limit: 2 });
  expect(partial).toEqual({ scanned: 2, matched: 1, repaired: 1, lastId: second._id });
  expect((await readComment(first._id)).latestRevisionId).toBeTruthy();
  expect((await readComment(third._id)).latestRevisionId).toBeNull();
  const resumed = await repairCommentRevisionIds({ afterId: partial.lastId, dryRun: false });
  expect(resumed).toEqual({ scanned: 1, matched: 1, repaired: 1, lastId: third._id });
  expect(await checkRemainingCommentRevisionIds()).toEqual({ scanned: 1, matched: 0 });
  expect((await readComment(second._id)).latestRevisionId).toBeNull();
});

it("skips tied matches, stale versions, different editor content and private parents", async () => {
  const user = await createDummyUser({ isAdmin: true });
  const post = await createDummyPost(user);
  const ambiguous = await legacyComment(user, post);
  const stale = await legacyComment(user, post);
  const different = await legacyComment(user, post);
  const hidden = await legacyComment(user, await createDummyPost(user, { onlyVisibleToLoggedIn: true }));
  const context = createAnonymousContext();
  for (const document of [ambiguous, stale]) {
    const revision = await context.loaders.Revisions.load(document.revisionId);
    if (!revision) throw new Error("Expected a revision");
    await createDummyRevision({
      user, collectionName: "Comments", fieldName: "contents", documentId: document.id, draft: false,
      editedAt: document === ambiguous ? revision.editedAt : new Date(revision.editedAt.getTime() + 1000),
      version: revision.version, originalContents,
    }, context);
  }
  await getSqlClientOrThrow().none(`
    UPDATE "Comments" SET contents = jsonb_set(contents, '{originalContents,data}', '"Other source"')
    WHERE _id = $(id)
  `, { id: different.id });
  expect(await repairCommentRevisionIds({ dryRun: false })).toMatchObject({ repaired: 0 });
  for (const { id } of [ambiguous, stale, different, hidden]) {
    expect((await Comments.findOne(id))?.contents_latest).toBeNull();
  }
});

it("does not attach the old revision if the comment changes while the update waits", async () => {
  const user = await createDummyUser();
  const { id } = await legacyComment(user, await createDummyPost(user));
  const { repair } = await getSqlClientOrThrow().tx(async tx => {
    await tx.none(`UPDATE "Comments" SET contents = contents - 'originalContents' WHERE _id = $(id)`, { id });
    const repair = repairCommentRevisionIds({ dryRun: false });
    for (let i = 0; i < 100; i++) {
      const blocked = await tx.oneOrNone(`
        SELECT 1 FROM pg_locks WHERE NOT granted AND pg_backend_pid() = ANY(pg_blocking_pids(pid)) LIMIT 1
      `);
      if (blocked) return { repair };
      await sleep(20);
    }
    throw new Error("Repair did not reach the locked comment");
  });
  expect(await repair).toMatchObject({ matched: 1, repaired: 0 });
  expect((await Comments.findOne(id))?.contents_latest).toBeNull();
});
