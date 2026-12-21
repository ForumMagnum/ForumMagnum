import pick from "lodash/pick";
import { sequenceGetAbsolutePageUrl } from "@/lib/collections/sequences/helpers";
import { tagGetAbsoluteUrl } from "@/lib/collections/tags/helpers";
import { userGetAbsoluteProfileUrl, userGetDisplayName } from "@/lib/collections/users/helpers";
import { getDenormalizedEditableResolver } from "@/lib/editor/make_editable";
import { accessFilterSingle } from "@/lib/utils/schemaUtils";
import { getPubliclyVisibleUser } from "@/server/permissions/publicAuthors";
import { publicTag } from "./documents";

export type DirectoryKind = "user" | "tag" | "sequence";

export interface DirectoryEntry {
  ref: string
  title: string
  url: string
  name?: string
  slug?: string
  revision: string | null
}

export async function readDirectoryEntry(kind: DirectoryKind, id: string, db: ResolverContext): Promise<DirectoryEntry | null> {
  const {forumType} = db;
  switch (kind) {
    case "user": {
      const user = await db.loaders.Users.load(id);
      if (!user || user.deleteContent || !await getPubliclyVisibleUser(user, db)) return null;
      const name = userGetDisplayName(user, forumType);
      return {
        ref: `user:${id}`, title: name, name, slug: user.slug,
        url: userGetAbsoluteProfileUrl(user, forumType), revision: user.biography_latest,
      };
    }
    case "tag": {
      const tag = await publicTag(id, db);
      return tag && {
        ref: `tag:${id}`, title: tag.name, name: tag.name, slug: tag.slug,
        url: tagGetAbsoluteUrl(tag, forumType), revision: tag.description_latest,
      };
    }
    case "sequence": {
      const sequence = await db.loaders.Sequences.load(id);
      if (!sequence || sequence.hidden || (forumType === "AlignmentForum" && !sequence.af) ||
          !await accessFilterSingle(null, "Sequences", sequence, db)) return null;
      return {
        ref: `sequence:${id}`, title: sequence.title,
        url: sequenceGetAbsolutePageUrl(sequence, forumType), revision: sequence.contents_latest,
      };
    }
  }
}

export function projectEntry(doc: DirectoryEntry, fields?: string[]) {
  return fields ? {...pick(doc, fields), ref: doc.ref} : doc;
}

const biography = getDenormalizedEditableResolver("Users", "biography");
const description = getDenormalizedEditableResolver("Tags", "description");
const sequenceContents = getDenormalizedEditableResolver("Sequences", "contents");

export async function directoryRevision(doc: DirectoryEntry, db: ResolverContext) {
  const [kind, id] = doc.ref.split(":");
  if (kind === "user") return biography(await db.loaders.Users.load(id), {}, db);
  if (kind === "tag") return description(await db.loaders.Tags.load(id), {}, db);
  return sequenceContents(await db.loaders.Sequences.load(id), {}, db);
}
