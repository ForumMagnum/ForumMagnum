import { gql } from "@/lib/generated/gql-codegen";

export const CommentsListBase = gql(`
  fragment CommentsListBase on Comment {
    _id
    postId
    tagId
    tag {
      _id
      slug
    }
    relevantTagIds
    relevantTags {
      ...TagBasicInfo
    }
    tagCommentType
    parentCommentId
    topLevelCommentId
    descendentCount
    title
    postedAt
    lastEditedAt
    repliesBlockedUntil
    userId
    draft
    deleted
    deletedPublic
    deletedByUserId
    deletedReason
    hideAuthor
    authorIsUnreviewed
    user {
      ...UsersMinimumInfo
    }
    llmRunId
    currentUserVote
    currentUserExtendedVote
    isBookmarked
    baseScore
    extendedScore
    score
    voteCount
    af
    afDate
    moveToAlignmentUserId
    afBaseScore
    afExtendedScore
    suggestForAlignmentUserIds
    reviewForAlignmentUserId
    needsReview
    answer
    parentAnswerId
    retracted
    postVersion
    reviewedByUserId
    shortform
    shortformFrontpage
    lastSubthreadActivity
    moderatorHat
    hideModeratorHat
    nominatedForReview
    reviewingForReview
    promoted
    promotedByUser {
      ...UsersMinimumInfo
    }
    directChildrenCount
    votingSystem
    isPinnedOnProfile
    debateResponse
    rejected
    rejectedReason
    originalDialogueId
  }
`)

export const CommentsList = gql(`
  fragment CommentsList on Comment {
    ...CommentsListBase
    contents {
      _id
      html
      plaintextMainText(maxLength: 160)
      wordCount
    }
  }
`)

export const CommentsListWithTopLevelComment = gql(`
  fragment CommentsListWithTopLevelComment on Comment {
    ...CommentsList
    topLevelComment {
      ...CommentsList
    }
  }
`)

export const UltraFeedCommentContents = gql(`
  fragment UltraFeedCommentContents on Revision {
    _id
    htmlFeedExcerpt
    plaintextMainText(maxLength: 160)
    wordCount
  }
`)

export const CommentsListWithFeedExcerpt = gql(`
  fragment CommentsListWithFeedExcerpt on Comment {
    ...CommentsList
    contents {
      ...UltraFeedCommentContents
    }
  }
`)

export const UltraFeedComment = gql(`
  fragment UltraFeedComment on Comment {
    ...CommentsListBase
    contents {
      ...UltraFeedCommentContents
    }
    post {
      ...UltraFeedPost
    }
  }
`)

export const ShortformComments = gql(`
  fragment ShortformComments on Comment {
    ...CommentsList
    post {
      ...PostsMinimumInfo
    }
  }
`)

export const FrontpageShortformComments = gql(`
  fragment FrontpageShortformComments on Comment {
    ...ShortformComments
    contents {
      multiLinePreview: plaintextMainText(maxLength: 500)
    }
    latestChildren {
      _id
      postedAt
      user {
        _id
        displayName
      }
    }
  }
`)

export const DraftComments = gql(`
  fragment DraftComments on Comment {
    ...CommentsList
    post {
      ...PostsMinimumInfo
    }
    parentComment {
      _id
      user {
        ...UsersMinimumInfo
      }
    }
  }
`)

export const CommentWithRepliesFragment = gql(`
  fragment CommentWithRepliesFragment on Comment {
    ...CommentsList
    lastSubthreadActivity
    latestChildren {
      ...CommentsList
    }
    tag {
      ...TagBasicInfo
    }
    post {
      ...PostsBase
    }
  }
`)

export const CommentEdit = gql(`
  fragment CommentEdit on Comment {
    ...CommentsList
    relevantTagIds
    contents {
      ...RevisionEdit
    }
  }
`)

export const DeletedCommentsMetaData = gql(`
  fragment DeletedCommentsMetaData on Comment {
    _id
    deleted
    deletedDate
    deletedByUser {
      _id
      displayName
    }
    deletedReason
    deletedPublic
  }
`)

export const CommentsListWithParentMetadata = gql(`
  fragment CommentsListWithParentMetadata on Comment {
    ...CommentsList
    post {
      ...PostsMinimumInfo
      isRead
    }
    tag {
      ...TagBasicInfo
    }
  }
`)

export const SunshineCommentsList = gql(`
  fragment SunshineCommentsList on Comment {
    ...CommentsListWithParentMetadata
    automatedContentEvaluations {
      ...AutomatedContentEvaluationsFragment
    }
  }
`)

export const WithVoteComment = gql(`
  fragment WithVoteComment on Comment {
    __typename
    _id
    currentUserVote
    currentUserExtendedVote
    baseScore
    extendedScore
    score
    afBaseScore
    afExtendedScore
    voteCount
  }
`)

export const CommentsForAutocomplete = gql(`
  fragment CommentsForAutocomplete on Comment {
    _id
    postId
    baseScore
    extendedScore
    createdAt
    user {
      ...UsersMinimumInfo
    }
    contents {
      markdown
    }
    post {
      ...PostsForAutocomplete
    }
  }
`)

/**
 * Fragment that gets a comment with parents recursed up to 10 times. This was
 * previously implemented by dynamically constructing a graphql string with a
 * recursive function, but that didn't work well with codegen so it's now
 * fully unrolled.
 */
export const CommentsForAutocompleteWithParents = gql(`
  fragment CommentsForAutocompleteWithParents on Comment {
    ...CommentsForAutocomplete
    parentComment {
      ...CommentsForAutocomplete
      parentComment {
        ...CommentsForAutocomplete
        parentComment {
          ...CommentsForAutocomplete
          parentComment {
            ...CommentsForAutocomplete
            parentComment {
              ...CommentsForAutocomplete
              parentComment {
                ...CommentsForAutocomplete
                parentComment {
                  ...CommentsForAutocomplete
                  parentComment {
                    ...CommentsForAutocomplete
                    parentComment {
                      ...CommentsForAutocomplete
                      parentComment {
                        ...CommentsForAutocomplete
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`)

export const SuggestAlignmentComment = gql(`
  fragment SuggestAlignmentComment on Comment {
    ...CommentsList
    post {
      ...PostsMinimumInfo
    }
    suggestForAlignmentUserIds
    suggestForAlignmentUsers {
      _id
      displayName
    }
  }
`)

export const CommentsMarkdownFragment = gql(`
  fragment CommentsMarkdownFragment on Comment {
    _id
    postId
    parentCommentId
    postedAt
    baseScore
    voteCount
    votingSystem
    extendedScore
    user { _id slug displayName }
    contents { agentMarkdown plaintextMainText }
  }
`)

export const AiDigestEmailComment = gql(`
fragment AiDigestEmailComment on Comment {
  _id
  postedAt
  parentCommentId
  shortform
  tagCommentType
  contents {
    plaintextMainText
  }
  user {
    _id
    displayName
  }
  post {
    _id
    slug
    title
  }
  tag {
    _id
    slug
    name
  }
}
`);
