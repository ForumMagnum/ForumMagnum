import { gql } from "@/lib/generated/gql-codegen";

export const FeedPostFragment = gql(`
  fragment FeedPostFragment on FeedPost {
    _id
    postMetaInfo
    post {
      ...PostsListWithVotes
      extendedScore
      afExtendedScore
    }
  }
`)

export const FeedCommentThreadFragment = gql(`
  fragment FeedCommentThreadFragment on FeedCommentThread {
    _id
    commentMetaInfos
    postSources
    postMetaInfo
    post {
      ...PostsListWithVotes
      extendedScore
      afExtendedScore
    }
    comments {
      ...UltraFeedComment
    }
  }
`)

export const FeedSpotlightFragment = gql(`
  fragment FeedSpotlightFragment on FeedSpotlightItem {
    _id
    spotlight {
      ...SpotlightDisplay
    }
    post {
      ...PostsListWithVotes
      extendedScore
      afExtendedScore
    }
    spotlightMetaInfo {
      sources
      servedEventId
      rankingMetadata
    }
  }
`)

export const FeedSubscriptionSuggestionsFragment = gql(`
  fragment FeedSubscriptionSuggestionsFragment on FeedSubscriptionSuggestions {
    _id
    suggestedUsers {
      ...UsersMinimumInfo
    }
  }
`)

export const FeedMarkerFragment = gql(`
  fragment FeedMarkerFragment on FeedMarker {
    _id
    markerType
    timestamp
  }
`)
