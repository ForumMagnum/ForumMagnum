import keyBy from "lodash/keyBy";
import uniq from "lodash/uniq";
import { plaintextDescriptionFromHTML } from "@/lib/collections/revisions/newSchema";
import { PLAINTEXT_HTML_TRUNCATION_LENGTH } from "@/lib/collections/revisions/revisionConstants";
import { getTruncatedLength, highlightFromHTML, highlightMaxChars, splitOutStyleElements, truncateToExactLength } from "@/lib/editor/ellipsize";
import { getNormalizedEditableResolver } from "@/lib/editor/make_editable";
import { getWithCustomLoader } from "@/lib/loaders";
import { truncatise } from "@/lib/truncatise";
import { userCanReadRevision } from "@/server/permissions/accessFilters";
import type { RevisionWithHtmlHead } from "@/server/repos/RevisionsRepo";
import { backgroundTask } from "@/server/utils/backgroundTask";

/**
 * How much of a revision is kept in `RevisionHtmlHeads`, in characters of text
 * (not counting markup): as much as the longest field of `RevisionExcerpt` uses.
 *
 * Rows in `RevisionHtmlHeads` are never updated, because the html of a
 * published revision doesn't change. So the table has to be cleared:
 *  - If this length or `buildHtmlHead` changes. Do this with a manual migration
 *    after deploying: automatic migrations run while the previous version is
 *    still serving requests, and it would put the old heads back.
 *  - By any migration or script that rewrites the html of published revisions,
 *    after it has finished rewriting them.
 */
const HTML_HEAD_LENGTH = Math.max(highlightMaxChars, getTruncatedLength(PLAINTEXT_HTML_TRUNCATION_LENGTH));

const MIN_HTML_LENGTH_TO_STORE_HEAD = 8000;

/**
 * Cut a revision's html down to `HTML_HEAD_LENGTH`, such that truncating the
 * result to that length or less gives the same html as truncating the original.
 */
function buildHtmlHead(html: string): string {
  const { styles, htmlWithoutStyles } = splitOutStyleElements(html);
  const truncatedHtml = truncatise(htmlWithoutStyles, {
    TruncateLength: HTML_HEAD_LENGTH,
    TruncateBy: "characters",
    Suffix: "",
  });
  // The elements that were cut off are marked again when this is truncated
  // further, and would end up with the attribute twice
  const unmarkedHtml = truncatedHtml.replaceAll(' data-truncated="true"', "");
  return unmarkedHtml + uniq(styles).join("");
}

// Draft revisions are excluded because autosaving can modify them in place
function shouldStoreHtmlHead(revision: RevisionWithHtmlHead): boolean {
  return !revision.isHtmlHead
    && revision.draft === false
    && (revision.html?.length ?? 0) > MIN_HTML_LENGTH_TO_STORE_HEAD;
}

async function storeHtmlHeads(revisions: RevisionWithHtmlHead[], context: ResolverContext): Promise<void> {
  const heads = revisions.map(({ _id, html }) => ({ revisionId: _id, html: buildHtmlHead(html ?? "") }));
  await context.repos.revisions.insertHtmlHeads(heads);
}

async function loadRevisionsWithHtmlHeads(revisionIds: string[], context: ResolverContext): Promise<(RevisionWithHtmlHead | null)[]> {
  const revisions = await context.repos.revisions.getRevisionsWithHtmlHeads(revisionIds);

  const revisionsMissingHeads = revisions.filter(shouldStoreHtmlHead);
  if (revisionsMissingHeads.length > 0) {
    backgroundTask(storeHtmlHeads(revisionsMissingHeads, context));
  }

  const revisionsById = keyBy(revisions, "_id");
  return revisionIds.map((revisionId) => revisionsById[revisionId] ?? null);
}

/**
 * Like `getLatestContentsRevision`, but with only the fields that are needed
 * for excerpts and metadata, and with `html` possibly cut off after the first
 * `HTML_HEAD_LENGTH` characters. Doesn't check whether the current user has
 * access to the revision.
 */
export async function getLatestContentsWithHtmlHead(
  document: { contents_latest: string | null },
  context: ResolverContext,
): Promise<RevisionWithHtmlHead | null> {
  if (!document.contents_latest) return null;
  return await getWithCustomLoader(context, "revisionsWithHtmlHeads", document.contents_latest,
    (revisionIds: string[]) => loadRevisionsWithHtmlHeads(revisionIds, context)
  );
}

interface PostContentsExcerpt extends Pick<DbRevision, "_id" | "version" | "editedAt" | "wordCount"> {
  readonly htmlHighlight: string
  readonly plaintextDescription: string
  htmlExcerpt: (args: { maxLength: number }) => string
}

function getHtmlExcerpt(html: string | null, maxLength: number): string {
  if (maxLength > HTML_HEAD_LENGTH) {
    throw new Error(`Excerpts are limited to ${HTML_HEAD_LENGTH} characters`);
  }
  return truncateToExactLength(html, maxLength);
}

// These are getters, rather than resolvers of the graphql type, because
// `fetchFragment` doesn't run the resolvers of types that aren't collections.
// (`htmlExcerpt` takes an argument, so it can't be fetched that way.)
function toContentsExcerpt(
  { _id, version, editedAt, wordCount, html }: Pick<DbRevision, "_id" | "version" | "editedAt" | "wordCount" | "html">,
): PostContentsExcerpt {
  return {
    _id, version, editedAt, wordCount,
    get htmlHighlight() { return highlightFromHTML(html); },
    get plaintextDescription() { return plaintextDescriptionFromHTML(html); },
    htmlExcerpt: ({ maxLength }) => getHtmlExcerpt(html, maxLength),
  };
}

/**
 * Resolver for `Post.contentsExcerpt`. Heads are only stored for the latest
 * version, so if a version is given, this loads the whole revision.
 */
export async function getPostContentsExcerpt(
  post: DbPost,
  args: { version?: string },
  context: ResolverContext,
): Promise<PostContentsExcerpt | null> {
  if (args.version) {
    const revision = await getNormalizedEditableResolver<"Posts">("contents")(post, args, context);
    return revision && toContentsExcerpt(revision);
  }
  const revision = await getLatestContentsWithHtmlHead(post, context);
  return revision && await userCanReadRevision(context.currentUser, revision, context)
    ? toContentsExcerpt(revision)
    : null;
}
