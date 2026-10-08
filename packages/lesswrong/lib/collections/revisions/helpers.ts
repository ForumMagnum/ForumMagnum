import { userCanReadField, userOwns, userIsPodcaster } from "@/lib/vulcan-users/permissions";
import type { NormalizedRevisionOriginalContentsData, RevisionOriginalContentsData } from "./revisionSchemaTypes";
import { SharableDocument, userIsSharedOn } from "../users/helpers";
import { userIsPostGroupOrganizer } from "../posts/helpers";
import isEqual from "lodash/isEqual";

const isSharable = (document: any): document is SharableDocument => {
  return "coauthorUserIds" in document || "shareWithUsers" in document || "sharingSettings" in document;
};

export const getOriginalContents = async <N extends CollectionNameString>(
  currentUser: DbUser | null,
  document: ObjectsByCollectionName[N],
  originalContents: RevisionOriginalContentsData|null,
  context: ResolverContext,
) => {
  const canViewOriginalContents = (user: DbUser | null, doc: DbObject) =>
    isSharable(doc) ? userIsSharedOn(user, doc) : true;

  const userHasReadPermissions = userCanReadField(
    currentUser,
    // We need `userIsPodcaster` here to make it possible for podcasters to open post edit forms to add/update podcast episode info
    // Without it, `originalContents` may resolve to undefined, which causes issues in revisionResolvers
    [userOwns, canViewOriginalContents, userIsPodcaster, "admins", "sunshineRegiment"],
    document
  ) || (await userIsPostGroupOrganizer(currentUser, document as DbPost, context));

  if (userHasReadPermissions && originalContents) {
    return originalContents;
  }

  return {
    type: originalContents?.type ?? 'ckEditorMarkup',
    data: '',
  };
};

/**
 * Fill in `yjsState` (which most editor submissions leave out) with null. New
 * revisions store their contents in this form, and so do the denormalized
 * copies of them in editable fields, so that the two can be compared directly.
 * Contents written before this was done may be missing the key, so normalize
 * both sides when comparing stored contents (see `originalContentsAreEqual`).
 */
export function normalizeOriginalContents(originalContents: RevisionOriginalContentsData): NormalizedRevisionOriginalContentsData {
  return {
    ...originalContents,
    yjsState: originalContents.yjsState ?? null,
  };
}

export function originalContentsAreEqual(
  a: RevisionOriginalContentsData|null,
  b: RevisionOriginalContentsData|null,
): boolean {
  if (!a || !b) {
    return a === b;
  }
  return isEqual(normalizeOriginalContents(a), normalizeOriginalContents(b));
}

interface RevisionWithOriginalContentsId {
  _id?: string | null,
  originalContentsId?: string | null,
  /**
   * Set on the stand-in revisions returned for denormalized editable fields
   * (see `getDenormalizedEditableResolver`), whose `_id` isn't a real revision
   * id. The id of the stored revision they're a copy of, if there is one.
   */
  denormalizedFromRevisionId?: string | null,
  /**
   * Also set on denormalized stand-ins: the copy of the contents that older
   * code stored on the document itself. Only used when there's no stored
   * revision to load the contents from (`dropOriginalContentsFromRevs` leaves
   * these copies in place for such documents).
   */
  legacyDenormalizedOriginalContents?: RevisionOriginalContentsData | null,
}

/**
 * Load editor-format contents for a revision, from its `RevisionOriginalContents`
 * row.
 *
 * This deliberately ignores any `originalContents` property on the revision it's
 * given. Until the `dropOriginalContentsFromRevs` migration has run, revision
 * rows loaded from the database still have the legacy inline column, which is
 * no longer kept up to date.
 */
export async function getStoredOriginalContentsForRevision(
  revision: RevisionWithOriginalContentsId,
  context: ResolverContext,
): Promise<RevisionOriginalContentsData | null> {
  if ("denormalizedFromRevisionId" in revision) {
    const storedContents = revision.denormalizedFromRevisionId
      ? await getRevisionOriginalContentsByRevisionId(revision.denormalizedFromRevisionId, context)
      : null;
    return storedContents ?? revision.legacyDenormalizedOriginalContents ?? null;
  }
  if ("originalContentsId" in revision) {
    return await loadOriginalContentsRow(revision.originalContentsId ?? null, context);
  }
  // A partial projection of a revision, without originalContentsId
  return revision._id
    ? await getRevisionOriginalContentsByRevisionId(revision._id, context)
    : null;
}

async function loadOriginalContentsRow(
  originalContentsId: string | null,
  context: ResolverContext,
): Promise<RevisionOriginalContentsData | null> {
  if (!originalContentsId) return null;
  const roc = await context.loaders.RevisionOriginalContents.load(originalContentsId);
  return roc?.originalContents ?? null;
}

export async function getRevisionOriginalContentsByRevisionId(
  revisionId: string,
  context: ResolverContext,
): Promise<RevisionOriginalContentsData | null> {
  const revision = await context.loaders.Revisions.load(revisionId);
  if (!revision) return null;
  return await loadOriginalContentsRow(revision.originalContentsId, context);
}
