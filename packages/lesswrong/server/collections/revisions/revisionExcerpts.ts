import keyBy from "lodash/keyBy";
import uniq from "lodash/uniq";
import { PLAINTEXT_HTML_TRUNCATION_LENGTH } from "@/lib/collections/revisions/revisionConstants";
import { getTruncatedLength, highlightMaxChars, splitOutStyleElements } from "@/lib/editor/ellipsize";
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

/** The source object for the fields of the `RevisionExcerpt` graphql type */
export async function getPostContentsExcerpt(post: DbPost, context: ResolverContext): Promise<RevisionWithHtmlHead | null> {
  const revision = await getLatestContentsWithHtmlHead(post, context);
  return revision && await userCanReadRevision(context.currentUser, revision, context)
    ? revision
    : null;
}
