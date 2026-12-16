import { userGetDisplayName } from "@/lib/collections/users/helpers";
import { gql } from "@/lib/generated/gql-codegen";
import { accessFilterSingle } from "@/lib/utils/schemaUtils";
import { userIsAdminOrMod } from "@/lib/vulcan-users/permissions";
import { htmlToMarkdown } from "@/server/editor/conversionUtils";
import { runQuery } from "@/server/vulcan-lib/query";
import { lookupDirectoryRows, resolveNames } from "./filters";
import { viewerPostSummaries } from "./viewerPosts";

const USER_PROFILE_QUERY = gql(`
  query MarkdownUserProfile($id: String!) {
    user(selector: {_id: $id}) {
      result {
        _id
        slug
        displayName
        username
        fullName
        biography { _id agentMarkdown html }
        karma
        afKarma
        postCount
        commentCount
        afPostCount
        afCommentCount
        createdAt
      }
    }
  }
`);

const TAG_QUERY = gql(`
  query MarkdownTagById($id: String!) {
    tag(selector: {_id: $id}) {
      result {
        _id
        name
        slug
        subtitle
        wikiOnly
        parentTag {
          _id
          name
          slug
        }
        subTags {
          _id
          name
          slug
        }
        description {
          _id
          agentMarkdown
        }
      }
    }
  }
`);

const SEQUENCE_QUERY = gql(`
  query MarkdownSequenceById($id: String!, $chapterLimit: Int) {
    sequence(selector: { _id: $id }) {
      result {
        _id
        title
        createdAt
        postsCount
        draft
        user {
          slug
          displayName
          username
          fullName
        }
        contents {
          agentMarkdown
          plaintextDescription
        }
      }
    }
    chapters(selector: { SequenceChapters: { sequenceId: $id } }, limit: $chapterLimit) {
      results {
        _id
        title
        number
        posts {
          ...MarkdownPostsList
        }
      }
    }
  }
`);

async function viewerDirectoryId(slug: string, kind: "user" | "tag", db: ResolverContext) {
  const lookup = {slug, id: slug};
  const {currentUser} = db;
  const ownProfile = kind === "user" && currentUser && [currentUser.slug, currentUser._id, ...currentUser.oldSlugs].includes(slug);
  if (!ownProfile && !userIsAdminOrMod(currentUser)) {
    const match = await resolveNames([lookup], kind, db);
    return match.status === "ok" ? match.ids[0] : null;
  }
  const rows = await lookupDirectoryRows([lookup], kind, db);
  if (rows.length !== 1) return null;
  const id = rows[0]._id;
  const visible = kind === "user"
    ? await accessFilterSingle(currentUser, "Users", await db.loaders.Users.load(id), db)
    : await accessFilterSingle(currentUser, "Tags", await db.loaders.Tags.load(id), db);
  return visible ? id : null;
}

export async function viewerProfile(slug: string, db: ResolverContext) {
  const id = await viewerDirectoryId(slug, "user", db);
  if (!id) return null;
  const {data} = await runQuery(USER_PROFILE_QUERY, {id}, db);
  const profile = data?.user?.result;
  if (!profile) return null;
  const af = db.forumType === "AlignmentForum";
  return {
    _id: profile._id,
    slug: profile.slug,
    bio: profile.biography?.agentMarkdown ?? htmlToMarkdown(profile.biography?.html ?? ""),
    createdAt: profile.createdAt,
    karma: af ? null : profile.karma,
    afKarma: profile.afKarma,
    displayName: userGetDisplayName(profile, db.forumType) || profile.slug,
    postCount: af ? profile.afPostCount : profile.postCount,
    commentCount: af ? profile.afCommentCount : profile.commentCount,
  };
}

export async function viewerTag(slug: string, db: ResolverContext) {
  const id = await viewerDirectoryId(slug, "tag", db);
  if (!id) return null;
  const {data} = await runQuery(TAG_QUERY, {id}, db);
  return data?.tag?.result;
}

export async function viewerSequence(id: string, chapterLimit: number, db: ResolverContext) {
  if (!await accessFilterSingle(db.currentUser, "Sequences", await db.loaders.Sequences.load(id), db)) return null;
  const {data} = await runQuery(SEQUENCE_QUERY, {id, chapterLimit}, db);
  const sequence = data?.sequence?.result;
  if (!sequence) return null;
  const chapters = await Promise.all((data?.chapters?.results ?? []).map(async chapter => ({
    ...chapter,
    posts: await viewerPostSummaries(chapter.posts ?? [], db),
  })));
  const user = sequence.user && {
    slug: sequence.user.slug,
    displayName: userGetDisplayName(sequence.user, db.forumType),
  };
  return {...sequence, user, chapters};
}
