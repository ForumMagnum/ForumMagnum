import { gql } from "@/lib/generated/gql-codegen";

// This isn't in sharedMetadata.ts because `useQuery` imports it (through
// anonymousQueryCache), and code for SSR can't import anything that uses next/headers
export const PostMetadataQuery = gql(`
  query PostMetadata($postId: String) {
    post(selector: { _id: $postId }) {
      result {
        _id
        title
        slug
        isEvent
        groupId
        canonicalSource
        socialPreviewData {
          _id
          imageUrl
          text
        }
        customHighlight {
          plaintextDescription
        }
        contentsExcerpt {
          _id
          plaintextDescription
        }
        user {
          _id
          displayName
        }
        coauthors {
          _id
          displayName
        }
        coauthorUserIds
        shortform
        noIndex
        rejected
        baseScore
        createdAt
      }
    }
  }
`);
