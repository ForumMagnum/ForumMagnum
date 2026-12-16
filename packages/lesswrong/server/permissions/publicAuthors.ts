import { loadByIds } from "@/lib/loaders";
import { accessFilterSingle } from "@/lib/utils/schemaUtils";

export async function getPubliclyVisibleUser(user: DbUser|null, context: ResolverContext): Promise<DbUser|null> {
  const userAsSeenByAnyone = await accessFilterSingle(null, "Users", user, context);
  return userAsSeenByAnyone ? user : null;
}

interface Authored {
  userId: string | null
  hideAuthor: boolean
}

/**
 * The author that the page says a post or a comment is by (see PostsAuthors
 * and CommentUserName). Null if it hides its author, or the author's account
 * isn't visible.
 */
export async function getShownAuthor(document: Authored, context: ResolverContext): Promise<DbUser|null> {
  const author = document.hideAuthor || !document.userId ? null : await context.loaders.Users.load(document.userId);
  return await getPubliclyVisibleUser(author, context);
}

export async function getPublicByline(post: Authored & Pick<DbPost, "coauthorUserIds">, context: ResolverContext): Promise<Array<DbUser|null>> {
  const coauthors = await loadByIds(context, "Users", post.coauthorUserIds);
  const shownCoauthors = await Promise.all(coauthors.map(coauthor => getPubliclyVisibleUser(coauthor, context)));
  return [
    await getShownAuthor(post, context),
    ...shownCoauthors.flatMap(coauthor => coauthor ? [coauthor] : []),
  ];
}
