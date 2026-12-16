import { gql } from "@/lib/generated/gql-codegen";
import { runQuery } from "@/server/vulcan-lib/query";
import { publishedViewerPost } from "./viewerPosts";

export const markdownCollections = {
  rationality: {title: "Rationality: A-Z", id: "oneQyj4pw77ynzwAF"},
  codex: {title: "The Codex", id: "2izXHCrmJ684AnZ5X"},
  hpmor: {title: "Harry Potter and the Methods of Rationality", id: "ywQvGBSojSQZTMpLh"},
};

export type MarkdownCollectionName = keyof typeof markdownCollections;

const collectionQuery = gql(`
  query MarkdownCollectionByDocumentId($id: String!, $lookup: Boolean!) {
    collection(selector: {_id: $id}) {
      result {
        _id
        firstPageLink
        contents @skip(if: $lookup) {
          agentMarkdown
          plaintextDescription
        }
        books {
          _id
          title
          number
          posts {
            _id
            title
            slug
            draft
            onlyVisibleToEstablishedAccounts
          }
          sequences {
            _id
            title
            draft
            chapters @include(if: $lookup) {
              _id
              posts { _id slug draft onlyVisibleToEstablishedAccounts }
            }
          }
        }
      }
    }
  }
`);

export async function viewerCollection(name: MarkdownCollectionName, db: ResolverContext, lookup = false) {
  const {id} = markdownCollections[name];
  const {data} = await runQuery(collectionQuery, {id, lookup}, db);
  const collection = data?.collection?.result;
  if (!collection) return null;
  const books = collection.books.map(book => ({
    ...book,
    posts: book.posts.filter(post => publishedViewerPost(post, db)),
    sequences: book.sequences.filter(sequence => !sequence.draft),
  }));
  return {...collection, books};
}

export async function viewerCollectionPost(name: MarkdownCollectionName, slug: string, db: ResolverContext) {
  const collection = await viewerCollection(name, db, true);
  for (const book of collection?.books ?? []) {
    const direct = book.posts.find(post => post.slug === slug);
    if (direct) return {postId: direct._id};
    for (const sequence of book.sequences) {
      for (const chapter of sequence.chapters ?? []) {
        const member = chapter.posts.find(post => post.slug === slug && publishedViewerPost(post, db));
        if (member) return {postId: member._id, sequenceId: sequence._id};
      }
    }
  }
  return null;
}
