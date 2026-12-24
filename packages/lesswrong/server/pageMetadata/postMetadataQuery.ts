import { gql } from "@/lib/generated/gql-codegen";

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
