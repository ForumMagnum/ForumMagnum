/* eslint-disable */
import type * as types from './graphql';
import { getGqlDocument } from '@/lib/apollo/getGqlDocument';
import { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "\n  mutation RunPangramOnText($text: String!, $model: PangramModel) {\n    runPangramOnText(text: $text, model: $model) {\n      analyzedText\n      pangramApiVersion\n      pangramScore\n      pangramMaxScore\n      pangramPrediction\n      pangramWindowScores {\n        text\n        score\n        startIndex\n        endIndex\n      }\n    }\n  }\n": typeof types.RunPangramOnTextDocument,
    "\n  query MarkdownCollectionByDocumentId($documentId: String!) {\n    collection(input: { selector: { documentId: $documentId } }) {\n      result {\n        _id\n        slug\n        title\n        firstPageLink\n        contents {\n          agentMarkdown\n          plaintextDescription\n        }\n        books {\n          _id\n          title\n          number\n          postIds\n          sequenceIds\n          sequences {\n            _id\n            title\n          }\n        }\n      }\n    }\n  }\n": typeof types.MarkdownCollectionByDocumentIdDocument,
    "\n  query MarkdownCollectionPostsByDocumentId($documentId: String!) {\n    collection(input: { selector: { documentId: $documentId } }) {\n      result {\n        _id\n        books {\n          _id\n          posts {\n            _id\n            slug\n          }\n          sequences {\n            _id\n            chapters {\n              _id\n              posts {\n                _id\n                slug\n              }\n            }\n          }\n        }\n      }\n    }\n  }\n": typeof types.MarkdownCollectionPostsByDocumentIdDocument,
    "\n  query MarkdownCommunityPage(\n    $defaultLimit: Int,\n    $nearbyLimit: Int,\n    $lat: Float,\n    $lng: Float,\n    $hasCoordinates: Boolean!\n  ) {\n    upcomingInPerson: posts(selector: { events: { onlineEvent: false, globalEvent: false } }, limit: $defaultLimit) {\n      results {\n        _id\n        slug\n        title\n        location\n        startTime\n        endTime\n        onlineEvent\n        globalEvent\n        user { slug displayName }\n      }\n    }\n    globalEvents: posts(selector: { globalEvents: {} }, limit: $defaultLimit) {\n      results {\n        _id\n        slug\n        title\n        location\n        startTime\n        endTime\n        onlineEvent\n        globalEvent\n        user { slug displayName }\n      }\n    }\n    nearbyInPerson: posts(\n      selector: { nearbyEvents: { lat: $lat, lng: $lng, onlineEvent: false } },\n      limit: $nearbyLimit\n    ) @include(if: $hasCoordinates) {\n      results {\n        _id\n        slug\n        title\n        location\n        startTime\n        endTime\n        onlineEvent\n        globalEvent\n        user { slug displayName }\n      }\n    }\n  }\n": typeof types.MarkdownCommunityPageDocument,
    "\n  query MarkdownFrontPage($recentLimit: Int, $latestLimit: Int) {\n    currentSpotlight {\n      _id\n      customTitle\n      customSubtitle\n      post {\n        _id\n        slug\n        title\n      }\n      sequence {\n        _id\n        title\n      }\n      tag {\n        _id\n        name\n        slug\n      }\n    }\n    curated: posts(selector: { curated: {} }, limit: 3) {\n      results {\n        ...MarkdownPostsList\n      }\n    }\n    recent: posts(selector: { magic: {} }, limit: $recentLimit) {\n      results {\n        ...MarkdownPostsList\n      }\n    }\n    latest: posts(selector: { new: {} }, limit: $latestLimit) {\n      results {\n        ...MarkdownPostsList\n      }\n    }\n  }\n": typeof types.MarkdownFrontPageDocument,
    "\n  query PostMarkdownCommentById($commentId: String!, $webLinks: Boolean!) {\n    comment(selector: {_id: $commentId}, allowNull: true) {\n      result {\n        ...CommentsMarkdownFragment\n        contents { markdown @include(if: $webLinks) }\n      }\n    }\n  }\n": typeof types.PostMarkdownCommentByIdDocument,
    "\n  query PostMarkdownCommentsPost($_id: String!) {\n    post(selector: {_id: $_id}) {\n      result {\n        _id\n        slug\n        title\n        commentCount\n      }\n    }\n  }\n": typeof types.PostMarkdownCommentsPostDocument,
    "\n  query PostMarkdownCommentsTop($_id: String!, $limit: Int) {\n    comments(selector: { postCommentsTop: { postId: $_id } }, limit: $limit) {\n      results {\n        ...CommentsMarkdownFragment\n      }\n    }\n  }\n": typeof types.PostMarkdownCommentsTopDocument,
    "\n  query PostMarkdownCommentsNew($_id: String!, $limit: Int) {\n    comments(selector: { postCommentsNew: { postId: $_id } }, limit: $limit) {\n      results {\n        ...CommentsMarkdownFragment\n      }\n    }\n  }\n": typeof types.PostMarkdownCommentsNewDocument,
    "\n  query PostMarkdownCommentsOld($_id: String!, $limit: Int) {\n    comments(selector: { postCommentsOld: { postId: $_id } }, limit: $limit) {\n      results {\n        ...CommentsMarkdownFragment\n      }\n    }\n  }\n": typeof types.PostMarkdownCommentsOldDocument,
    "\n  query PostMarkdownAnswersAndReplies($_id: String!, $sortBy: String, $limit: Int) {\n    comments(selector: { answersAndReplies: { postId: $_id, sortBy: $sortBy } }, limit: $limit) {\n      results {\n        ...CommentsMarkdownFragment\n      }\n    }\n  }\n": typeof types.PostMarkdownAnswersAndRepliesDocument,
    "\n  query MarkdownLatestPosts($selector: PostSelector, $limit: Int) {\n    posts(selector: $selector, limit: $limit) {\n      results {\n        ...MarkdownPostsList\n      }\n    }\n  }\n": typeof types.MarkdownLatestPostsDocument,
    "\n  query MarkdownSequenceById($id: String!, $chapterLimit: Int) {\n    sequence(selector: { _id: $id }) {\n      result {\n        _id\n        title\n        createdAt\n        postsCount\n        user {\n          slug\n          displayName\n        }\n        contents {\n          agentMarkdown\n          plaintextDescription\n        }\n      }\n    }\n    chapters(selector: { SequenceChapters: { sequenceId: $id } }, limit: $chapterLimit) {\n      results {\n        _id\n        title\n        number\n        posts {\n          ...MarkdownPostsList\n        }\n      }\n    }\n  }\n": typeof types.MarkdownSequenceByIdDocument,
    "\n  query MarkdownTagBySlug($slug: String!) {\n    tags(selector: { tagBySlug: { slug: $slug } }, limit: 1) {\n      results {\n        _id\n        name\n        slug\n        subtitle\n        wikiOnly\n        parentTag {\n          _id\n          name\n          slug\n        }\n        subTags {\n          _id\n          name\n          slug\n        }\n        description {\n          _id\n          agentMarkdown\n        }\n      }\n    }\n  }\n": typeof types.MarkdownTagBySlugDocument,
    "\n  query MarkdownTagPosts($tagId: String!, $limit: Int, $offset: Int) {\n    posts(\n      selector: { tagRelevance: { tagId: $tagId } }\n      limit: $limit\n      offset: $offset\n      enableTotal: true\n    ) {\n      results {\n        ...MarkdownPostsList\n      }\n      totalCount\n    }\n  }\n": typeof types.MarkdownTagPostsDocument,
    "\n  query MarkdownUserProfile($slug: String!) {\n    users(selector: { usersProfile: { slug: $slug } }, limit: 1) {\n      results {\n        _id\n        slug\n        displayName\n        username\n        bio\n        karma\n        afKarma\n        postCount\n        commentCount\n        createdAt\n      }\n    }\n  }\n": typeof types.MarkdownUserProfileDocument,
    "\n  query MarkdownUserProfilePosts($userId: String!, $postsLimit: Int) {\n    topPosts: posts(\n      selector: { userPosts: { userId: $userId, sortedBy: \"top\", excludeEvents: true } }\n      limit: 3\n    ) {\n      results {\n        ...MarkdownPostsList\n      }\n    }\n    recentPosts: posts(\n      selector: { userPosts: { userId: $userId, sortedBy: \"new\", excludeEvents: true } }\n      limit: $postsLimit\n    ) {\n      results {\n        ...MarkdownPostsList\n      }\n    }\n  }\n": typeof types.MarkdownUserProfilePostsDocument,
    "\n  query MarkdownUserProfileRecentComments($userId: String!, $commentsLimit: Int) {\n    comments(selector: { profileComments: { userId: $userId, sortBy: \"new\" } }, limit: $commentsLimit) {\n      results {\n        _id\n        postedAt\n        baseScore\n        voteCount\n        parentCommentId\n        user { slug displayName }\n        post {\n          _id\n          slug\n          title\n        }\n        contents {\n          agentMarkdown\n          plaintextMainText\n        }\n      }\n    }\n  }\n": typeof types.MarkdownUserProfileRecentCommentsDocument,
    "\n  query HocuspocusAuthQueryServer($collectionName: String, $documentId: String, $linkSharingKey: String) {\n    HocuspocusAuth(collectionName: $collectionName, documentId: $documentId, linkSharingKey: $linkSharingKey) {\n      token\n    }\n  }\n": typeof types.HocuspocusAuthQueryServerDocument,
    "\n  query McpPostMetadata($_id: String!) {\n    post(selector: { _id: $_id }) {\n      result {\n        _id\n        title\n        draft\n      }\n    }\n  }\n": typeof types.McpPostMetadataDocument,
    "\n  query LocalgroupMetadata($groupId: String) {\n    localgroup(selector: { _id: $groupId }) {\n      result {\n        _id\n        name\n        bannerImageId\n        contents {\n          plaintextDescription\n        }\n      }\n    }\n  }\n": typeof types.LocalgroupMetadataDocument,
    "\n  query multiModeratorCommentsQuery($commentIds: [String!]!) {\n    comments(selector: { default: { commentIds: $commentIds } }) {\n      results {\n        ...ShortformComments\n      }\n    }\n  }\n": typeof types.multiModeratorCommentsQueryDocument,
    "\n  query RejectionAppealPageQuery($postId: String, $commentId: String) {\n    rejectionReview(postId: $postId, commentId: $commentId) {\n      post {\n        _id\n        slug\n        title\n        rejectedReason\n      }\n      comment {\n        _id\n        rejectedReason\n        post {\n          _id\n          slug\n          title\n        }\n      }\n      appeal {\n        ...RejectionAppealsUserInfo\n      }\n      reasonIds\n      unavailableReason\n    }\n  }\n": typeof types.RejectionAppealPageQueryDocument,
    "\n  mutation createRejectionAppealRejectionAppealPage($data: CreateRejectionAppealDataInput!) {\n    createRejectionAppeal(data: $data) {\n      data {\n        ...RejectionAppealsUserInfo\n      }\n    }\n  }\n": typeof types.createRejectionAppealRejectionAppealPageDocument,
    "\n  query ProfilePostDiamondDataQuery($userId: String!, $limit: Int!) {\n    ProfileDiamondPosts(userId: $userId, limit: $limit) {\n      results {\n        _id\n        slug\n        date\n        karma\n        isReviewWinner\n        isCurated\n      }\n      totalCount\n    }\n  }\n": typeof types.ProfilePostDiamondDataQueryDocument,
    "\n  query ProfileCommentDiamondDataQuery($userId: String!, $limit: Int!) {\n    ProfileDiamondComments(userId: $userId, limit: $limit) {\n      results {\n        id\n        date\n        karma\n        postId\n      }\n      totalCount\n    }\n  }\n": typeof types.ProfileCommentDiamondDataQueryDocument,
    "\n  query ProfileUserQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersProfile\n      }\n      totalCount\n    }\n  }\n": typeof types.ProfileUserQueryDocument,
    "\n  query ProfilePostsQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UserProfilePost\n      }\n      totalCount\n    }\n  }\n  fragment UserProfilePost on Post {\n    ...PostsMinimumInfo\n    baseScore postedAt hideAuthor\n    user { _id displayName }\n    coauthors { _id displayName }\n    contentsExcerpt { _id plaintextDescription }\n  }\n": typeof types.ProfilePostsQueryDocument,
    "\n  query ProfilePageCommentsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n": typeof types.ProfilePageCommentsQueryDocument,
    "\n  query ProfilePageQuickTakesTab($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...FrontpageShortformComments\n      }\n      totalCount\n    }\n  }\n": typeof types.ProfilePageQuickTakesTabDocument,
    "\n  query ProfileSequencesQuery($selector: SequenceSelector, $limit: Int, $enableTotal: Boolean) {\n    sequences(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SequenceContinueReadingFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.ProfileSequencesQueryDocument,
    "\n  query ProfilePageWikiEditsQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionTagFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.ProfilePageWikiEditsQueryDocument,
    "\n  query ProfileTopPostsQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ProfileTopPost\n      }\n      totalCount\n    }\n  }\n  fragment ProfileTopPost on Post {\n    ...PostsMinimumInfo\n    baseScore\n    postedAt\n    socialPreviewData { imageUrl }\n    contentsExcerpt { _id plaintextDescription }\n  }\n": typeof types.ProfileTopPostsQueryDocument,
    "\n    query AdminMetadataQuery {\n      AdminMetadata\n    }\n  ": typeof types.AdminMetadataQueryDocument,
    "\n    query SearchSynonyms {\n      SearchSynonyms\n    }\n  ": typeof types.SearchSynonymsDocument,
    "mutation UpdateSearchSynonyms($synonyms: [String!]!) {\n      UpdateSearchSynonyms(synonyms: $synonyms)\n    }": typeof types.UpdateSearchSynonymsDocument,
    "\n  mutation updateCurationNoticeCurationNoticesForm($selector: SelectorInput!, $data: UpdateCurationNoticeDataInput!) {\n    updateCurationNotice(selector: $selector, data: $data) {\n      data {\n        ...CurationNoticesFragment\n      }\n    }\n  }\n": typeof types.updateCurationNoticeCurationNoticesFormDocument,
    "\n  mutation createCurationNoticeCurationNoticesForm($data: CreateCurationNoticeDataInput!) {\n    createCurationNotice(data: $data) {\n      data {\n        ...CurationNoticesFragment\n      }\n    }\n  }\n": typeof types.createCurationNoticeCurationNoticesFormDocument,
    "\n  mutation updatePostCurationNoticesItem1($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.updatePostCurationNoticesItem1Document,
    "\n  mutation updateCurationNoticeCurationNoticesItem($selector: SelectorInput!, $data: UpdateCurationNoticeDataInput!) {\n    updateCurationNotice(selector: $selector, data: $data) {\n      data {\n        ...CurationNoticesFragment\n      }\n    }\n  }\n": typeof types.updateCurationNoticeCurationNoticesItemDocument,
    "\n  mutation createCommentCurationNoticesItem($data: CreateCommentDataInput!) {\n    createComment(data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n": typeof types.createCommentCurationNoticesItemDocument,
    "\n  query multiCurationNoticeCurationPageQuery($selector: CurationNoticeSelector, $limit: Int, $enableTotal: Boolean) {\n    curationNotices(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CurationNoticesFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCurationNoticeCurationPageQueryDocument,
    "\n  query AdminEmailPreviewAudience($input: AdminEmailPreviewAudienceInput!) {\n    adminEmailPreviewAudience(input: $input) {\n      totalCount\n      sample {\n        userId\n        email\n      }\n    }\n  }\n": typeof types.AdminEmailPreviewAudienceDocument,
    "\n  mutation AdminSendTestEmail($input: AdminSendTestEmailInput!) {\n    adminSendTestEmail(input: $input) {\n      ok\n      status\n      email\n      unsubscribeUrl\n    }\n  }\n": typeof types.AdminSendTestEmailDocument,
    "\n  mutation AdminSendBulkEmail($input: AdminSendBulkEmailInput!) {\n    adminSendBulkEmail(input: $input) {\n      ok\n      runId\n      processed\n      batches\n      errors {\n        batch\n        status\n      }\n      lastAfterUserId\n    }\n  }\n": typeof types.AdminSendBulkEmailDocument,
    "\n    query randomUser($userIsAuthor: String!) {\n      GetRandomUser(userIsAuthor: $userIsAuthor) {\n        ...UsersMinimumInfo\n      }\n    }\n  ": typeof types.randomUserDocument,
    "\n  query AdminHomePageDesigns {\n    adminHomePageDesigns {\n      _id\n      publicId\n      title\n      html\n      verified\n      autoReviewPassed\n      autoReviewMessage\n      createdAt\n      source\n      modelName\n      commentId\n      ownerDisplayName\n      ownerSlug\n    }\n  }\n": typeof types.AdminHomePageDesignsDocument,
    "\n  mutation SetHomePageDesignVerified($designId: String!, $verified: Boolean, $autoReviewPassed: Boolean) {\n    setHomePageDesignVerified(designId: $designId, verified: $verified, autoReviewPassed: $autoReviewPassed) {\n      _id\n      verified\n      autoReviewPassed\n      autoReviewMessage\n    }\n  }\n": typeof types.SetHomePageDesignVerifiedDocument,
    "\n  mutation UpdateCommentDeleted($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        _id\n        deleted\n      }\n    }\n  }\n": typeof types.UpdateCommentDeletedDocument,
    "\n    query MigrationsDashboardQuery {\n      MigrationsDashboard {\n        migrations {\n          name\n          dateWritten\n          runs { name started finished succeeded }\n          lastRun\n        }\n      }\n    }\n  ": typeof types.MigrationsDashboardQueryDocument,
    "\n  query AiDigestIssueContent($postIds: [String!], $commentIds: [String!]) {\n    posts(\n      selector: { default: { exactPostIds: $postIds } }\n      limit: 20\n      enableTotal: false\n    ) {\n      results {\n        ...AiDigestEmailPost\n      }\n    }\n    comments(\n      selector: { default: { commentIds: $commentIds } }\n      limit: 40\n      enableTotal: false\n    ) {\n      results {\n        ...AiDigestEmailComment\n      }\n    }\n  }\n": typeof types.AiDigestIssueContentDocument,
    "\n  query ContentForYouOverview($userId: String!, $limit: Int) {\n    user(selector: { _id: $userId }) {\n      result {\n        _id\n        aiDigestPersonalInstructions\n      }\n    }\n    aiDigestIssues(\n      selector: { recipientIssues: { recipientId: $userId } }\n      limit: $limit\n      enableTotal: false\n    ) {\n      results {\n        ...AiDigestIssuesList\n      }\n    }\n  }\n": typeof types.ContentForYouOverviewDocument,
    "\n  query ContentForYouIssueQuery($issueId: String!) {\n    aiDigestIssue(selector: { _id: $issueId }) {\n      result {\n        ...AiDigestIssuesContent\n      }\n    }\n  }\n": typeof types.ContentForYouIssueQueryDocument,
    "\n  mutation UpdateContentForYouInstructions(\n    $selector: SelectorInput!\n    $data: UpdateUserDataInput!\n  ) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        _id\n        aiDigestPersonalInstructions\n      }\n    }\n  }\n": typeof types.UpdateContentForYouInstructionsDocument,
    "\n  mutation GenerateContentForYouIssueMutation($countsTowardHistory: Boolean) {\n    GenerateAiDigestIssues(countsTowardHistory: $countsTowardHistory)\n  }\n": typeof types.GenerateContentForYouIssueMutationDocument,
    "\n  mutation ClearContentForYouRecommendationHistoryMutation($days: Int!) {\n    ClearAiDigestRecommendationHistory(days: $days)\n  }\n": typeof types.ClearContentForYouRecommendationHistoryMutationDocument,
    "\n  query multiCommentAFUnreviewedCommentCountQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SuggestAlignmentComment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentAFUnreviewedCommentCountQueryDocument,
    "\n  mutation setPostSuggestedForAlignment($postId: String!, $suggested: Boolean!) {\n    setPostSuggestedForAlignment(postId: $postId, suggested: $suggested) {\n      ...SuggestAlignmentPost\n    }\n  }\n": typeof types.setPostSuggestedForAlignmentDocument,
    "\n  mutation setCommentSuggestedForAlignment($commentId: String!, $suggested: Boolean!) {\n    setCommentSuggestedForAlignment(commentId: $commentId, suggested: $suggested) {\n      ...SuggestAlignmentComment\n    }\n  }\n": typeof types.setCommentSuggestedForAlignmentDocument,
    "\n    mutation alignmentPost($postId: String, $af: Boolean) {\n      alignmentPost(postId: $postId, af: $af) {\n        ...PostsList\n      }\n    }\n  ": typeof types.alignmentPostDocument,
    "\n  query multiUserAuthorAnalyticsPageQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersMinimumInfo\n      }\n      totalCount\n    }\n  }\n": typeof types.multiUserAuthorAnalyticsPageQueryDocument,
    "\n  query PostsAnalyticsPage($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsPage\n      }\n    }\n  }\n": typeof types.PostsAnalyticsPageDocument,
    "\n  query multiBookmarkBookmarkedCommentsListQuery($selector: BookmarkSelector, $limit: Int, $enableTotal: Boolean) {\n    bookmarks(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...BookmarksWithCommentFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiBookmarkBookmarkedCommentsListQueryDocument,
    "\n  query multiBookmarkBookmarksFeedQuery($selector: BookmarkSelector, $limit: Int, $enableTotal: Boolean) {\n    bookmarks(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...BookmarksFeedItemFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiBookmarkBookmarksFeedQueryDocument,
    "\n  query multiBookmarkBookmarksListQuery($selector: BookmarkSelector, $limit: Int, $enableTotal: Boolean) {\n    bookmarks(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...BookmarksWithDocumentFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiBookmarkBookmarksListQueryDocument,
    "\n      query getReadHistory($limit: Int, $filter: PostReviewFilter, $sort: PostReviewSort) {\n        UserReadHistory(limit: $limit, filter: $filter, sort: $sort) {\n          posts {\n            ...PostsListWithVotes\n            lastVisitedAt\n          }\n        }\n      }\n    ": typeof types.getReadHistoryDocument,
    "\n  query multiVoteVoteHistoryTabQuery($selector: VoteSelector, $limit: Int, $enableTotal: Boolean) {\n    votes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UserVotesWithDocument\n      }\n      totalCount\n    }\n  }\n": typeof types.multiVoteVoteHistoryTabQueryDocument,
    "\n  mutation updateUserBookFrontpageWidget($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n": typeof types.updateUserBookFrontpageWidgetDocument,
    "\n  query CommentEmbeddingsSearchQuery($query: String!, $scoreBias: Float) {\n    CommentEmbeddingSearch(query: $query, scoreBias: $scoreBias) {\n      ...CommentsListWithParentMetadata\n    }\n  }\n": typeof types.CommentEmbeddingsSearchQueryDocument,
    "\n  query CommentEmbeddingsSimilaritySearchQuery($commentId: String!, $scoreBias: Float) {\n    CommentEmbeddingSimilaritySearch(commentId: $commentId, scoreBias: $scoreBias) {\n      ...CommentsListWithParentMetadata\n    }\n  }\n": typeof types.CommentEmbeddingsSimilaritySearchQueryDocument,
    "\n  query CommentById($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentsList\n      }\n    }\n  }\n": typeof types.CommentByIdDocument,
    "\n  mutation updateCommentCommentForm($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsListWithFeedExcerpt\n      }\n    }\n  }\n": typeof types.updateCommentCommentFormDocument,
    "\n  mutation createCommentCommentForm($data: CreateCommentDataInput!) {\n    createComment(data: $data) {\n      data {\n        ...CommentsListWithFeedExcerpt\n      }\n    }\n  }\n": typeof types.createCommentCommentFormDocument,
    "\n  query CommentPermalink($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentWithRepliesFragment\n      }\n    }\n  }\n": typeof types.CommentPermalinkDocument,
    "\n  query CommentPoolCommentsWithAncestors($commentIds: [String!]!) {\n    CommentsWithAncestors(commentIds: $commentIds) {\n      ...CommentsListWithParentMetadata\n    }\n  }\n": typeof types.CommentPoolCommentsWithAncestorsDocument,
    "\n  query LinkedDraftCommentQuery($documentId: String!) {\n    comment(selector: { _id: $documentId }) {\n      result {\n        ...DraftComments\n      }\n    }\n  }\n": typeof types.LinkedDraftCommentQueryDocument,
    "\n  query CommentEdit($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentEdit\n      }\n    }\n  }\n": typeof types.CommentEditDocument,
    "\n  query CommentDeletedMetadata($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...DeletedCommentsMetaData\n      }\n    }\n  }\n": typeof types.CommentDeletedMetadataDocument,
    "\n  query CommentsNewForm($documentId: String, $postId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersCurrentCommentRateLimit\n      }\n    }\n  }\n": typeof types.CommentsNewFormDocument,
    "\n  query multiLWEventLastVisitListQuery($selector: LWEventSelector, $limit: Int, $enableTotal: Boolean) {\n    lWEvents(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...lastEventFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiLWEventLastVisitListQueryDocument,
    "\n  query PostsModerationGuidelines($documentId: String) {\n    PostsModerationGuidelines: post(selector: { documentId: $documentId }) {\n      result {\n        ...PostsModerationGuidelines\n      }\n      __typename\n    }\n  }\n": typeof types.PostsModerationGuidelinesDocument,
    "\n  query TagModerationGuidelines($documentId: String) {\n    TagModerationGuidelines: tag(selector: { documentId: $documentId }) {\n      result {\n        ...TagFragment\n      }\n      __typename\n    }\n  }\n": typeof types.TagModerationGuidelinesDocument,
    "\n  mutation updatePostModerationGuidelinesEditForm($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsPage\n      }\n    }\n  }\n": typeof types.updatePostModerationGuidelinesEditFormDocument,
    "\n  mutation updateTagModerationGuidelinesEditForm($selector: SelectorInput!, $data: UpdateTagDataInput!) {\n    updateTag(selector: $selector, data: $data) {\n      data {\n        ...TagWithFlagsFragment\n      }\n    }\n  }\n": typeof types.updateTagModerationGuidelinesEditFormDocument,
    "\n  query PostsEditQuery($documentId: String!, $version: String) {\n    post(selector:  { documentId: $documentId }) {\n      result {\n        ...PostsEditQueryFragment\n      }\n    }\n  }\n": typeof types.PostsEditQueryDocument,
    "\n  query TagEditQuery($documentId: String!) {\n    tag(selector: { documentId: $documentId }) {\n      result {\n        ...TagEditFragment\n      }\n    }\n  }\n": typeof types.TagEditQueryDocument,
    "\n  query multiCommentModeratorCommentsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentModeratorCommentsQueryDocument,
    "\n  query NewUserGuidelinesDialog($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentsList\n      }\n    }\n  }\n": typeof types.NewUserGuidelinesDialogDocument,
    "\n    query PopularComments($limit: Int) {\n      PopularComments(limit: $limit) {\n        results {\n          ...CommentsListWithParentMetadata\n        }\n      }\n    }\n  ": typeof types.PopularCommentsDocument,
    "\n  query SideCommentSingle($commentId: String!) {\n    comment(input: { selector: { _id: $commentId } }) {\n      result {\n        ...CommentWithRepliesFragment\n      }\n    }\n  }\n": typeof types.SideCommentSingleDocument,
    "\n  query multiCommentUserCommentsRepliesQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentUserCommentsRepliesQueryDocument,
    "\n  query multiUserUserCommentsRepliesQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersProfile\n      }\n      totalCount\n    }\n  }\n": typeof types.multiUserUserCommentsRepliesQueryDocument,
    "\n  query DraftCommentsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...DraftComments\n      }\n      totalCount\n    }\n  }\n": typeof types.DraftCommentsQueryDocument,
    "\n  query multiCommentRecentCommentsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentRecentCommentsQueryDocument,
    "\n  query CommentPoolReplies($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n    }\n  }\n": typeof types.CommentPoolRepliesDocument,
    "\n  query multiCommentuseCommentQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentuseCommentQueryDocument,
    "\n  query MyHomePageDesignSummaries {\n    myHomePageDesignSummaries {\n      publicId\n      title\n      createdAt\n    }\n  }\n": typeof types.MyHomePageDesignSummariesDocument,
    "\n  query HomePageDesignByPublicIdFull($publicId: String!) {\n    homePageDesignByPublicId(publicId: $publicId) {\n      _id\n      publicId\n      html\n      title\n      source\n      conversationHistory\n    }\n  }\n": typeof types.HomePageDesignByPublicIdFullDocument,
    "\n  query MarketplaceHomePageDesigns {\n    marketplaceHomePageDesigns {\n      publicId\n      title\n      html\n      verified\n      commentId\n      commentBaseScore\n    }\n  }\n": typeof types.MarketplaceHomePageDesignsDocument,
    "\n  mutation PublishHomePageDesign($input: PublishHomePageDesignInput!) {\n    publishHomePageDesign(input: $input) {\n      data {\n        _id\n        publicId\n        commentId\n      }\n    }\n  }\n": typeof types.PublishHomePageDesignDocument,
    "\n  query HomePageDesignByPublicId($publicId: String!) {\n    homePageDesignByPublicId(publicId: $publicId) {\n      _id\n      publicId\n      html\n      title\n    }\n  }\n": typeof types.HomePageDesignByPublicIdDocument,
    "\n  query MyHomePageDesigns($limit: Int) {\n    myHomePageDesigns(limit: $limit) {\n      _id\n      publicId\n      html\n      title\n    }\n  }\n": typeof types.MyHomePageDesignsDocument,
    "\n  query HomeDesignKarmaChanges($documentId: String) {\n    user(selector: { documentId: $documentId }) {\n      result {\n        _id\n        karmaChanges {\n          totalChange\n          updateFrequency\n          startDate\n          endDate\n          nextBatchDate\n          posts {\n            _id\n            scoreChange\n            postId\n            title\n            slug\n            collectionName\n          }\n          comments {\n            _id\n            scoreChange\n            commentId\n            description\n            postId\n            postTitle\n            postSlug\n            tagSlug\n            tagName\n            tagCommentType\n            collectionName\n          }\n          tagRevisions {\n            _id\n            scoreChange\n            tagId\n            tagSlug\n            tagName\n            collectionName\n          }\n        }\n      }\n    }\n  }\n": typeof types.HomeDesignKarmaChangesDocument,
    "\n  query HomeDesignReadStatuses($postIds: [String!]) {\n    posts(selector: { default: { exactPostIds: $postIds } }, limit: 50) {\n      results {\n        _id\n        isRead\n      }\n    }\n  }\n": typeof types.HomeDesignReadStatusesDocument,
    "\n  query HomeDesignPostVoteStatuses($postIds: [String!]) {\n    posts(selector: { default: { exactPostIds: $postIds } }, limit: 50) {\n      results {\n        _id\n        currentUserVote\n      }\n    }\n  }\n": typeof types.HomeDesignPostVoteStatusesDocument,
    "\n  query HomeDesignCommentVoteStatuses($commentIds: [String!]) {\n    comments(selector: { default: { commentIds: $commentIds } }, limit: 50) {\n      results {\n        _id\n        currentUserVote\n      }\n    }\n  }\n": typeof types.HomeDesignCommentVoteStatusesDocument,
    "\n  mutation HomeDesignPerformVotePost($documentId: String, $voteType: String) {\n    performVotePost(documentId: $documentId, voteType: $voteType) {\n      document {\n        ...WithVotePost\n      }\n      showVotingPatternWarning\n    }\n  }\n": typeof types.HomeDesignPerformVotePostDocument,
    "\n  mutation HomeDesignPerformVoteComment($documentId: String, $voteType: String) {\n    performVoteComment(documentId: $documentId, voteType: $voteType) {\n      document {\n        ...WithVoteComment\n      }\n      showVotingPatternWarning\n    }\n  }\n": typeof types.HomeDesignPerformVoteCommentDocument,
    "\n  query PostExcerpt($documentId: String, $hash: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...HighlightWithHash\n      }\n    }\n  }\n": typeof types.PostExcerptDocument,
    "\n  query AllTagsActivityFeed($limit: Int, $cutoff: Date, $offset: Int) {\n    AllTagsActivityFeed(limit: $limit, cutoff: $cutoff, offset: $offset) {\n      __typename\n      cutoff\n      endOffset\n      results {\n        type\n        tagCreated {\n          ...TagCreationHistoryFragment\n        }\n        tagRevision {\n          ...RevisionTagFragment\n        }\n        tagDiscussionComment {\n          ...CommentsListWithParentMetadata\n        }\n      }\n    }\n  }\n": typeof types.AllTagsActivityFeedDocument,
    "\n  query TagHistoryFeed($limit: Int, $cutoff: Date, $offset: Int, $tagId: String!, $options: JSON) {\n    TagHistoryFeed(limit: $limit, cutoff: $cutoff, offset: $offset, tagId: $tagId, options: $options) {\n      __typename\n      cutoff\n      endOffset\n      results {\n        type\n        tagCreated {\n          ...TagHistoryFragment\n        }\n        tagRevision {\n          ...RevisionHistoryEntry\n        }\n        lensRevision {\n          ...RevisionHistoryEntry\n        }\n        summaryRevision {\n          ...RevisionHistorySummaryEdit\n        }\n        tagApplied {\n          ...TagRelHistoryFragment\n        }\n        tagDiscussionComment {\n          ...CommentsList\n        }\n        wikiMetadataChanged {\n          ...FieldChangeFragment\n        }\n        lensOrSummaryMetadataChanged {\n          ...FieldChangeFragment\n        }\n      }\n    }\n  }\n": typeof types.TagHistoryFeedDocument,
    "\n  query RecentDiscussionFeed($limit: Int, $cutoff: Date, $offset: Int, $af: Boolean, $commentsLimit: Int, $maxAgeHours: Int, $tagCommentsLimit: Int) {\n    RecentDiscussionFeed(limit: $limit, cutoff: $cutoff, offset: $offset, af: $af) {\n      __typename\n      cutoff\n      endOffset\n      results {\n        type\n        postCommented {\n          ...PostsRecentDiscussion\n        }\n        shortformCommented {\n          ...ShortformRecentDiscussion\n        }\n        tagDiscussed {\n          ...TagRecentDiscussion\n        }\n        tagRevised {\n          ...RecentDiscussionRevisionTagFragment\n        }\n      }\n    }\n  }\n": typeof types.RecentDiscussionFeedDocument,
    "\n  query UltraFeed($limit: Int, $cutoff: Date, $offset: Int, $sessionId: String, $settings: JSON, $filterSettings: JSON) {\n    UltraFeed(limit: $limit, cutoff: $cutoff, offset: $offset, sessionId: $sessionId, settings: $settings, filterSettings: $filterSettings) {\n      __typename\n      cutoff\n      endOffset\n      results {\n        type\n        feedCommentThread {\n          ...FeedCommentThreadFragment\n        }\n        feedPost {\n          ...FeedPostFragment\n        }\n        feedSpotlight {\n          ...FeedSpotlightFragment\n        }\n        feedSubscriptionSuggestions {\n          ...FeedSubscriptionSuggestionsFragment\n        }\n        feedMarker {\n          ...FeedMarkerFragment\n        }\n      }\n    }\n  }\n": typeof types.UltraFeedDocument,
    "\n  query UltraFeedSubscriptions($limit: Int, $cutoff: Date, $offset: Int, $settings: JSON) {\n    UltraFeedSubscriptions(limit: $limit, cutoff: $cutoff, offset: $offset, settings: $settings) {\n      __typename\n      cutoff\n      endOffset\n      results {\n        type\n        feedCommentThread {\n          ...FeedCommentThreadFragment\n        }\n        feedPost {\n          ...FeedPostFragment\n        }\n        feedSubscriptionSuggestions {\n          ...FeedSubscriptionSuggestionsFragment\n        }\n        feedMarker {\n          ...FeedMarkerFragment\n        }\n      }\n    }\n  }\n": typeof types.UltraFeedSubscriptionsDocument,
    "\n  query UserContentFeed($userId: String!, $limit: Int, $cutoff: Date, $offset: Int, $sortBy: String, $filter: String) {\n    UserContentFeed(userId: $userId, limit: $limit, cutoff: $cutoff, offset: $offset, sortBy: $sortBy, filter: $filter) {\n      __typename\n      cutoff\n      endOffset\n      results {\n        type\n        userPost {\n          ...PostsListWithVotes\n        }\n        profileComment {\n          ...CommentsList\n          post {\n            ...PostsListWithVotes\n          }\n        }\n        shortformComment {\n          ...CommentsList\n          post {\n            ...PostsListWithVotes\n          }\n        }\n        wikiEdit {\n          ...RevisionTagFragment\n        }\n      }\n    }\n  }\n": typeof types.UserContentFeedDocument,
    "\n  query ElicitBlockData($questionId: String) {\n    ElicitBlockData(questionId: $questionId) {\n      _id\n      title\n      notes\n      resolvesBy\n      resolution\n      predictions {\n        _id,\n        predictionId,\n        prediction,\n        createdAt,\n        notes,\n        sourceUrl,\n        sourceId,\n        binaryQuestionId\n        creator {\n          _id,\n          displayName,\n          sourceUserId\n          lwUser {\n            ...UsersMinimumInfo\n          }\n        }\n      }\n    }\n  }\n": typeof types.ElicitBlockDataDocument,
    "\n  mutation ElicitPrediction($questionId:String, $prediction: Int) {\n    MakeElicitPrediction(questionId:$questionId, prediction: $prediction) {\n      _id\n      title\n      notes\n      resolvesBy\n      resolution\n      predictions {\n        _id,\n        predictionId,\n        prediction,\n        createdAt,\n        notes,\n        sourceUrl,\n        sourceId,\n        binaryQuestionId\n        creator {\n          _id,\n          displayName,\n          sourceUserId\n          lwUser {\n            ...UsersMinimumInfo\n          }\n        }\n      }\n    }\n  }\n": typeof types.ElicitPredictionDocument,
    "\n  query IframeWidgetSrcdocQuery($widgetId: String!) {\n    iframeWidgetSrcdoc(selector: {_id: $widgetId}) {\n      result {\n        _id\n        html\n      }\n    }\n  }\n": typeof types.IframeWidgetSrcdocQueryDocument,
    "\n    query RecentlyActiveDialogues($limit: Int) {\n      RecentlyActiveDialogues(limit: $limit) {\n        results {\n          ...PostsListWithVotes\n        }\n      }\n    }\n  ": typeof types.RecentlyActiveDialoguesDocument,
    "\n    query MyDialogues($limit: Int) {\n      MyDialogues(limit: $limit) {\n        results {\n          ...PostsListWithVotes\n        }\n      }\n    }\n  ": typeof types.MyDialoguesDocument,
    "\n  query DialoguesPage($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsListWithVotes\n      }\n    }\n  }\n": typeof types.DialoguesPageDocument,
    "\n  mutation updatePostBanUserFromPostDropdownItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsPage\n      }\n    }\n  }\n": typeof types.updatePostBanUserFromPostDropdownItemDocument,
    "\n  query CommentActions($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsDetails\n      }\n    }\n  }\n": typeof types.CommentActionsDocument,
    "\n  mutation updateCommentEditQuickTakeTagsDialog($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n": typeof types.updateCommentEditQuickTakeTagsDialogDocument,
    "\n    mutation lockThread($commentId: String!, $until: String) {\n      lockThread(commentId: $commentId, until: $until)\n    }\n  ": typeof types.lockThreadDocument,
    "\n    mutation unlockThread($commentId: String!) {\n      unlockThread(commentId: $commentId)\n    }\n  ": typeof types.unlockThreadDocument,
    "\n  mutation alignmentComment($commentId: String!, $af: Boolean!) {\n    alignmentComment(commentId: $commentId, af: $af) {\n      ...CommentsList\n    }\n  }\n": typeof types.alignmentCommentDocument,
    "\n  mutation updateCommentMoveToAnswersDropdownItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n": typeof types.updateCommentMoveToAnswersDropdownItemDocument,
    "\n  mutation updateCommentPinToProfileDropdownItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n": typeof types.updateCommentPinToProfileDropdownItemDocument,
    "\n  mutation updateCommentRetractCommentDropdownItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n": typeof types.updateCommentRetractCommentDropdownItemDocument,
    "\n  mutation updateCommentShortformFrontpageDropdownItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n": typeof types.updateCommentShortformFrontpageDropdownItemDocument,
    "\n  mutation updateCommentToggleIsModeratorCommentDropdownItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n": typeof types.updateCommentToggleIsModeratorCommentDropdownItemDocument,
    "\n    mutation moderateComment($commentId: String, $deleted: Boolean, $deletedReason: String, $deletedPublic: Boolean) {\n      moderateComment(commentId: $commentId, deleted: $deleted, deletedReason: $deletedReason, deletedPublic: $deletedPublic) {\n        ...CommentsList\n      }\n    }\n  ": typeof types.moderateCommentDocument,
    "\n  mutation updateUserApproveNewUserDropdownItem($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n": typeof types.updateUserApproveNewUserDropdownItemDocument,
    "\n  mutation updatePostDeleteDraftDropdownItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.updatePostDeleteDraftDropdownItemDocument,
    "\n  mutation updatePostExcludeFromRecommendationsDropdownItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.updatePostExcludeFromRecommendationsDropdownItemDocument,
    "\n  query PostLLMScoreQuery($postId: String!) {\n    post(selector: { _id: $postId }) {\n      result {\n        _id\n        contents {\n          _id\n          html\n        }\n        automatedContentEvaluations {\n          ...AutomatedContentEvaluationsFragment\n        }\n      }\n    }\n  }\n": typeof types.PostLLMScoreQueryDocument,
    "\n  query llmPolicyViolationTemplateQuery($selector: SelectorInput) {\n    moderationTemplate(selector: $selector) {\n      result {\n        ...ModerationTemplateFragment\n      }\n    }\n  }\n": typeof types.llmPolicyViolationTemplateQueryDocument,
    "\n  mutation unlistLlmPost($postId: String!, $modCommentHtml: String!) {\n    unlistLlmPost(postId: $postId, modCommentHtml: $modCommentHtml)\n  }\n": typeof types.unlistLlmPostDocument,
    "\n  mutation unapproveUserLlmPolicyViolation($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n": typeof types.unapproveUserLlmPolicyViolationDocument,
    "\n    mutation markAsReadOrUnread($postId: String, $isRead: Boolean) {\n      markAsReadOrUnread(postId: $postId, isRead: $isRead)\n    }\n  ": typeof types.markAsReadOrUnreadDocument,
    "\n  mutation updatePostMoveToDraftDropdownItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.updatePostMoveToDraftDropdownItemDocument,
    "\n  mutation updatePostMoveToFrontpageDropdownItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.updatePostMoveToFrontpageDropdownItemDocument,
    "\n  mutation updatePostResyncRssDropdownItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsEdit\n      }\n    }\n  }\n": typeof types.updatePostResyncRssDropdownItemDocument,
    "\n    query getRssPostChanges($postId: String!) {\n      RssPostChanges(postId: $postId) {\n        isChanged\n        newHtml\n        htmlDiff\n      }\n    }\n  ": typeof types.getRssPostChangesDocument,
    "\n  mutation updateUserShortformDropdownItem($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n": typeof types.updateUserShortformDropdownItemDocument,
    "\n  mutation setPostSuggestedForCurationSuggestCuratedDropdownItem($postId: String!, $suggested: Boolean!) {\n    setPostSuggestedForCuration(postId: $postId, suggested: $suggested) {\n      ...PostsList\n    }\n  }\n": typeof types.setPostSuggestedForCurationSuggestCuratedDropdownItemDocument,
    "\n    mutation setIsHidden($postId: String!, $isHidden: Boolean!) {\n      setIsHidden(postId: $postId, isHidden: $isHidden) {\n        ...UsersCurrent\n      }\n    }\n  ": typeof types.setIsHiddenDocument,
    "\n  query multiPostCKPostEditorQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsMinimumInfo\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostCKPostEditorQueryDocument,
    "\n    mutation sendNewDialogueMessageNotification($postId: String!, $dialogueHtml: String!) {\n      sendNewDialogueMessageNotification(postId: $postId, dialogueHtml: $dialogueHtml)\n    }\n  ": typeof types.sendNewDialogueMessageNotificationDocument,
    "\n  mutation updatePostEditTitle($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsMinimumInfo\n      }\n    }\n  }\n": typeof types.updatePostEditTitleDocument,
    "\n  query multiRevisionPostVersionHistoryQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionMetadataWithChangeMetrics\n      }\n      totalCount\n    }\n  }\n": typeof types.multiRevisionPostVersionHistoryQueryDocument,
    "\n  query PostVersionHistory($documentId: String) {\n    revision(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...RevisionDisplay\n        ...RevisionMetadata\n      }\n    }\n  }\n": typeof types.PostVersionHistoryDocument,
    "\n    mutation revertPostToRevision($postId: String!, $revisionId: String!) {\n      revertPostToRevision(postId: $postId, revisionId: $revisionId) {\n        ...PostsEdit\n      }\n    }\n  ": typeof types.revertPostToRevisionDocument,
    "\n  query PresenceList($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n": typeof types.PresenceListDocument,
    "\n  query multiRevisionTagVersionHistoryQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionMetadataWithChangeMetrics\n      }\n      totalCount\n    }\n  }\n": typeof types.multiRevisionTagVersionHistoryQueryDocument,
    "\n  query TagVersionHistory($documentId: String) {\n    revision(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...RevisionDisplay\n      }\n    }\n  }\n": typeof types.TagVersionHistoryDocument,
    "\n    mutation revertToRevision($tagId: String!, $revertToRevisionId: String!, $contributorsLimit: Int) {\n      revertTagToRevision(tagId: $tagId, revertToRevisionId: $revertToRevisionId) {\n        ...TagPageFragment\n      }\n    }\n  ": typeof types.revertToRevisionDocument,
    "\n  mutation createElicitQuestionCreateClaimDialog($data: CreateElicitQuestionDataInput!) {\n    createElicitQuestion(data: $data) {\n      data {\n        ...ElicitQuestionFragment\n      }\n    }\n  }\n": typeof types.createElicitQuestionCreateClaimDialogDocument,
    "\n  query LlmModelOptions {\n    LlmModelOptions\n  }\n": typeof types.LlmModelOptionsDocument,
    "\n    query ConvertDocument($document: JSON, $targetFormat: String) {\n      convertDocument(document: $document, targetFormat: $targetFormat)\n    }\n  ": typeof types.ConvertDocumentDocument,
    "\n  query FMCrosspostControl($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersCrosspostInfo\n      }\n    }\n  }\n": typeof types.FMCrosspostControlDocument,
    "\n    mutation unlinkCrossposter {\n      unlinkCrossposter\n    }\n  ": typeof types.unlinkCrossposterDocument,
    "\n  query ImageUpload($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n": typeof types.ImageUploadDocument,
    "\n  query multiPodcastEpisodePodcastEpisodeInputQuery($selector: PodcastEpisodeSelector, $limit: Int, $enableTotal: Boolean) {\n    podcastEpisodes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PodcastEpisodeFull\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPodcastEpisodePodcastEpisodeInputQueryDocument,
    "\n  query multiPodcastPodcastEpisodeInputQuery($selector: PodcastSelector, $limit: Int, $enableTotal: Boolean) {\n    podcasts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PodcastSelect\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPodcastPodcastEpisodeInputQueryDocument,
    "\n  mutation createPodcastEpisodePodcastEpisodeInput($data: CreatePodcastEpisodeDataInput!) {\n    createPodcastEpisode(data: $data) {\n      data {\n        ...PodcastEpisodeCreateFragment\n      }\n    }\n  }\n": typeof types.createPodcastEpisodePodcastEpisodeInputDocument,
    "\n  query multiLocalgroupSelectLocalgroupQuery($selector: LocalgroupSelector, $limit: Int, $enableTotal: Boolean) {\n    localgroups(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...localGroupsBase\n      }\n      totalCount\n    }\n  }\n": typeof types.multiLocalgroupSelectLocalgroupQueryDocument,
    "\n  query SequencesListEditorItem($documentId: String) {\n    sequence(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...SequencesPageFragment\n      }\n    }\n  }\n": typeof types.SequencesListEditorItemDocument,
    "\n  query SingleTagItem($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagBasicInfo\n      }\n    }\n  }\n": typeof types.SingleTagItemDocument,
    "\n  query SingleUsersItem($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersProfile\n      }\n    }\n  }\n": typeof types.SingleUsersItemDocument,
    "\n  query TagSelect($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagBasicInfo\n      }\n    }\n  }\n": typeof types.TagSelectDocument,
    "\n    query MultiPostAnalyticsQuery($userId: String, $postIds: [String], $sortBy: String, $desc: Boolean, $limit: Int) {\n      MultiPostAnalytics(userId: $userId, postIds: $postIds, sortBy: $sortBy, desc: $desc, limit: $limit) {\n        posts {\n          _id\n          title\n          slug\n          postedAt\n          views\n          uniqueViews\n          reads\n          meanReadingTime\n          karma\n          comments\n        }\n        totalCount\n      }\n    }\n  ": typeof types.MultiPostAnalyticsQueryDocument,
    "\n    query AnalyticsSeriesQuery($userId: String, $postIds: [String], $startDate: Date, $endDate: Date) {\n      AnalyticsSeries(userId: $userId, postIds: $postIds, startDate: $startDate, endDate: $endDate) {\n        date\n        views\n        reads\n        karma\n        comments\n      }\n    }\n  ": typeof types.AnalyticsSeriesQueryDocument,
    "\n  query multiBookmarkuseBookmarkQuery($selector: BookmarkSelector, $limit: Int, $enableTotal: Boolean) {\n    bookmarks(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...BookmarksMinimumInfoFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiBookmarkuseBookmarkQueryDocument,
    "\n    mutation SetIsBookmarkedMutation($input: SetIsBookmarkedInput!) {\n      setIsBookmarked(input: $input) {\n        data {\n          ...BookmarksMinimumInfoFragment\n        }\n      }\n    }\n  ": typeof types.SetIsBookmarkedMutationDocument,
    "\n  query reviewVotesForPostAndUser($postId: String!, $userId: String!) {\n    reviewVotes(selector: { reviewVotesForPostAndUser: { postId: $postId, userId: $userId } }, limit: 1) {\n      results {\n        _id\n        qualitativeScore\n        quadraticScore\n      }\n    }\n  }\n": typeof types.reviewVotesForPostAndUserDocument,
    "\n      mutation UserExpandFrontpageSection($section: String!, $expanded: Boolean!) {\n        UserExpandFrontpageSection(section: $section, expanded: $expanded)\n      }\n    ": typeof types.UserExpandFrontpageSectionDocument,
    "\n  query multiTagfilterSettingsQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagBasicInfo\n      }\n      totalCount\n    }\n  }\n": typeof types.multiTagfilterSettingsQueryDocument,
    "\n    mutation initiateConversation($participantIds: [String!]!, $af: Boolean, $moderator: Boolean) {\n      initiateConversation(participantIds: $participantIds, af: $af, moderator: $moderator) {\n        ...ConversationsMinimumInfo\n      }\n    }\n  ": typeof types.initiateConversationDocument,
    "\n      mutation markConversationRead($conversationId: String!) {\n        markConversationRead(conversationId: $conversationId)\n      }\n    ": typeof types.markConversationReadDocument,
    "\n  query multiCommentModerationSidebarQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshineCommentsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentModerationSidebarQueryDocument,
    "\n  query multiSubscriptionuseNotifyMeQuery($selector: SubscriptionSelector, $limit: Int, $enableTotal: Boolean) {\n    subscriptions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SubscriptionState\n      }\n      totalCount\n    }\n  }\n": typeof types.multiSubscriptionuseNotifyMeQueryDocument,
    "\n  mutation createSubscriptionuseNotifyMe($data: CreateSubscriptionDataInput!) {\n    createSubscription(data: $data) {\n      data {\n        ...SubscriptionState\n      }\n    }\n  }\n": typeof types.createSubscriptionuseNotifyMeDocument,
    "\n    query PostAnalyticsQuery($postId: String!) {\n      PostAnalytics(postId: $postId) {\n        allViews\n        uniqueClientViews\n        uniqueClientViews10Sec\n        medianReadingTime\n        uniqueClientViews5Min\n        uniqueClientViewsSeries {\n          date\n          uniqueClientViews\n        }\n      }\n    }\n  ": typeof types.PostAnalyticsQueryDocument,
    "\n  query PostsPreviewTooltipSingle($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.PostsPreviewTooltipSingleDocument,
    "\n  query multiPostusePublishedPostsQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshinePostsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostusePublishedPostsQueryDocument,
    "\n    mutation increasePostViewCountMutation($postId: String) {\n      increasePostViewCount(postId: $postId)\n    }\n  ": typeof types.increasePostViewCountMutationDocument,
    "\n    mutation markPostCommentsRead($postId: String!) {\n      markPostCommentsRead(postId: $postId)\n    }\n  ": typeof types.markPostCommentsReadDocument,
    "\n    mutation RefreshDbSettings {\n      RefreshDbSettings\n    }\n  ": typeof types.RefreshDbSettingsDocument,
    "\n  query multiModerationTemplateRejectContentDialogQuery($selector: ModerationTemplateSelector, $limit: Int, $enableTotal: Boolean) {\n    moderationTemplates(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ModerationTemplateFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiModerationTemplateRejectContentDialogQueryDocument,
    "\n  mutation rejectPostMutation($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...SunshinePostsList\n      }\n    }\n  }\n": typeof types.rejectPostMutationDocument,
    "\n  mutation rejectCommentMutation($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsListWithParentMetadata\n      }\n    }\n  }\n": typeof types.rejectCommentMutationDocument,
    "\n  query multiMultiDocumentuseTagOrLensQuery($selector: MultiDocumentSelector, $limit: Int, $enableTotal: Boolean) {\n    multiDocuments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...MultiDocumentParentDocument\n      }\n      totalCount\n    }\n  }\n": typeof types.multiMultiDocumentuseTagOrLensQueryDocument,
    "\n    query UnreadNotificationCountQuery {\n      unreadNotificationCounts {\n        unreadNotifications\n        unreadPrivateMessages\n        faviconBadgeNumber\n        checkedAt\n      }\n    }\n  ": typeof types.UnreadNotificationCountQueryDocument,
    "\n  mutation updateUseruseUpdateCurrentUser($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n": typeof types.updateUseruseUpdateCurrentUserDocument,
    "\n  mutation updateUseruseUpdateGlossaryPinnedState($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n": typeof types.updateUseruseUpdateGlossaryPinnedStateDocument,
    "\n  query UserClientIdsInfoQuery($userId: String) {\n    user(selector: { _id: $userId }) {\n      result {\n        ...UserClientIdsInfo\n      }\n    }\n  }\n": typeof types.UserClientIdsInfoQueryDocument,
    "\n  query multiJargonTermGlossaryEditFormQuery($selector: JargonTermSelector, $limit: Int, $enableTotal: Boolean) {\n    jargonTerms(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...JargonTerms\n      }\n      totalCount\n    }\n  }\n": typeof types.multiJargonTermGlossaryEditFormQueryDocument,
    "\n  mutation updateJargonTermGlossaryEditForm1($selector: SelectorInput!, $data: UpdateJargonTermDataInput!) {\n    updateJargonTerm(selector: $selector, data: $data) {\n      data {\n        ...JargonTerms\n      }\n    }\n  }\n": typeof types.updateJargonTermGlossaryEditForm1Document,
    "\n  mutation updatePostGlossaryEditForm($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsEdit\n      }\n    }\n  }\n": typeof types.updatePostGlossaryEditFormDocument,
    "\n    mutation getNewJargonTerms($postId: String!, $glossaryPrompt: String, $examplePost: String, $exampleTerm: String, $exampleAltTerm: String, $exampleDefinition: String) {\n      getNewJargonTerms(postId: $postId, glossaryPrompt: $glossaryPrompt, examplePost: $examplePost, exampleTerm: $exampleTerm, exampleAltTerm: $exampleAltTerm, exampleDefinition: $exampleDefinition) {\n        ...JargonTerms\n      }\n    }\n  ": typeof types.getNewJargonTermsDocument,
    "\n  query multiPostGlossaryEditorPageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean, $version: String) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsEditQueryFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostGlossaryEditorPageQueryDocument,
    "\n  mutation updateJargonTermJargonEditorRow($selector: SelectorInput!, $data: UpdateJargonTermDataInput!) {\n    updateJargonTerm(selector: $selector, data: $data) {\n      data {\n        ...JargonTerms\n      }\n    }\n  }\n": typeof types.updateJargonTermJargonEditorRowDocument,
    "\n  mutation updateJargonTermJargonTermForm($selector: SelectorInput!, $data: UpdateJargonTermDataInput!) {\n    updateJargonTerm(selector: $selector, data: $data) {\n      data {\n        ...JargonTerms\n      }\n    }\n  }\n": typeof types.updateJargonTermJargonTermFormDocument,
    "\n  mutation createJargonTermJargonTermForm($data: CreateJargonTermDataInput!) {\n    createJargonTerm(data: $data) {\n      data {\n        ...JargonTerms\n      }\n    }\n  }\n": typeof types.createJargonTermJargonTermFormDocument,
    "\n    query getPostsWithApprovedJargon($limit: Int!) {\n      PostsWithApprovedJargon(limit: $limit) {\n        results {\n          post {\n            ...PostsListWithVotes\n          }\n          jargonTerms {\n            ...JargonTerms\n          }\n        }\n      }\n    }\n  ": typeof types.getPostsWithApprovedJargonDocument,
    "\n  query multiCommentAutocompleteModelSettingsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentAutocompleteModelSettingsQueryDocument,
    "\n  query multiPostAutocompleteModelSettingsQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostAutocompleteModelSettingsQueryDocument,
    "\n  query multiLlmConversationLlmChatWrapperQuery($selector: LlmConversationSelector, $limit: Int, $enableTotal: Boolean) {\n    llmConversations(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...LlmConversationsFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiLlmConversationLlmChatWrapperQueryDocument,
    "\n  mutation updateLlmConversationLlmChatWrapper($selector: SelectorInput!, $data: UpdateLlmConversationDataInput!) {\n    updateLlmConversation(selector: $selector, data: $data) {\n      data {\n        ...LlmConversationsFragment\n      }\n    }\n  }\n": typeof types.updateLlmConversationLlmChatWrapperDocument,
    "\n  query LlmChatWrapper($documentId: String) {\n    llmConversation(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...LlmConversationsWithMessagesFragment\n      }\n    }\n  }\n": typeof types.LlmChatWrapperDocument,
    "\n  query multiLlmConversationLlmConversationsViewingPageQuery($selector: LlmConversationSelector, $limit: Int, $enableTotal: Boolean) {\n    llmConversations(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...LlmConversationsViewingPageFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiLlmConversationLlmConversationsViewingPageQueryDocument,
    "\n  query LlmConversationsViewingPage($documentId: String) {\n    llmConversation(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...LlmConversationsWithMessagesFragment\n      }\n    }\n  }\n": typeof types.LlmConversationsViewingPageDocument,
    "\n  query LlmRunPageQuery($runId: String!) {\n    llmRun(selector: { _id: $runId }) {\n      result {\n        ...LlmRunPageFragment\n      }\n    }\n  }\n": typeof types.LlmRunPageQueryDocument,
    "\n  query LlmRunPageCommentQuery($documentId: String) {\n    comment(selector: { _id: $documentId }) {\n      result {\n        ...CommentsList\n        contents {\n          triggerText: plaintextMainText\n        }\n      }\n    }\n  }\n": typeof types.LlmRunPageCommentQueryDocument,
    "\n  mutation updateUserLayout($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n": typeof types.updateUserLayoutDocument,
    "\n  query HocuspocusAuthQuery($collectionName: String, $documentId: String, $linkSharingKey: String) {\n    HocuspocusAuth(collectionName: $collectionName, documentId: $documentId, linkSharingKey: $linkSharingKey) {\n      token\n    }\n  }\n": typeof types.HocuspocusAuthQueryDocument,
    "\n  query GetReviewResultsTableData($year: Int!) {\n    ReviewResultsTableData(year: $year) {\n      year\n      results {\n        rank\n        title\n        postUrl\n        authorName\n        coauthorNames\n        votes\n      }\n    }\n  }\n": typeof types.GetReviewResultsTableDataDocument,
    "\n  query CrossSiteLinkPreviewWithImageDimensionsQuery($url: String!, $forceRefetch: Boolean) {\n    crossSiteLinkPreview(url: $url, forceRefetch: $forceRefetch, includeDebug: false) {\n      title\n      imageUrl\n      imageWidth\n      imageHeight\n      html\n      error\n      status\n      fetchedAt\n      nextRefreshAt\n    }\n  }\n": typeof types.CrossSiteLinkPreviewWithImageDimensionsQueryDocument,
    "\n  query CrossSiteLinkPreviewDebugQuery($url: String!, $forceRefetch: Boolean) {\n    crossSiteLinkPreview(url: $url, forceRefetch: $forceRefetch, includeDebug: true) {\n      title\n      imageUrl\n      imageWidth\n      imageHeight\n      html\n      error\n      status\n      fetchedAt\n      nextRefreshAt\n      debugTitleSource\n      debugImageSource\n      debugHtmlSource\n    }\n  }\n": typeof types.CrossSiteLinkPreviewDebugQueryDocument,
    "\n  query SequencePreview($documentId: String, $allowNull: Boolean) {\n    sequence(input: { selector: { documentId: $documentId }, allowNull: $allowNull }) {\n      result {\n        ...SequenceSummaryFragment\n      }\n    }\n  }\n": typeof types.SequencePreviewDocument,
    "\n  query PostLinkPreviewComment($documentId: String, $allowNull: Boolean) {\n    comment(input: { selector: { documentId: $documentId }, allowNull: $allowNull }) {\n      result {\n        ...CommentsList\n      }\n    }\n  }\n": typeof types.PostLinkPreviewCommentDocument,
    "\n  query PostLinkPreviewPost($documentId: String, $allowNull: Boolean) {\n    post(input: { selector: { documentId: $documentId }, allowNull: $allowNull }) {\n      result {\n        ...PostsListForLinkPreview\n      }\n    }\n  }\n": typeof types.PostLinkPreviewPostDocument,
    "\n    query ArbitalPageRequest($arbitalSlug: String!) {\n      ArbitalPageData(pageAlias: $arbitalSlug) {\n        title\n        html\n      }\n    }\n  ": typeof types.ArbitalPageRequestDocument,
    "\n  query UserLinkPreview($slug: String!) {\n    users(selector: { usersProfile: { slug: $slug } }, limit: 1, enableTotal: false) {\n      results {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n": typeof types.UserLinkPreviewDocument,
    "\n  query multiUserCommunityMapQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersMapEntry\n      }\n      totalCount\n    }\n  }\n": typeof types.multiUserCommunityMapQueryDocument,
    "\n  query multiLocalgroupCommunityMapQuery($selector: LocalgroupSelector, $limit: Int, $enableTotal: Boolean) {\n    localgroups(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...localGroupsHomeFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiLocalgroupCommunityMapQueryDocument,
    "\n  query multiPostCommunityMapQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostCommunityMapQueryDocument,
    "\n  mutation updateLocalgroupGroupFormDialog($selector: SelectorInput!, $data: UpdateLocalgroupDataInput!) {\n    updateLocalgroup(selector: $selector, data: $data) {\n      data {\n        ...localGroupsHomeFragment\n      }\n    }\n  }\n": typeof types.updateLocalgroupGroupFormDialogDocument,
    "\n  mutation createLocalgroupGroupFormDialog($data: CreateLocalgroupDataInput!) {\n    createLocalgroup(data: $data) {\n      data {\n        ...localGroupsHomeFragment\n      }\n    }\n  }\n": typeof types.createLocalgroupGroupFormDialogDocument,
    "\n  query GroupFormDialog($documentId: String) {\n    localgroup(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...localGroupsEdit\n      }\n    }\n  }\n": typeof types.GroupFormDialogDocument,
    "\n  query multiPostLocalGroupPageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostLocalGroupPageQueryDocument,
    "\n  query LocalGroupPage($documentId: String) {\n    localgroup(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...localGroupsHomeFragment\n      }\n    }\n  }\n": typeof types.LocalGroupPageDocument,
    "\n  query multiSubscriptionLocalGroupSubscribersQuery($selector: SubscriptionSelector, $limit: Int, $enableTotal: Boolean) {\n    subscriptions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...MembersOfGroupFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiSubscriptionLocalGroupSubscribersQueryDocument,
    "\n  query multiLocalgroupLocalGroupsListQuery($selector: LocalgroupSelector, $limit: Int, $enableTotal: Boolean) {\n    localgroups(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...localGroupsHomeFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiLocalgroupLocalGroupsListQueryDocument,
    "\n  query SetPersonalMapLocationDialog($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersEdit\n      }\n    }\n  }\n": typeof types.SetPersonalMapLocationDialogDocument,
    "\n  query multiPostTabNavigationEventsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SidebarEvent\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostTabNavigationEventsListQueryDocument,
    "\n  query multiMessageConversationContentsQuery($selector: MessageSelector, $limit: Int, $enableTotal: Boolean) {\n    messages(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...messageListFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiMessageConversationContentsQueryDocument,
    "\n  mutation updateConversationInboxNavigation($selector: SelectorInput!, $data: UpdateConversationDataInput!) {\n    updateConversation(selector: $selector, data: $data) {\n      data {\n        ...ConversationsList\n      }\n    }\n  }\n": typeof types.updateConversationInboxNavigationDocument,
    "\n  query multiMessageConversationPreviewQuery($selector: MessageSelector, $limit: Int, $enableTotal: Boolean) {\n    messages(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...messageListFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiMessageConversationPreviewQueryDocument,
    "\n  query singleMessageConversationPreviewQuery($documentId: String) {\n    message(selector: { documentId: $documentId }) {\n      result {\n        ...messageListFragment\n      }\n    }\n  }\n": typeof types.singleMessageConversationPreviewQueryDocument,
    "\n  query ConversationPreview($documentId: String) {\n    conversation(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...ConversationsList\n      }\n    }\n  }\n": typeof types.ConversationPreviewDocument,
    "\n  mutation updateConversationConversationTitleEditForm($selector: SelectorInput!, $data: UpdateConversationDataInput!) {\n    updateConversation(selector: $selector, data: $data) {\n      data {\n        ...ConversationsList\n      }\n    }\n  }\n": typeof types.updateConversationConversationTitleEditFormDocument,
    "\n  query multiConversationFriendlyInboxQuery($selector: ConversationSelector, $limit: Int, $enableTotal: Boolean) {\n    conversations(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ConversationsListWithReadStatus\n      }\n      totalCount\n    }\n  }\n": typeof types.multiConversationFriendlyInboxQueryDocument,
    "\n  query FriendlyInbox($documentId: String) {\n    conversation(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...ConversationsListWithReadStatus\n      }\n    }\n  }\n": typeof types.FriendlyInboxDocument,
    "\n  query MessageUserGetUserBySlug($slug: String!) {\n    GetUserBySlug(slug: $slug) {\n      ...UsersMinimumInfo\n    }\n  }\n": typeof types.MessageUserGetUserBySlugDocument,
    "\n  mutation createMessageMessagesNewForm($data: CreateMessageDataInput!) {\n    createMessage(data: $data) {\n      data {\n        ...messageListFragment\n      }\n    }\n  }\n": typeof types.createMessageMessagesNewFormDocument,
    "\n  query MessagesNewForm($documentId: String) {\n    moderationTemplate(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...ModerationTemplateFragment\n      }\n    }\n  }\n": typeof types.MessagesNewFormDocument,
    "\n  mutation updateModerationTemplateModerationTemplateForm($selector: SelectorInput!, $data: UpdateModerationTemplateDataInput!) {\n    updateModerationTemplate(selector: $selector, data: $data) {\n      data {\n        ...ModerationTemplateFragment\n      }\n    }\n  }\n": typeof types.updateModerationTemplateModerationTemplateFormDocument,
    "\n  mutation createModerationTemplateModerationTemplateForm($data: CreateModerationTemplateDataInput!) {\n    createModerationTemplate(data: $data) {\n      data {\n        ...ModerationTemplateFragment\n      }\n    }\n  }\n": typeof types.createModerationTemplateModerationTemplateFormDocument,
    "\n  query multiModerationTemplateModerationTemplatesPageQuery($selector: ModerationTemplateSelector, $limit: Int, $enableTotal: Boolean) {\n    moderationTemplates(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ModerationTemplateFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiModerationTemplateModerationTemplatesPageQueryDocument,
    "\n  mutation PreviewNarrationNamePronunciationMutation($userId: String!, $pronunciation: String!) {\n    previewNarrationNamePronunciation(userId: $userId, pronunciation: $pronunciation)\n  }\n": typeof types.PreviewNarrationNamePronunciationMutationDocument,
    "\n  query NarrationOptionsQuery {\n    narrationOptions {\n      voices {\n        voiceId\n        name\n        description\n        previewUrl\n      }\n      adminOptions {\n        voices {\n          voiceId\n          name\n          description\n          previewUrl\n        }\n        models {\n          modelId\n          name\n        }\n      }\n    }\n  }\n": typeof types.NarrationOptionsQueryDocument,
    "\n  query NarrationSelectableVoicesQuery {\n    narrationSelectableVoices {\n      voiceId\n      name\n      description\n      previewUrl\n    }\n  }\n": typeof types.NarrationSelectableVoicesQueryDocument,
    "\n  mutation PrepareNarrationMutation($postId: String!) {\n    prepareNarration(postId: $postId) {\n      ...NarrationScriptFragment\n    }\n  }\n": typeof types.PrepareNarrationMutationDocument,
    "\n  mutation PrepareCommentNarrationMutation($commentId: String!) {\n    prepareCommentNarration(commentId: $commentId) {\n      ...NarrationScriptFragment\n    }\n  }\n": typeof types.PrepareCommentNarrationMutationDocument,
    "\n  mutation GenerateNarrationSegmentAudioMutation($narrationSegmentId: String!, $voice: NarrationVoiceChoiceInput!) {\n    generateNarrationSegmentAudio(narrationSegmentId: $narrationSegmentId, voice: $voice) {\n      ...NarrationSegmentAudioFragment\n    }\n  }\n": typeof types.GenerateNarrationSegmentAudioMutationDocument,
    "\n  mutation AlignNarrationRecordingMutation($narrationScriptId: String!) {\n    alignNarrationRecording(narrationScriptId: $narrationScriptId) {\n      ...NarrationRecordingAlignmentFragment\n    }\n  }\n": typeof types.AlignNarrationRecordingMutationDocument,
    "\n  query NarrationSegmentAudiosQuery($narrationScriptId: String!, $voice: NarrationVoiceChoiceInput!) {\n    narrationSegmentAudios(narrationScriptId: $narrationScriptId, voice: $voice) {\n      ...NarrationSegmentAudioFragment\n    }\n  }\n": typeof types.NarrationSegmentAudiosQueryDocument,
    "\n  query CommentOnYourDraftNotificationHover($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsMinimumInfo\n      }\n    }\n  }\n": typeof types.CommentOnYourDraftNotificationHoverDocument,
    "\n  mutation GenerateAiDigestEmailSamplesMutation(\n    $userSlug: String!\n    $count: Int\n    $countsTowardHistory: Boolean\n  ) {\n    GenerateAiDigestIssues(\n      userSlug: $userSlug\n      count: $count\n      countsTowardHistory: $countsTowardHistory\n    )\n  }\n": typeof types.GenerateAiDigestEmailSamplesMutationDocument,
    "\n  query DigestPreviewReaderQuery($userSlug: String!) {\n    users(selector: { usersProfile: { slug: $userSlug } }, limit: 1, enableTotal: false) {\n      results {\n        _id\n      }\n    }\n  }\n": typeof types.DigestPreviewReaderQueryDocument,
    "\n  query AiDigestEmailSamplesQuery($recipientId: String!, $limit: Int) {\n    aiDigestIssues(\n      selector: { recipientIssues: { recipientId: $recipientId } }\n      limit: $limit\n      enableTotal: false\n    ) {\n      results {\n        ...AiDigestIssuesList\n      }\n    }\n  }\n": typeof types.AiDigestEmailSamplesQueryDocument,
    "\n  mutation ClearAiDigestEmailSampleHistoryMutation($userSlug: String!, $days: Int!) {\n    ClearAiDigestRecommendationHistory(userSlug: $userSlug, days: $days)\n  }\n": typeof types.ClearAiDigestEmailSampleHistoryMutationDocument,
    "\n  query AiDigestEmailSamplePreviewQuery($issueId: String!) {\n    AiDigestEmailSamplePreview(issueId: $issueId) {\n      email {\n        to\n        subject\n        html\n        text\n      }\n      durationMs\n      calls {\n        purpose\n        modelId\n        promptVersion\n        systemPrompt\n        prompt\n        inputTokenCount\n        outputTokenCount\n        uncachedInputTokenCount\n        cacheReadInputTokenCount\n        cacheWriteInputTokenCount\n        costUsd\n        toolCalls {\n          toolName\n          input\n        }\n      }\n    }\n  }\n": typeof types.AiDigestEmailSamplePreviewQueryDocument,
    "\n      query EmailPreviewQuery($notificationIds: [String], $postId: String) {\n        EmailPreview(notificationIds: $notificationIds, postId: $postId) { to subject html text }\n      }\n  ": typeof types.EmailPreviewQueryDocument,
    "\n  mutation SendEmailPreviewToSelf($input: AdminSendTestEmailInput!) {\n    adminSendTestEmail(input: $input) {\n      ok\n      status\n      email\n    }\n  }\n": typeof types.SendEmailPreviewToSelfDocument,
    "\n  query multiNotificationNotificationsListQuery($selector: NotificationSelector, $limit: Int, $enableTotal: Boolean) {\n    notifications(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...NotificationsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiNotificationNotificationsListQueryDocument,
    "\n  query NotificationsMenuButton($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UserKarmaChanges\n      }\n    }\n  }\n": typeof types.NotificationsMenuButtonDocument,
    "\n  query TagRelNotificationItem($documentId: String) {\n    tagRel(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagRelFragment\n      }\n    }\n  }\n": typeof types.TagRelNotificationItemDocument,
    "\n  query TypoSuggestionHoverQuery($suggestionId: String) {\n    typoSuggestion(selector: { _id: $suggestionId }) {\n      result {\n        ...TypoSuggestionsDefaultFragment\n      }\n    }\n  }\n": typeof types.TypoSuggestionHoverQueryDocument,
    "\n  mutation acceptTypoSuggestionFromHover($suggestionId: String!, $mode: TypoAcceptMode!) {\n    acceptTypoSuggestion(suggestionId: $suggestionId, mode: $mode) {\n      ...TypoSuggestionsDefaultFragment\n    }\n  }\n": typeof types.acceptTypoSuggestionFromHoverDocument,
    "\n  mutation rejectTypoSuggestionFromHover($suggestionId: String!) {\n    rejectTypoSuggestion(suggestionId: $suggestionId) {\n      ...TypoSuggestionsDefaultFragment\n    }\n  }\n": typeof types.rejectTypoSuggestionFromHoverDocument,
    "\n  query multiUserAdminPaymentsPageQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersProfile\n      }\n      totalCount\n    }\n  }\n": typeof types.multiUserAdminPaymentsPageQueryDocument,
    "\n  mutation updateUserEditPaymentInfoPage($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersEdit\n      }\n    }\n  }\n": typeof types.updateUserEditPaymentInfoPageDocument,
    "\n  query AddToCalendarButton($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsPlaintextDescription\n      }\n    }\n  }\n": typeof types.AddToCalendarButtonDocument,
    "\n  mutation getClaudeAccessLink {\n    getClaudeAccessLink\n  }\n": typeof types.getClaudeAccessLinkDocument,
    "\n  query multiPostCurrentOpenThreadPageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsMinimumInfo\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostCurrentOpenThreadPageQueryDocument,
    "\n  query multiPostDraftsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostDraftsListQueryDocument,
    "\n  mutation updatePostDraftsList($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.updatePostDraftsListDocument,
    "\n  query latestGoogleDocMetadataSidebar($postId: String!) {\n    latestGoogleDocMetadata(postId: $postId)\n  }\n": typeof types.latestGoogleDocMetadataSidebarDocument,
    "\n  mutation ImportGoogleDocSidebar($fileUrl: String!, $postId: String) {\n    ImportGoogleDoc(fileUrl: $fileUrl, postId: $postId) {\n      ...PostsBase\n    }\n  }\n": typeof types.ImportGoogleDocSidebarDocument,
    "\n  mutation ConvertDocumentEditorType($documentId: String!, $collectionName: ConvertibleCollectionName!, $fieldName: String!, $document: JSON!, $targetFormat: String!) {\n    convertDocumentEditorType(documentId: $documentId, collectionName: $collectionName, fieldName: $fieldName, document: $document, targetFormat: $targetFormat)\n  }\n": typeof types.ConvertDocumentEditorTypeDocument,
    "\n  mutation updatePostExternalPostImporter($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.updatePostExternalPostImporterDocument,
    "\n  mutation createCommentExternalPostImporter($data: CreateCommentDataInput!) {\n    createComment(data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n": typeof types.createCommentExternalPostImporterDocument,
    "\n    mutation importUrlAsDraftPost($url: String!) {\n      importUrlAsDraftPost(url: $url) {\n        alreadyExists\n        post {\n          _id\n          slug\n          title\n          content\n          url\n          postedAt\n          createdAt\n          modifiedAt\n          userId\n          draft\n          coauthorUserIds\n        }\n      }\n    }\n  ": typeof types.importUrlAsDraftPostDocument,
    "\n  query FeedPostsHighlight($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsExpandedHighlight\n      }\n    }\n  }\n": typeof types.FeedPostsHighlightDocument,
    "\n  query getRecombeeLatestPosts($limit: Int, $settings: JSON) {\n    RecombeeLatestPosts(limit: $limit, settings: $settings) {\n      results {\n        post {\n          ...PostsListWithVotes\n        }\n        scenario\n        recommId\n        generatedAt\n        curated\n        stickied\n      }\n    }\n  }\n": typeof types.getRecombeeLatestPostsDocument,
    "\n  query getRecombeeHybridPosts($limit: Int, $settings: JSON) {\n    RecombeeHybridPosts(limit: $limit, settings: $settings) {\n      results {\n        post {\n          ...PostsListWithVotes\n        }\n        scenario\n        recommId\n        generatedAt\n        curated\n        stickied\n      }\n    }\n  }\n": typeof types.getRecombeeHybridPostsDocument,
    "\n  query getClassicFrontpagePosts($limit: Int, $settings: JSON) {\n    ClassicFrontpagePosts(limit: $limit, settings: $settings) {\n      results {\n        post {\n          ...PostsListWithVotes\n        }\n        scenario\n        recommId\n        generatedAt\n        curated\n        stickied\n      }\n    }\n  }\n": typeof types.getClassicFrontpagePostsDocument,
    "\n  query multiPostLWPostsByVoteQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostLWPostsByVoteQueryDocument,
    "\n  mutation createPostNewDialogueDialog($data: CreatePostDataInput!) {\n    createPost(data: $data) {\n      data {\n        ...PostsEdit\n      }\n    }\n  }\n": typeof types.createPostNewDialogueDialogDocument,
    "\n  mutation updatePostPostForm($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsEditMutationFragment\n      }\n      crosspostUpdateWarning\n    }\n  }\n": typeof types.updatePostPostFormDocument,
    "\n  mutation createPostPostForm($data: CreatePostDataInput!) {\n    createPost(data: $data) {\n      data {\n        ...PostsEditMutationFragment\n      }\n    }\n  }\n": typeof types.createPostPostFormDocument,
    "\n  query multiUserMostValuablePostPostMostValuableCheckboxQuery($selector: UserMostValuablePostSelector, $limit: Int, $enableTotal: Boolean) {\n    userMostValuablePosts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UserMostValuablePostInfo\n      }\n      totalCount\n    }\n  }\n": typeof types.multiUserMostValuablePostPostMostValuableCheckboxQueryDocument,
    "\n  mutation updateUserMostValuablePostPostMostValuableCheckbox($selector: SelectorInput!, $data: UpdateUserMostValuablePostDataInput!) {\n    updateUserMostValuablePost(selector: $selector, data: $data) {\n      data {\n        ...UserMostValuablePostInfo\n      }\n    }\n  }\n": typeof types.updateUserMostValuablePostPostMostValuableCheckboxDocument,
    "\n  mutation createUserMostValuablePostPostMostValuableCheckbox($data: CreateUserMostValuablePostDataInput!) {\n    createUserMostValuablePost(data: $data) {\n      data {\n        ...UserMostValuablePostInfo\n      }\n    }\n  }\n": typeof types.createUserMostValuablePostPostMostValuableCheckboxDocument,
    "\n  query multiPostPostsByVoteQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostPostsByVoteQueryDocument,
    "\n  query multiVotePostsByVoteWrapperQuery($selector: VoteSelector, $limit: Int, $enableTotal: Boolean) {\n    votes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UserVotes\n      }\n      totalCount\n    }\n  }\n": typeof types.multiVotePostsByVoteWrapperQueryDocument,
    "\n  query multiRevisionPostsCompareRevisionsQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionHistoryEntry\n      }\n      totalCount\n    }\n  }\n": typeof types.multiRevisionPostsCompareRevisionsQueryDocument,
    "\n  query PostsCompareRevisions($documentId: String, $sequenceId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsWithNavigation\n      }\n    }\n  }\n": typeof types.PostsCompareRevisionsDocument,
    "\n  query multiCommentPostsDialogItemNewCommentsListQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentPostsDialogItemNewCommentsListQueryDocument,
    "\n  query PostsEditFormUser($documentId: String, $eventForm: Boolean) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersCurrentPostRateLimit\n        hasApprovedContent\n      }\n    }\n  }\n": typeof types.PostsEditFormUserDocument,
    "\n  query LinkSharingEditQuery($postId: String!, $linkSharingKey: String!, $version: String) {\n    getLinkSharedPost(postId: $postId, linkSharingKey: $linkSharingKey) {\n      ...PostsEditQueryFragment\n    }\n  }\n": typeof types.LinkSharingEditQueryDocument,
    "\n  query PostsGroupDetails($documentId: String) {\n    localgroup(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...localGroupsHomeFragment\n      }\n    }\n  }\n": typeof types.PostsGroupDetailsDocument,
    "\n  query PostsHighlight($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsExpandedHighlight\n      }\n    }\n  }\n": typeof types.PostsHighlightDocument,
    "\n  query multiCommentPostsItemNewCommentsListQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentPostsItemNewCommentsListQueryDocument,
    "\n    query LatestDialogueMessages($dialogueId: String!, $unreadCount: Int!) {\n      latestDialogueMessages(dialogueId: $dialogueId, numMessages: $unreadCount)\n    }\n  ": typeof types.LatestDialogueMessagesDocument,
    "\n  query PostsItemWrapper($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.PostsItemWrapperDocument,
    "\n  query FrontpagePostScoreBreakdown($postId: String!, $filterSettings: JSON!, $scoringOverrides: JSON) {\n    FrontpagePostScoreBreakdown(postId: $postId, filterSettings: $filterSettings, scoringOverrides: $scoringOverrides) {\n      filteredScore\n      additiveTerms {\n        label\n        value\n      }\n      multiplicativeTerms {\n        label\n        value\n      }\n      ageHours\n      ageOffsetHours\n      decayExponent\n      decayDivisor\n      activityFactor\n    }\n  }\n": typeof types.FrontpagePostScoreBreakdownDocument,
    "\n  mutation createPostPostsNewForm($data: CreatePostDataInput!) {\n    createPost(data: $data) {\n      data {\n        ...PostsEdit\n      }\n    }\n  }\n": typeof types.createPostPostsNewFormDocument,
    "\n  query PostsNewForm4($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersEdit\n      }\n    }\n  }\n": typeof types.PostsNewForm4Document,
    "\n  query PostsNewForm3($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsEditMutationFragment\n      }\n    }\n  }\n": typeof types.PostsNewForm3Document,
    "\n  query PostsNewForm2($documentId: String) {\n    localgroup(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...localGroupsIsOnline\n      }\n    }\n  }\n": typeof types.PostsNewForm2Document,
    "\n  query PostsNewForm1($documentId: String, $version: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsEditQueryFragment\n      }\n    }\n  }\n": typeof types.PostsNewForm1Document,
    "\n  query PostsNewForm($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsPage\n      }\n    }\n  }\n": typeof types.PostsNewFormDocument,
    "\n  query multiReviewWinnerBestOfLessWrongAnnouncementQuery($selector: ReviewWinnerSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewWinners(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ReviewWinnerAnnouncement\n      }\n      totalCount\n    }\n  }\n": typeof types.multiReviewWinnerBestOfLessWrongAnnouncementQueryDocument,
    "\n  mutation createSplashArtCoordinateImageCropPreview($data: CreateSplashArtCoordinateDataInput!) {\n    createSplashArtCoordinate(data: $data) {\n      data {\n        ...SplashArtCoordinates\n      }\n    }\n  }\n": typeof types.createSplashArtCoordinateImageCropPreviewDocument,
    "\n  mutation createSplashArtCoordinatePostWithArtGrid($data: CreateSplashArtCoordinateDataInput!) {\n    createSplashArtCoordinate(data: $data) {\n      data {\n        ...SplashArtCoordinatesEdit\n      }\n    }\n  }\n": typeof types.createSplashArtCoordinatePostWithArtGridDocument,
    "\n  mutation upscaleReviewWinnerArtPostWithArtGrid($reviewWinnerArtId: String!) {\n    upscaleReviewWinnerArt(reviewWinnerArtId: $reviewWinnerArtId) {\n      ...ReviewWinnerArtImages\n    }\n  }\n": typeof types.upscaleReviewWinnerArtPostWithArtGridDocument,
    "\n    mutation flipSplashArtImage($reviewWinnerArtId: String!) {\n      flipSplashArtImage(reviewWinnerArtId: $reviewWinnerArtId)\n    }\n  ": typeof types.flipSplashArtImageDocument,
    "\n  query multiReviewWinnerArtSplashImageEditingOptionsQuery($selector: ReviewWinnerArtSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewWinnerArts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ReviewWinnerArtImages\n      }\n      totalCount\n    }\n  }\n": typeof types.multiReviewWinnerArtSplashImageEditingOptionsQueryDocument,
    "\n  query PostsPageWrapper1($documentId: String, $sequenceId: String, $version: String) {\n    post(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...PostsWithNavigationAndRevision\n      }\n    }\n  }\n": typeof types.PostsPageWrapper1Document,
    "\n  query PostsRevisionsList($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsRevisionsList\n      }\n    }\n  }\n": typeof types.PostsRevisionsListDocument,
    "\n    mutation RegisterRSVP($postId: String, $name: String, $email: String, $private: Boolean, $response: String) {\n        RSVPToEvent(postId: $postId, name: $name, email: $email, private: $private, response: $response) {\n        ...PostsDetails\n        }\n    }\n  ": typeof types.RegisterRSVPDocument,
    "\n  mutation CancelRSVPToEvent($postId: String, $name: String, $userId: String) {\n    CancelRSVPToEvent(postId: $postId, name: $name, userId: $userId) {\n      ...PostsDetails\n    }\n  }\n": typeof types.CancelRSVPToEventDocument,
    "\n  mutation RestoreRSVPToEvent($postId: String!, $rsvp: RSVPInput!) {\n    RestoreRSVPToEvent(postId: $postId, rsvp: $rsvp) {\n      ...PostsDetails\n    }\n  }\n": typeof types.RestoreRSVPToEventDocument,
    "\n  fragment PostPreload on Post {\n    ...PostsListWithVotes\n  }\n": typeof types.PostPreloadDoc,
    "\n  fragment SequencePreload on Sequence {\n    ...SequencesPageFragment\n  }\n": typeof types.SequencePreloadDoc,
    "\n  query LWPostsPreviewTooltip1($documentId: String, $dialogueMessageId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostWithDialogueMessage\n      }\n    }\n  }\n": typeof types.LWPostsPreviewTooltip1Document,
    "\n  query LWPostsPreviewTooltip($documentId: String, $hash: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...HighlightWithHash\n      }\n    }\n  }\n": typeof types.LWPostsPreviewTooltipDocument,
    "\n  query PostsPreviewTooltipSingle4($documentId: String) {\n    tagRel(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagRelFragment\n      }\n    }\n  }\n": typeof types.PostsPreviewTooltipSingle4Document,
    "\n  query PostsPreviewTooltipSingle3($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentsList\n      }\n    }\n  }\n": typeof types.PostsPreviewTooltipSingle3Document,
    "\n  query PostsSingleWithoutSlug($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...PostsMinimumInfo\n      }\n    }\n  }\n": typeof types.PostsSingleWithoutSlugDocument,
    "\n  query multiPostPostsTimeBlockQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostPostsTimeBlockQueryDocument,
    "\n  mutation createCommentDialogueSubmit($data: CreateCommentDataInput!) {\n    createComment(data: $data) {\n      data {\n        ...CommentEdit\n      }\n    }\n  }\n": typeof types.createCommentDialogueSubmitDocument,
    "\n  query PostsEditFormPost($documentId: String, $version: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsEditQueryFragment\n      }\n    }\n  }\n": typeof types.PostsEditFormPostDocument,
    "\n  query multiCommentPostsPageQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentPostsPageQueryDocument,
    "\n  query postCommentsThreadQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n": typeof types.postCommentsThreadQueryDocument,
    "\n  query PostsPageWrapper($documentId: String, $sequenceId: String) {\n    post(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...PostsWithNavigation\n      }\n    }\n  }\n": typeof types.PostsPageWrapperDocument,
    "\n  query multiPostPingbacksListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostPingbacksListQueryDocument,
    "\n  query multiCommentReviewPillContainerQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentWithRepliesFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentReviewPillContainerQueryDocument,
    "\n  query multiPostusePostQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostusePostQueryDocument,
    "\n  query postsListWithVotes($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n": typeof types.postsListWithVotesDocument,
    "\n  query postsListTagWithVotes($selector: PostSelector, $limit: Int, $enableTotal: Boolean, $tagId: String) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListTagWithVotes\n      }\n      totalCount\n    }\n  }\n": typeof types.postsListTagWithVotesDocument,
    "\n  query RapidPostingConfirmationRecentPosts($userId: String!) {\n    posts(selector: { userPosts: { userId: $userId, sortedBy: \"new\", authorIsUnreviewed: null } }, limit: 3) {\n      results {\n        _id\n        postedAt\n        shortform\n        isEvent\n      }\n    }\n  }\n": typeof types.RapidPostingConfirmationRecentPostsDocument,
    "\n  query multiCommentQuickTakesSectionQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...FrontpageShortformComments\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentQuickTakesSectionQueryDocument,
    "\n  query multiPostRecentDiscussionThreadsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean, $commentsLimit: Int, $maxAgeHours: Int, $af: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsRecentDiscussion\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostRecentDiscussionThreadsListQueryDocument,
    "\n    query CuratedAndPopularThisWeek($limit: Int, $af: Boolean) {\n      CuratedAndPopularThisWeek(limit: $limit, af: $af) {\n        results {\n          ...PostsListWithVotes\n        }\n      }\n    }\n  ": typeof types.CuratedAndPopularThisWeekDocument,
    "\n  query multiPostRecommendationsSamplePageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostRecommendationsSamplePageQueryDocument,
    "\n      mutation observeRecommendation($postId: String!) {\n        observeRecommendation(postId: $postId)\n      }\n    ": typeof types.observeRecommendationDocument,
    "\n      mutation clickRecommendation($postId: String!) {\n        clickRecommendation(postId: $postId)\n      }\n    ": typeof types.clickRecommendationDocument,
    "\n    query ContinueReadingQuery {\n      ContinueReading {\n        sequence {\n          ...SequenceContinueReadingFragment\n        }\n        collection {\n          ...CollectionContinueReadingFragment\n        }\n        nextPost {\n          ...PostsListWithVotes\n        }\n        numRead\n        numTotal\n        lastReadTime\n      }\n    }\n  ": typeof types.ContinueReadingQueryDocument,
    "\n    mutation dismissRecommendation($postId: String) {\n      dismissRecommendation(postId: $postId)\n    }\n  ": typeof types.dismissRecommendationDocument,
    "\n      query RecommendationsQuery($count: Int, $algorithm: JSON) {\n        Recommendations(count: $count, algorithm: $algorithm) {\n          ...PostsListWithVotesAndSequence\n        }\n      }\n    ": typeof types.RecommendationsQueryDocument,
    "\n  mutation SaveResearchEnvironment($conversationId: String!, $withConversation: Boolean!) {\n    saveResearchEnvironment(conversationId: $conversationId, withConversation: $withConversation) {\n      data { _id label sourceEventId createdAt }\n    }\n  }\n": typeof types.SaveResearchEnvironmentDocument,
    "\n  mutation MintDevPreviewUrl($conversationId: String!) {\n    mintDevPreviewUrl(conversationId: $conversationId) {\n      url\n    }\n  }\n": typeof types.MintDevPreviewUrlDocument,
    "\n  query ResearchSandboxRunning($conversationId: String!) {\n    researchSandboxRunning(conversationId: $conversationId)\n  }\n": typeof types.ResearchSandboxRunningDocument,
    "\n  query ConversationChatViewInfo($conversationId: String!) {\n    researchConversation(selector: { _id: $conversationId }) {\n      result {\n        _id\n        title\n      }\n    }\n  }\n": typeof types.ConversationChatViewInfoDocument,
    "\n  mutation ContinueResearchConversationFromChatView($conversationId: String!, $promptHtml: String!, $activeDocumentId: String!) {\n    continueResearchConversation(conversationId: $conversationId, promptHtml: $promptHtml, activeDocumentId: $activeDocumentId) {\n      conversationId\n    }\n  }\n": typeof types.ContinueResearchConversationFromChatViewDocument,
    "\n  mutation CancelResearchConversationFromChatView($conversationId: String!) {\n    cancelResearchConversation(conversationId: $conversationId) {\n      conversationId\n    }\n  }\n": typeof types.CancelResearchConversationFromChatViewDocument,
    "\n  query ResearchDocumentQuery($documentId: String!) {\n    researchDocument(selector: { _id: $documentId }) {\n      result {\n        _id\n        title\n        contents {\n          html\n          originalContents {\n            type\n            data\n          }\n        }\n      }\n    }\n  }\n": typeof types.ResearchDocumentQueryDocument,
    "\n  mutation FireDocumentConversation(\n    $conversationId: String!\n    $projectId: String!\n    $activeDocumentId: String!\n    $promptHtml: String!\n    $baseEnvironmentId: String\n    $runtime: String\n  ) {\n    fireResearchConversation(\n      input: {\n        conversationId: $conversationId\n        projectId: $projectId\n        kind: document\n        activeDocumentId: $activeDocumentId\n        promptHtml: $promptHtml\n        baseEnvironmentId: $baseEnvironmentId\n        runtime: $runtime\n      }\n    ) {\n      conversationId\n    }\n  }\n": typeof types.FireDocumentConversationDocument,
    "\n  query ProjectCommentsDocumentsQuery($projectId: String!) {\n    researchDocuments(selector: { byProject: { projectId: $projectId } }, limit: 200) {\n      results { _id title }\n    }\n  }\n": typeof types.ProjectCommentsDocumentsQueryDocument,
    "\n  mutation CreateResearchDocumentSidebar($projectId: String!, $title: String) {\n    createResearchDocument(data: { projectId: $projectId, title: $title }) {\n      data {\n        _id\n        title\n        createdAt\n      }\n    }\n  }\n": typeof types.CreateResearchDocumentSidebarDocument,
    "\n  mutation RenameResearchDocumentSidebar($id: String!, $title: String) {\n    updateResearchDocument(selector: { _id: $id }, data: { title: $title }) {\n      data {\n        _id\n        title\n      }\n    }\n  }\n": typeof types.RenameResearchDocumentSidebarDocument,
    "\n  mutation RenameResearchConversationSidebar($id: String!, $title: String) {\n    updateResearchConversation(selector: { _id: $id }, data: { title: $title }) {\n      data {\n        _id\n        title\n      }\n    }\n  }\n": typeof types.RenameResearchConversationSidebarDocument,
    "\n  mutation SetResearchDocumentIcon($id: String!, $icon: String) {\n    updateResearchDocument(selector: { _id: $id }, data: { icon: $icon }) {\n      data {\n        _id\n        icon\n      }\n    }\n  }\n": typeof types.SetResearchDocumentIconDocument,
    "\n  mutation SetResearchConversationIcon($id: String!, $icon: String) {\n    updateResearchConversation(selector: { _id: $id }, data: { icon: $icon }) {\n      data {\n        _id\n        icon\n      }\n    }\n  }\n": typeof types.SetResearchConversationIconDocument,
    "\n  mutation ReorderResearchDocuments($projectId: String!, $orderedIds: [String!]!) {\n    reorderResearchDocuments(projectId: $projectId, orderedIds: $orderedIds) {\n      success\n    }\n  }\n": typeof types.ReorderResearchDocumentsDocument,
    "\n  mutation RenameResearchEnvironmentSidebar($id: String!, $label: String!) {\n    updateResearchEnvironment(selector: { _id: $id }, data: { label: $label }) {\n      data {\n        _id\n        label\n      }\n    }\n  }\n": typeof types.RenameResearchEnvironmentSidebarDocument,
    "\n  mutation ArchiveResearchDocument($id: String!, $archived: Boolean!) {\n    updateResearchDocument(selector: { _id: $id }, data: { archived: $archived }) {\n      data {\n        _id\n        archived\n      }\n    }\n  }\n": typeof types.ArchiveResearchDocumentDocument,
    "\n  mutation ArchiveResearchConversation($id: String!, $archived: Boolean!) {\n    updateResearchConversation(selector: { _id: $id }, data: { archived: $archived }) {\n      data {\n        _id\n        archived\n      }\n    }\n  }\n": typeof types.ArchiveResearchConversationDocument,
    "\n  mutation ArchiveResearchEnvironment($id: String!, $archived: Boolean!) {\n    updateResearchEnvironment(selector: { _id: $id }, data: { archived: $archived }) {\n      data {\n        _id\n        archived\n      }\n    }\n  }\n": typeof types.ArchiveResearchEnvironmentDocument,
    "\n  query ResearchConversationSidebarStatuses($projectId: String!) {\n    researchConversationSidebarStatuses(projectId: $projectId) {\n      conversationId\n      turnActive\n      lastActivityAt\n      lastReadAt\n    }\n  }\n": typeof types.ResearchConversationSidebarStatusesDocument,
    "\n  query ResearchProjectListQuery {\n    researchProjects(selector: { default: {} }, limit: 100) {\n      results {\n        _id\n        title\n        description\n        createdAt\n      }\n    }\n  }\n": typeof types.ResearchProjectListQueryDocument,
    "\n  query ResearchClaudeTokenStatusQuery($userId: String!) {\n    user(selector: { _id: $userId }) {\n      result {\n        _id\n        hasClaudeCodeOAuthToken\n      }\n    }\n  }\n": typeof types.ResearchClaudeTokenStatusQueryDocument,
    "\n  mutation CreateResearchProject($title: String!, $description: String) {\n    createResearchProject(data: { title: $title, description: $description }) {\n      data {\n        _id\n        title\n        description\n        createdAt\n      }\n    }\n  }\n": typeof types.CreateResearchProjectDocument,
    "\n  mutation ResearchSetClaudeCodeOAuthToken($token: String!) {\n    setClaudeCodeOAuthToken(token: $token) {\n      success\n    }\n  }\n": typeof types.ResearchSetClaudeCodeOAuthTokenDocument,
    "\n  mutation AnswerResearchConversationQuestion($conversationId: String!, $toolUseId: String!, $answersJson: String!) {\n    answerResearchConversationQuestion(conversationId: $conversationId, toolUseId: $toolUseId, answersJson: $answersJson) {\n      ok\n      expired\n    }\n  }\n": typeof types.AnswerResearchConversationQuestionDocument,
    "\n  query ResearchWorkspaceFirstDocument($projectId: String!) {\n    researchDocuments(selector: { byProject: { projectId: $projectId } }, limit: 1) {\n      results { _id }\n    }\n  }\n": typeof types.ResearchWorkspaceFirstDocumentDocument,
    "\n  mutation EnsureResearchScratchDocument($projectId: String!) {\n    ensureResearchScratchDocument(projectId: $projectId) {\n      documentId\n    }\n  }\n": typeof types.EnsureResearchScratchDocumentDocument,
    "\n  query ResearchSandboxDirectory($conversationId: String!, $path: String) {\n    researchSandboxDirectory(conversationId: $conversationId, path: $path) {\n      path\n      running\n      entries {\n        name\n        kind\n        size\n      }\n    }\n  }\n": typeof types.ResearchSandboxDirectoryDocument,
    "\n  query ResearchSandboxFile($conversationId: String!, $path: String!) {\n    researchSandboxFile(conversationId: $conversationId, path: $path) {\n      path\n      running\n      content\n      truncated\n      binary\n      size\n    }\n  }\n": typeof types.ResearchSandboxFileDocument,
    "\n  query ResearchSandboxStats($conversationId: String!) {\n    researchSandboxStats(conversationId: $conversationId) {\n      running\n      cpuPct\n      memUsed\n      memTotal\n      diskUsed\n      diskTotal\n      hibernatingSince\n    }\n  }\n": typeof types.ResearchSandboxStatsDocument,
    "\n  mutation RestartResearchSandbox($conversationId: String!) {\n    restartResearchSandbox(conversationId: $conversationId) {\n      running\n    }\n  }\n": typeof types.RestartResearchSandboxDocument,
    "\n  query ResearchConversationTranscript($conversationId: String!, $before: Int, $limit: Int) {\n    researchConversationTranscript(conversationId: $conversationId, before: $before, limit: $limit) {\n      _id\n      conversationId\n      seq\n      claudeMessageUuid\n      kind\n      payload\n      createdAt\n    }\n  }\n": typeof types.ResearchConversationTranscriptDocument,
    "\n  mutation MarkResearchConversationRead($conversationId: String!) {\n    markResearchConversationRead(conversationId: $conversationId) {\n      ok\n    }\n  }\n": typeof types.MarkResearchConversationReadDocument,
    "\n  query ResearchConversationBlockInfo($conversationId: String!) {\n    researchConversation(selector: { _id: $conversationId }) {\n      result {\n        _id\n        title\n        presentationHtml\n        userTurnCount\n      }\n    }\n  }\n": typeof types.ResearchConversationBlockInfoDocument,
    "\n  mutation ContinueResearchConversationFromBlock($conversationId: String!, $promptHtml: String!, $activeDocumentId: String!) {\n    continueResearchConversation(conversationId: $conversationId, promptHtml: $promptHtml, activeDocumentId: $activeDocumentId) {\n      conversationId\n    }\n  }\n": typeof types.ContinueResearchConversationFromBlockDocument,
    "\n  mutation CancelResearchConversationFromBlock($conversationId: String!) {\n    cancelResearchConversation(conversationId: $conversationId) {\n      conversationId\n    }\n  }\n": typeof types.CancelResearchConversationFromBlockDocument,
    "\n  query MentionTypeaheadProjectResourcesQuery($projectId: String!) {\n    researchDocuments(selector: { byProject: { projectId: $projectId } }, limit: 200) {\n      results { _id title createdAt }\n    }\n    researchConversations(selector: { byProject: { projectId: $projectId } }, limit: 200) {\n      results { _id title lastActivityAt }\n    }\n  }\n": typeof types.MentionTypeaheadProjectResourcesQueryDocument,
    "\n  query ProjectSidebarQuery($projectId: String!) {\n    researchProject(selector: { _id: $projectId }) {\n      result {\n        _id\n        title\n      }\n    }\n    researchDocuments(selector: { byProject: { projectId: $projectId } }, limit: 200) {\n      results {\n        _id\n        title\n        icon\n        sortOrder\n        createdAt\n      }\n    }\n    archivedDocuments: researchDocuments(selector: { byProjectArchived: { projectId: $projectId } }, limit: 200) {\n      results {\n        _id\n        title\n        icon\n        createdAt\n      }\n    }\n    researchConversations(selector: { byProject: { projectId: $projectId } }, limit: 200) {\n      results {\n        _id\n        title\n        icon\n        lastActivityAt\n        entrypointKind\n        entrypointDocumentId\n      }\n    }\n    archivedConversations: researchConversations(selector: { byProjectArchived: { projectId: $projectId } }, limit: 200) {\n      results {\n        _id\n        title\n        icon\n        lastActivityAt\n        entrypointKind\n        entrypointDocumentId\n      }\n    }\n  }\n": typeof types.ProjectSidebarQueryDocument,
    "\n  query ResearchEnvironmentsByProjectQuery($projectId: String!) {\n    researchEnvironments(selector: { byProject: { projectId: $projectId } }, limit: 200) {\n      results {\n        _id\n        label\n        sourceEventId\n        createdAt\n      }\n    }\n    archivedEnvironments: researchEnvironments(selector: { byProjectArchived: { projectId: $projectId } }, limit: 200) {\n      results {\n        _id\n        label\n        sourceEventId\n        createdAt\n      }\n    }\n  }\n": typeof types.ResearchEnvironmentsByProjectQueryDocument,
    "\n  query multiReviewWinnerArtBestOfLessWrongAdminQuery($selector: ReviewWinnerArtSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewWinnerArts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ReviewWinnerArtImages\n      }\n      totalCount\n    }\n  }\n": typeof types.multiReviewWinnerArtBestOfLessWrongAdminQueryDocument,
    "\n    query BestOfLessWrongAdmin {\n      GetAllReviewWinners {\n        ...PostsTopItemInfo\n      }\n    }\n  ": typeof types.BestOfLessWrongAdminDocument,
    "\n  query FrontpageBestOfLWWidget($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsListWithVotes\n      }\n    }\n  }\n": typeof types.FrontpageBestOfLWWidgetDocument,
    "\n    mutation GenerateCoverImagesForPost($postId: String!, $prompt: String) {\n      generateCoverImagesForPost(postId: $postId, prompt: $prompt) { \n        _id\n      }\n    }\n  ": typeof types.GenerateCoverImagesForPostDocument,
    "\n  query multiCommentLatestReviewQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentLatestReviewQueryDocument,
    "\n  query PostNominatedNotification($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.PostNominatedNotificationDocument,
    "\n      query getPostsUserCommentedOn($limit: Int, $filter: PostReviewFilter, $sort: PostReviewSort) {\n        PostsUserCommentedOn(limit: $limit, filter: $filter, sort: $sort) {\n          posts {\n            ...PostsListWithVotes\n          }\n        }\n      }\n    ": typeof types.getPostsUserCommentedOnDocument,
    "\n  query ReviewPredictionPosts($year: Int!, $limit: Int) {\n    reviewPredictionPosts(year: $year, limit: $limit) {\n      ...PostsListWithVotes\n      annualReviewMarketProbability\n      annualReviewMarketUrl\n    }\n  }\n": typeof types.ReviewPredictionPostsDocument,
    "\n  query multiPostQuickReviewPageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsReviewVotingList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostQuickReviewPageQueryDocument,
    "\n  query multiPostQuickReviewPage2022Query($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsReviewVotingList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostQuickReviewPage2022QueryDocument,
    "\n  query multiReviewVoteReviewAdminDashboardQuery($selector: ReviewVoteSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewVotes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...reviewAdminDashboard\n      }\n      totalCount\n    }\n  }\n": typeof types.multiReviewVoteReviewAdminDashboardQueryDocument,
    "\n  query multiCommentReviewPostCommentsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentWithRepliesFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentReviewPostCommentsQueryDocument,
    "\n  query multiCommentReviewProgressNominationsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentReviewProgressNominationsQueryDocument,
    "\n  query multiCommentReviewProgressReviewsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentReviewProgressReviewsQueryDocument,
    "\n  query multiReviewVoteReviewProgressVotingQuery($selector: ReviewVoteSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewVotes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...reviewVoteFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiReviewVoteReviewProgressVotingQueryDocument,
    "\n  query multiReviewVoteReviewVotingCanvasQuery($selector: ReviewVoteSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewVotes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...reviewVoteFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiReviewVoteReviewVotingCanvasQueryDocument,
    "\n    query GivingSeasonHeartsQuery($electionName: String!) {\n      GivingSeasonHearts(electionName: $electionName) {\n        userId\n        displayName\n        x\n        y\n        theta\n      }\n    }\n  ": typeof types.GivingSeasonHeartsQueryDocument,
    "\n      mutation AddGivingSeasonHeart(\n        $electionName: String!,\n        $x: Float!,\n        $y: Float!,\n        $theta: Float!\n      ) {\n        AddGivingSeasonHeart(\n          electionName: $electionName,\n          x: $x,\n          y: $y,\n          theta: $theta\n        ) {\n          userId\n          displayName\n          x\n          y\n          theta\n        }\n      }\n    ": typeof types.AddGivingSeasonHeartDocument,
    "\n      mutation RemoveGivingSeasonHeart($electionName: String!) {\n        RemoveGivingSeasonHeart(electionName: $electionName) {\n          userId\n          displayName\n          x\n          y\n          theta\n        }\n      }\n    ": typeof types.RemoveGivingSeasonHeartDocument,
    "\n  query ReviewVotingExpandedPost($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.ReviewVotingExpandedPostDocument,
    "\n  query multiPostReviewVotingPageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsReviewVotingList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostReviewVotingPageQueryDocument,
    "\n    mutation submitReviewVote($postId: String, $qualitativeScore: Int, $quadraticChange: Int, $newQuadraticScore: Int, $comment: String, $year: String, $dummy: Boolean) {\n      submitReviewVote(postId: $postId, qualitativeScore: $qualitativeScore, quadraticChange: $quadraticChange, comment: $comment, newQuadraticScore: $newQuadraticScore, year: $year, dummy: $dummy) {\n        ...PostsReviewVotingList\n      }\n    }\n  ": typeof types.submitReviewVoteDocument,
    "\n  mutation updateUserReviews2019($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n": typeof types.updateUserReviews2019Document,
    "\n  query multiCommentReviewsListQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentReviewsListQueryDocument,
    "\n  query RotatingReviewWinnerSpotlightDisplay($documentId: String) {\n    spotlight(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...SpotlightDisplay\n      }\n    }\n  }\n": typeof types.RotatingReviewWinnerSpotlightDisplayDocument,
    "\n  query RotatingReviewWinnerSpotlight {\n    GetAllReviewWinners {\n      reviewWinner {\n        _id\n        category\n      }\n      spotlight {\n        _id\n      }\n    }\n  }\n": typeof types.RotatingReviewWinnerSpotlightDocument,
    "\n  query multiCommentSingleLineReviewsListQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentSingleLineReviewsListQueryDocument,
    "\n  query multiUserUserReviewsQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersProfile\n      }\n      totalCount\n    }\n  }\n": typeof types.multiUserUserReviewsQueryDocument,
    "\n  mutation createSplashArtCoordinateCoordinateEditor($data: CreateSplashArtCoordinateDataInput!) {\n    createSplashArtCoordinate(data: $data) {\n      data {\n        ...SplashArtCoordinatesEdit\n      }\n    }\n  }\n": typeof types.createSplashArtCoordinateCoordinateEditorDocument,
    "\n  mutation updateRevisionCompareRevisions($selector: SelectorInput!, $data: UpdateRevisionDataInput!) {\n    updateRevision(selector: $selector, data: $data) {\n      data {\n        ...RevisionEdit\n      }\n    }\n  }\n": typeof types.updateRevisionCompareRevisionsDocument,
    "\n    query RevisionsDiff($collectionName: String!, $fieldName: String!, $id: String!, $beforeRev: String, $afterRev: String!, $trim: Boolean) {\n      RevisionsDiff(collectionName: $collectionName, fieldName: $fieldName, id: $id, beforeRev: $beforeRev, afterRev: $afterRev, trim: $trim)\n    }\n  ": typeof types.RevisionsDiffDocument,
    "\n  query multiRevisionPostsRevisionSelectQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionMetadataWithChangeMetrics\n      }\n      totalCount\n    }\n  }\n": typeof types.multiRevisionPostsRevisionSelectQueryDocument,
    "\n  query PostsRevisionSelect($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsDetails\n      }\n    }\n  }\n": typeof types.PostsRevisionSelectDocument,
    "\n  query multiRevisionTagPageRevisionSelectQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionHistoryEntry\n      }\n      totalCount\n    }\n  }\n": typeof types.multiRevisionTagPageRevisionSelectQueryDocument,
    "\n  query multiRSSFeedNewFeedButtonQuery($selector: RSSFeedSelector, $limit: Int, $enableTotal: Boolean) {\n    rSSFeeds(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RSSFeedMinimumInfo\n      }\n      totalCount\n    }\n  }\n": typeof types.multiRSSFeedNewFeedButtonQueryDocument,
    "\n  mutation createRSSFeedNewFeedButton($data: CreateRSSFeedDataInput!) {\n    createRSSFeed(data: $data) {\n      data {\n        ...newRSSFeedFragment\n      }\n    }\n  }\n": typeof types.createRSSFeedNewFeedButtonDocument,
    "\n  query HomepageCommunityMap($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.HomepageCommunityMapDocument,
    "\n    mutation launchPetrovMissile($launchCode: String) {\n      PetrovDayLaunchMissile(launchCode: $launchCode) {\n        launchCode\n      }\n    }\n  ": typeof types.launchPetrovMissileDocument,
    "\n    query petrovDayLaunchResolvers {\n      PetrovDayCheckIfIncoming {\n        launched\n        createdAt\n      }\n    }\n  ": typeof types.petrovDayLaunchResolversDocument,
    "\n  query reviewLibraryWrittenReviewCountQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        _id\n      }\n      totalCount\n    }\n  }\n": typeof types.reviewLibraryWrittenReviewCountQueryDocument,
    "\n  query reviewLibraryReviewVoteCountQuery($selector: ReviewVoteSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewVotes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        _id\n      }\n      totalCount\n    }\n  }\n": typeof types.reviewLibraryReviewVoteCountQueryDocument,
    "\n  query meetupMonthQuery {\n    HomepageCommunityEvents(limit: 500) {\n      events {\n        _id\n        lat\n        lng\n        types\n      }\n    }\n  }\n": typeof types.meetupMonthQueryDocument,
    "\n  query multiPetrovDayActionOptIntoPetrovButtonQuery($selector: PetrovDayActionSelector, $limit: Int, $enableTotal: Boolean) {\n    petrovDayActions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PetrovDayActionInfo\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPetrovDayActionOptIntoPetrovButtonQueryDocument,
    "\n  mutation createPetrovDayActionOptIntoPetrovButton($data: CreatePetrovDayActionDataInput!) {\n    createPetrovDayAction(data: $data) {\n      data {\n        ...PetrovDayActionInfo\n      }\n    }\n  }\n": typeof types.createPetrovDayActionOptIntoPetrovButtonDocument,
    "\n  query multiPetrovDayActionPetrovAdminConsoleQuery($selector: PetrovDayActionSelector, $limit: Int, $enableTotal: Boolean) {\n    petrovDayActions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PetrovDayActionInfo\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPetrovDayActionPetrovAdminConsoleQueryDocument,
    "\n  query multiPetrovDayActionPetrovGameWrapperQuery($selector: PetrovDayActionSelector, $limit: Int, $enableTotal: Boolean) {\n    petrovDayActions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PetrovDayActionInfo\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPetrovDayActionPetrovGameWrapperQueryDocument,
    "\n    query petrov2024checkIfNuked {\n      petrov2024checkIfNuked\n    }\n  ": typeof types.petrov2024checkIfNukedDocument,
    "\n  query multiPetrovDayActionPetrovLaunchConsoleQuery($selector: PetrovDayActionSelector, $limit: Int, $enableTotal: Boolean) {\n    petrovDayActions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PetrovDayActionInfo\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPetrovDayActionPetrovLaunchConsoleQueryDocument,
    "\n  mutation createPetrovDayActionPetrovLaunchConsole($data: CreatePetrovDayActionDataInput!) {\n    createPetrovDayAction(data: $data) {\n      data {\n        ...PetrovDayActionInfo\n      }\n    }\n  }\n": typeof types.createPetrovDayActionPetrovLaunchConsoleDocument,
    "\n  query multiPetrovDayActionPetrovWarningConsoleQuery($selector: PetrovDayActionSelector, $limit: Int, $enableTotal: Boolean) {\n    petrovDayActions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PetrovDayActionInfo\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPetrovDayActionPetrovWarningConsoleQueryDocument,
    "\n  mutation createPetrovDayActionPetrovWarningConsole($data: CreatePetrovDayActionDataInput!) {\n    createPetrovDayAction(data: $data) {\n      data {\n        ...PetrovDayActionInfo\n      }\n    }\n  }\n": typeof types.createPetrovDayActionPetrovWarningConsoleDocument,
    "\n    query petrovDay2024Resolvers {\n      PetrovDay2024CheckNumberOfIncoming {\n        count\n      }\n    }\n  ": typeof types.petrovDay2024ResolversDocument,
    "\n  query HomepageCommunityEventPostsQuery($eventType: String!) {\n    HomepageCommunityEventPosts(eventType: $eventType) {\n      posts {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.HomepageCommunityEventPostsQueryDocument,
    "\n  query SequenceAddPostRecentPosts($draftsSelector: PostSelector, $publishedSelector: PostSelector) {\n    drafts: posts(selector: $draftsSelector, limit: 5, enableTotal: false) {\n      results {\n        ...PostsList\n      }\n    }\n    published: posts(selector: $publishedSelector, limit: 10, enableTotal: false) {\n      results {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.SequenceAddPostRecentPostsDocument,
    "\n  query SequenceEditChapters($selector: ChapterSelector, $limit: Int) {\n    chapters(selector: $selector, limit: $limit, enableTotal: false) {\n      results {\n        ...ChaptersEdit\n      }\n    }\n  }\n": typeof types.SequenceEditChaptersDocument,
    "\n  query SequenceEditPostRow($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.SequenceEditPostRowDocument,
    "\n  mutation updateSequenceSequenceEditor($selector: SelectorInput!, $data: UpdateSequenceDataInput!) {\n    updateSequence(selector: $selector, data: $data) {\n      data {\n        ...SequencesEdit\n      }\n    }\n  }\n": typeof types.updateSequenceSequenceEditorDocument,
    "\n  mutation updateChapterSequenceEditor($selector: SelectorInput!, $data: UpdateChapterDataInput!) {\n    updateChapter(selector: $selector, data: $data) {\n      data {\n        ...ChaptersEdit\n      }\n    }\n  }\n": typeof types.updateChapterSequenceEditorDocument,
    "\n  mutation createChapterSequenceEditor($data: CreateChapterDataInput!) {\n    createChapter(data: $data) {\n      data {\n        ...ChaptersEdit\n      }\n    }\n  }\n": typeof types.createChapterSequenceEditorDocument,
    "\n  mutation deleteChapterSequenceEditor($chapterId: String!) {\n    deleteChapter(chapterId: $chapterId)\n  }\n": typeof types.deleteChapterSequenceEditorDocument,
    "\n  mutation moveSequencePostSequenceEditor($postId: String!, $fromChapterId: String!, $toChapterId: String!, $toIndex: Int!) {\n    moveSequencePost(postId: $postId, fromChapterId: $fromChapterId, toChapterId: $toChapterId, toIndex: $toIndex)\n  }\n": typeof types.moveSequencePostSequenceEditorDocument,
    "\n  mutation updateBookBooksForm($selector: SelectorInput!, $data: UpdateBookDataInput!) {\n    updateBook(selector: $selector, data: $data) {\n      data {\n        ...BookPageFragment\n      }\n    }\n  }\n": typeof types.updateBookBooksFormDocument,
    "\n  mutation createBookBooksForm($data: CreateBookDataInput!) {\n    createBook(data: $data) {\n      data {\n        ...BookPageFragment\n      }\n    }\n  }\n": typeof types.createBookBooksFormDocument,
    "\n  query BooksItem($documentId: String) {\n    book(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...BookEdit\n      }\n    }\n  }\n": typeof types.BooksItemDocument,
    "\n  query GetBookWordCount($bookId: String!) {\n    getBookWordCount(bookId: $bookId)\n  }\n": typeof types.GetBookWordCountDocument,
    "\n  query multiChapterChaptersListQuery($selector: ChapterSelector, $limit: Int, $enableTotal: Boolean) {\n    chapters(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ChaptersFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiChapterChaptersListQueryDocument,
    "\n  mutation updateCollectionCollectionsEditForm($selector: SelectorInput!, $data: UpdateCollectionDataInput!) {\n    updateCollection(selector: $selector, data: $data) {\n      data {\n        ...CollectionsPageFragment\n      }\n    }\n  }\n": typeof types.updateCollectionCollectionsEditFormDocument,
    "\n  query CollectionsEdit($documentId: String) {\n    collection(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CollectionsEditFragment\n      }\n    }\n  }\n": typeof types.CollectionsEditDocument,
    "\n  query GetSequenceStats($sequenceId: String!) {\n    getSequenceStats(sequenceId: $sequenceId) {\n      totalWordCount\n      totalReadTime\n    }\n  }\n": typeof types.GetSequenceStatsDocument,
    "\n  query multiSequenceSequencesGridWrapperQuery($selector: SequenceSelector, $limit: Int, $enableTotal: Boolean) {\n    sequences(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SequencesPageFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiSequenceSequencesGridWrapperQueryDocument,
    "\n  mutation createSequenceSequencesNewForm($data: CreateSequenceDataInput!) {\n    createSequence(data: $data) {\n      data {\n        _id\n      }\n    }\n  }\n": typeof types.createSequenceSequencesNewFormDocument,
    "\n  query SequencesPage($documentId: String) {\n    sequence(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...SequencesPageFragment\n      }\n    }\n  }\n": typeof types.SequencesPageDocument,
    "\n  query SequencesEdit($documentId: String) {\n    sequence(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...SequencesEdit\n      }\n    }\n  }\n": typeof types.SequencesEditDocument,
    "\n  query multiChapterSequencesSummaryQuery($selector: ChapterSelector, $limit: Int, $enableTotal: Boolean) {\n    chapters(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ChaptersFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiChapterSequencesSummaryQueryDocument,
    "\n  fragment SequenceSummaryFragment on Sequence {\n    _id title postsCount canonicalCollectionSlug\n    user { ...UsersMinimumInfo }\n    contents { htmlHighlight wordCount }\n  }\n": typeof types.SequenceSummaryFragmentDoc,
    "\n    query GetAllReviewWinners {\n      GetAllReviewWinners {\n        ...PostsTopItemInfo\n      }\n    }\n  ": typeof types.GetAllReviewWinnersDocument,
    "\n    query GetReviewWinnerSpotlights($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n      posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n        results {\n          ...PostsBase\n          reviewWinner {\n            ...ReviewWinnerTopPostsPage\n          }\n          spotlight {\n            ...SpotlightDisplay\n          }\n        }\n      }\n    }\n  ": typeof types.GetReviewWinnerSpotlightsDocument,
    "\n  query CollectionsPage($documentId: String) {\n    collection(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CollectionsPageFragment\n      }\n    }\n  }\n": typeof types.CollectionsPageDocument,
    "\n  query PostsSequenceMetadataQuery($selector: PostSelector!) {\n    posts(selector: $selector) {\n      results {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.PostsSequenceMetadataQueryDocument,
    "\n    mutation updateContinueReading($sequenceId: String!, $postId: String!) {\n      updateContinueReading(sequenceId: $sequenceId, postId: $postId)\n    }\n  ": typeof types.updateContinueReadingDocument,
    "\n  query ProfileShortform($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsListWithVotes\n      }\n    }\n  }\n": typeof types.ProfileShortformDocument,
    "\n  query multiCommentShortformThreadListQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentWithRepliesFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentShortformThreadListQueryDocument,
    "\n  query multiCommentShortformTimeBlockQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ShortformComments\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentShortformTimeBlockQueryDocument,
    "\n  mutation updateSpotlightSpotlightForm($selector: SelectorInput!, $data: UpdateSpotlightDataInput!) {\n    updateSpotlight(selector: $selector, data: $data) {\n      data {\n        ...SpotlightEditQueryFragment\n      }\n    }\n  }\n": typeof types.updateSpotlightSpotlightFormDocument,
    "\n  mutation createSpotlightSpotlightForm($data: CreateSpotlightDataInput!) {\n    createSpotlight(data: $data) {\n      data {\n        ...SpotlightEditQueryFragment\n      }\n    }\n  }\n": typeof types.createSpotlightSpotlightFormDocument,
    "\n  query multiSpotlightSpotlightHistoryQuery($selector: SpotlightSelector, $limit: Int, $enableTotal: Boolean) {\n    spotlights(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SpotlightDisplay\n      }\n      totalCount\n    }\n  }\n": typeof types.multiSpotlightSpotlightHistoryQueryDocument,
    "\n  mutation updateSpotlightSpotlightItem($selector: SelectorInput!, $data: UpdateSpotlightDataInput!) {\n    updateSpotlight(selector: $selector, data: $data) {\n      data {\n        ...SpotlightDisplay\n      }\n    }\n  }\n": typeof types.updateSpotlightSpotlightItemDocument,
    "\n  query SpotlightItem($documentId: String) {\n    spotlight(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...SpotlightEditQueryFragment\n      }\n    }\n  }\n": typeof types.SpotlightItemDocument,
    "\n  query SpotlightStartOrContinueReadingQuery($spotlightId: String) {\n    spotlight(input: {selector: {documentId: $spotlightId}}) {\n      result {\n        _id\n        sequenceChapters {\n          _id\n          posts {\n            ...PostsList\n          }\n        }\n      }\n    }\n  }\n": typeof types.SpotlightStartOrContinueReadingQueryDocument,
    "\n  query multiSpotlightSpotlightsPageQuery($selector: SpotlightSelector, $limit: Int, $enableTotal: Boolean) {\n    spotlights(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SpotlightDisplay\n      }\n      totalCount\n    }\n  }\n": typeof types.multiSpotlightSpotlightsPageQueryDocument,
    "\n    mutation publishAndDeDuplicateSpotlight($spotlightId: String) {\n      publishAndDeDuplicateSpotlight(spotlightId: $spotlightId) {\n        ...SpotlightDisplay\n      }\n    }\n  ": typeof types.publishAndDeDuplicateSpotlightDocument,
    "\n  query multiSubscriptionFollowUserSearchQuery($selector: SubscriptionSelector, $limit: Int, $enableTotal: Boolean) {\n    subscriptions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SubscriptionState\n      }\n      totalCount\n    }\n  }\n": typeof types.multiSubscriptionFollowUserSearchQueryDocument,
    "\n  query UserFollowingCount($selector: SubscriptionSelector, $limit: Int, $enableTotal: Boolean) {\n    subscriptions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      totalCount\n    }\n  }\n": typeof types.UserFollowingCountDocument,
    "\n    query SuggestedFeedSubscriptionUsers($limit: Int) {\n      SuggestedFeedSubscriptionUsers(limit: $limit) {\n        results {\n          ...UsersMinimumInfo\n        }\n      }\n    }\n  ": typeof types.SuggestedFeedSubscriptionUsersDocument,
    "\n  mutation reviewCommentForAlignment($commentId: String!, $approved: Boolean!) {\n    reviewCommentForAlignment(commentId: $commentId, approved: $approved) {\n      ...SuggestAlignmentComment\n    }\n  }\n": typeof types.reviewCommentForAlignmentDocument,
    "\n  query multiCommentAFSuggestCommentsListQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SuggestAlignmentComment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentAFSuggestCommentsListQueryDocument,
    "\n  mutation reviewPostForAlignment($postId: String!, $approved: Boolean!) {\n    reviewPostForAlignment(postId: $postId, approved: $approved) {\n      ...SuggestAlignmentPost\n    }\n  }\n": typeof types.reviewPostForAlignmentDocument,
    "\n  query multiPostAFSuggestPostsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SuggestAlignmentPost\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostAFSuggestPostsListQueryDocument,
    "\n  mutation updateUserAFSuggestUsersItem($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...SunshineUsersList\n      }\n    }\n  }\n": typeof types.updateUserAFSuggestUsersItemDocument,
    "\n  query multiUserAFSuggestUsersListQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SuggestAlignmentUser\n      }\n      totalCount\n    }\n  }\n": typeof types.multiUserAFSuggestUsersListQueryDocument,
    "\n    query AllReactedComments($limit: Int) {\n      CommentsWithReacts(limit: $limit) {\n        results {\n          ...CommentsListWithParentMetadata\n        }\n      }\n    }\n  ": typeof types.AllReactedCommentsDocument,
    "\n  query multiLWEventEmailHistoryQuery($selector: LWEventSelector, $limit: Int, $enableTotal: Boolean) {\n    lWEvents(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...emailHistoryFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiLWEventEmailHistoryQueryDocument,
    "\n  query multiModerationTemplateGroupedTemplateListQuery($selector: ModerationTemplateSelector, $limit: Int, $enableTotal: Boolean) {\n    moderationTemplates(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ModerationTemplateFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiModerationTemplateGroupedTemplateListQueryDocument,
    "\n  mutation updateModerationTemplateGroupedTemplateList($selector: SelectorInput!, $data: UpdateModerationTemplateDataInput!) {\n    updateModerationTemplate(selector: $selector, data: $data) {\n      data {\n        ...ModerationTemplateFragment\n      }\n    }\n  }\n": typeof types.updateModerationTemplateGroupedTemplateListDocument,
    "\n  mutation RunLlmCheckForDocument($documentId: String!, $collectionName: ContentCollectionName!) {\n    runLlmCheckForDocument(documentId: $documentId, collectionName: $collectionName) {\n      ...AutomatedContentEvaluationsFragment\n    }\n  }\n": typeof types.RunLlmCheckForDocumentDocument,
    "\n  query multiClientIdModerationAltAccountsQuery($selector: ClientIdSelector, $limit: Int, $enableTotal: Boolean) {\n    clientIds(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ModeratorClientIDInfo\n      }\n      totalCount\n    }\n  }\n": typeof types.multiClientIdModerationAltAccountsQueryDocument,
    "\n  query multiUserModerationAltAccountsQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UserAltAccountsFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiUserModerationAltAccountsQueryDocument,
    "\n  query ModerationAltAccounts($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UserAltAccountsFragment\n      }\n    }\n  }\n": typeof types.ModerationAltAccountsDocument,
    "\n    query ModeratorIPAddressInfo($ipAddress: String!) {\n      moderatorViewIPAddress(ipAddress: $ipAddress) {\n        ip\n        userIds\n      }\n    }\n  ": typeof types.ModeratorIPAddressInfoDocument,
    "\n  mutation updateUserModeratorActions($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...SunshineUsersList\n      }\n    }\n  }\n": typeof types.updateUserModeratorActionsDocument,
    "\n  mutation createModeratorAction($data: CreateModeratorActionDataInput!) {\n    createModeratorAction(data: $data) {\n      data {\n        ...ModeratorActionDisplay\n      }\n    }\n  }\n": typeof types.createModeratorActionDocument,
    "\n  query multiConversationModeratorMessageCountQuery($selector: ConversationSelector, $limit: Int, $enableTotal: Boolean) {\n    conversations(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ConversationsMinimumInfo\n      }\n      totalCount\n    }\n  }\n": typeof types.multiConversationModeratorMessageCountQueryDocument,
    "\n  query multiUserAltAccountInfoQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshineUsersList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiUserAltAccountInfoQueryDocument,
    "\n  mutation updateModeratorActionModeratorActionItem($selector: SelectorInput!, $data: UpdateModeratorActionDataInput!) {\n    updateModeratorAction(selector: $selector, data: $data) {\n      data {\n        ...ModeratorActionDisplay\n      }\n    }\n  }\n": typeof types.updateModeratorActionModeratorActionItemDocument,
    "\n  query NewCommentModerationWarning($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentsList\n      }\n    }\n  }\n": typeof types.NewCommentModerationWarningDocument,
    "\n  mutation createModeratorActionNewModeratorActionDialog($data: CreateModeratorActionDataInput!) {\n    createModeratorAction(data: $data) {\n      data {\n        ...ModeratorActionDisplay\n      }\n    }\n  }\n": typeof types.createModeratorActionNewModeratorActionDialogDocument,
    "\n  query NewPostModerationWarning($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentsList\n      }\n    }\n  }\n": typeof types.NewPostModerationWarningDocument,
    "\n  mutation createReportReportForm($data: CreateReportDataInput!) {\n    createReport(data: $data) {\n      data {\n        ...UnclaimedReportsList\n      }\n    }\n  }\n": typeof types.createReportReportFormDocument,
    "\n  mutation updatePostSunshineCuratedSuggestionsItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...SunshineCurationPostsList\n      }\n    }\n  }\n": typeof types.updatePostSunshineCuratedSuggestionsItemDocument,
    "\n  mutation setPostSuggestedForCurationSunshineCuratedSuggestionsItem($postId: String!, $suggested: Boolean!) {\n    setPostSuggestedForCuration(postId: $postId, suggested: $suggested) {\n      ...SunshineCurationPostsList\n    }\n  }\n": typeof types.setPostSuggestedForCurationSunshineCuratedSuggestionsItemDocument,
    "\n  query multiPostsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostsListQueryDocument,
    "\n  query multiSunshineCurationPostsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshineCurationPostsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiSunshineCurationPostsListQueryDocument,
    "\n  query multiGoogleServiceAccountSessionSunshineGoogleServiceAccountQuery($selector: GoogleServiceAccountSessionSelector, $limit: Int, $enableTotal: Boolean) {\n    googleServiceAccountSessions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...GoogleServiceAccountSessionAdminInfo\n      }\n      totalCount\n    }\n  }\n": typeof types.multiGoogleServiceAccountSessionSunshineGoogleServiceAccountQueryDocument,
    "\n  mutation updateCommentSunshineNewCommentsItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsListWithParentMetadata\n      }\n    }\n  }\n": typeof types.updateCommentSunshineNewCommentsItemDocument,
    "\n  query multiCommentSunshineNewCommentsListQuery($selector: CommentSelector, $limit: Int) {\n    comments(selector: $selector, limit: $limit) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n    }\n  }\n": typeof types.multiCommentSunshineNewCommentsListQueryDocument,
    "\n  mutation updatePostSunshineNewPostsItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.updatePostSunshineNewPostsItemDocument,
    "\n  mutation createModeratorActionSunshineNewPostsItem($data: CreateModeratorActionDataInput!) {\n    createModeratorAction(data: $data) {\n      data {\n        _id\n      }\n    }\n  }\n": typeof types.createModeratorActionSunshineNewPostsItemDocument,
    "\n  query multiPostSunshineNewPostsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshinePostsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostSunshineNewPostsListQueryDocument,
    "\n  query multiTagRelSunshineNewTagsItemQuery($selector: TagRelSelector, $limit: Int, $enableTotal: Boolean) {\n    tagRels(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagRelFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiTagRelSunshineNewTagsItemQueryDocument,
    "\n  mutation updateTagSunshineNewTagsItem($selector: SelectorInput!, $data: UpdateTagDataInput!) {\n    updateTag(selector: $selector, data: $data) {\n      data {\n        ...SunshineTagFragment\n      }\n    }\n  }\n": typeof types.updateTagSunshineNewTagsItemDocument,
    "\n  query multiTagSunshineNewTagsListQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshineTagFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiTagSunshineNewTagsListQueryDocument,
    "\n  query multiCommentSunshineNewUsersInfoQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentSunshineNewUsersInfoQueryDocument,
    "\n  query multiUserSunshineNewUsersListQuery($limit: Int!) {\n    users(selector: { allUsers: {} }, limit: $limit, enableTotal: true) {\n      results {\n        ...SunshineUsersList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiUserSunshineNewUsersListQueryDocument,
    "\n  query SunshineQueueUsersQuery($limit: Int!) {\n    users: supermodQueueUsers(limit: $limit) {\n      results {\n        ...SunshineUsersList\n      }\n      totalCount\n    }\n  }\n": typeof types.SunshineQueueUsersQueryDocument,
    "\n  query SunshineNewUsersProfileInfo($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...SunshineUsersList\n      }\n    }\n  }\n": typeof types.SunshineNewUsersProfileInfoDocument,
    "\n  query multiReportSunshineReportedContentListQuery($selector: ReportSelector, $limit: Int, $enableTotal: Boolean) {\n    reports(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UnclaimedReportsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiReportSunshineReportedContentListQueryDocument,
    "\n  mutation updatePostSunshineReportedItem1($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.updatePostSunshineReportedItem1Document,
    "\n  mutation updateCommentSunshineReportedItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsListWithParentMetadata\n      }\n    }\n  }\n": typeof types.updateCommentSunshineReportedItemDocument,
    "\n  mutation updateReportSunshineReportedContentList($selector: SelectorInput!, $data: UpdateReportDataInput!) {\n    updateReport(selector: $selector, data: $data) {\n      data {\n        ...UnclaimedReportsList\n      }\n    }\n  }\n": typeof types.updateReportSunshineReportedContentListDocument,
    "\n  query multiModerationTemplateSunshineSendMessageWithDefaultsQuery($selector: ModerationTemplateSelector, $limit: Int, $enableTotal: Boolean) {\n    moderationTemplates(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ModerationTemplateFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiModerationTemplateSunshineSendMessageWithDefaultsQueryDocument,
    "\n  query multiConversationSunshineUserMessagesQuery($selector: ConversationSelector, $limit: Int, $enableTotal: Boolean) {\n    conversations(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ConversationsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiConversationSunshineUserMessagesQueryDocument,
    "\n  query multiUserRateLimitUserRateLimitItemQuery($selector: UserRateLimitSelector, $limit: Int, $enableTotal: Boolean) {\n    userRateLimits(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UserRateLimitDisplay\n      }\n      totalCount\n    }\n  }\n": typeof types.multiUserRateLimitUserRateLimitItemQueryDocument,
    "\n  mutation updateUserRateLimitUserRateLimitItem1($selector: SelectorInput!, $data: UpdateUserRateLimitDataInput!) {\n    updateUserRateLimit(selector: $selector, data: $data) {\n      data {\n        ...UserRateLimitMutationFragment\n      }\n    }\n  }\n": typeof types.updateUserRateLimitUserRateLimitItem1Document,
    "\n  mutation updateUserRateLimitUserRateLimitItem($selector: SelectorInput!, $data: UpdateUserRateLimitDataInput!) {\n    updateUserRateLimit(selector: $selector, data: $data) {\n      data {\n        ...UserRateLimitDisplay\n      }\n    }\n  }\n": typeof types.updateUserRateLimitUserRateLimitItemDocument,
    "\n  mutation createUserRateLimitUserRateLimitItem1($data: CreateUserRateLimitDataInput!) {\n    createUserRateLimit(data: $data) {\n      data {\n        ...UserRateLimitMutationFragment\n      }\n    }\n  }\n": typeof types.createUserRateLimitUserRateLimitItem1Document,
    "\n  mutation createUserRateLimitUserRateLimitItem($data: CreateUserRateLimitDataInput!) {\n    createUserRateLimit(data: $data) {\n      data {\n        ...UserRateLimitDisplay\n      }\n    }\n  }\n": typeof types.createUserRateLimitUserRateLimitItemDocument,
    "\n    query CurationPostViewQuery($postId: String!) {\n      curationNotices(selector: { curationNoticesPostView: { postId: $postId } }) {\n        results {\n          ...CurationNoticesFragment\n        }\n      }\n    }\n  ": typeof types.CurationPostViewQueryDocument,
    "\n  query ModerationInboxQueueQuery($userLimit: Int!, $reviewQueueLimit: Int!, $postLimit: Int!) {\n    # Must stay first, so the time is taken before the queue below is read\n    supermodQueueSnapshotTime\n    users: supermodQueueUsers(limit: $userLimit) {\n      results {\n        ...SunshineUsersList\n      }\n    }\n    reviewQueueUsers: supermodQueueUsers(limit: $reviewQueueLimit) {\n      results {\n        _id\n        reviewGroup\n      }\n    }\n    posts(selector: { sunshineNewPosts: {} }, limit: $postLimit, enableTotal: true) {\n      results {\n        ...SunshinePostsList\n      }\n      totalCount\n    }\n    classifiedPosts: posts(selector: { sunshineAutoClassifiedPosts: {} }, limit: $postLimit, enableTotal: true) {\n      results {\n        ...SunshinePostsList\n      }\n      totalCount\n    }\n  }\n": typeof types.ModerationInboxQueueQueryDocument,
    "\n  query ModerationInboxCurationQuery {\n    CurationCandidatePosts(limit: 200) {\n      results {\n        ...SunshineCurationPostsListItem\n      }\n    }\n    LastCuratedDate {\n      lastCuratedDate\n    }\n  }\n": typeof types.ModerationInboxCurationQueryDocument,
    "\n  query ModerationInboxTeamInboxQuery {\n    teamInboxConversations: conversations(selector: { teamInboxAwaitingReply: {} }, limit: 200) {\n      results {\n        ...TeamInboxConversation\n      }\n    }\n    openAppeals: rejectionAppeals(selector: { openAppeals: {} }, limit: 200) {\n      results {\n        ...RejectionAppealsModerationInfo\n      }\n    }\n  }\n": typeof types.ModerationInboxTeamInboxQueryDocument,
    "\n  query ModerationInboxReportsAndTagsQuery {\n    reports(selector: { sunshineSidebarReports: {} }, limit: 200) {\n      results {\n        ...UnclaimedReportsList\n      }\n    }\n    unreviewedTags: tags(selector: { unreviewedTags: {} }, limit: 200) {\n      results {\n        ...SunshineTagFragment\n      }\n    }\n  }\n": typeof types.ModerationInboxReportsAndTagsQueryDocument,
    "\n  query teamInboxDoneModerationInboxQuery($limit: Int) {\n    conversations(selector: { teamInboxDone: {} }, limit: $limit, enableTotal: true) {\n      results {\n        ...DoneTeamInboxConversation\n      }\n      totalCount\n    }\n  }\n": typeof types.teamInboxDoneModerationInboxQueryDocument,
    "\n  query singleUserSupermodQuery($documentId: String) {\n    user(selector: { _id: $documentId }) {\n      result {\n        ...SunshineUsersList\n      }\n    }\n  }\n": typeof types.singleUserSupermodQueryDocument,
    "\n  query multiTagRelModerationTagViewQuery($selector: TagRelSelector, $limit: Int) {\n    tagRels(selector: $selector, limit: $limit) {\n      results {\n        ...TagRelFragment\n      }\n    }\n  }\n": typeof types.multiTagRelModerationTagViewQueryDocument,
    "\n    mutation addOrUpvoteTagModeratorCoreTagsChecklist($tagId: String, $postId: String) {\n      addOrUpvoteTag(tagId: $tagId, postId: $postId) {\n        ...TagRelMinimumFragment\n      }\n    }\n  ": typeof types.addOrUpvoteTagModeratorCoreTagsChecklistDocument,
    "\n    mutation performVoteTagRelModeratorCoreTagsChecklist($documentId: String, $voteType: String, $extendedVote: JSON) {\n      performVoteTagRel(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n        document {\n          ...WithVoteTagRel\n        }\n      }\n    }\n  ": typeof types.performVoteTagRelModeratorCoreTagsChecklistDocument,
    "\n  query multiModerationTemplateRestrictAndNotifyModalQuery($selector: ModerationTemplateSelector, $limit: Int, $enableTotal: Boolean) {\n    moderationTemplates(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ModerationTemplateFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiModerationTemplateRestrictAndNotifyModalQueryDocument,
    "\n  mutation rejectContentAndRemoveFromQueueRestrictAndNotify($userId: String!, $documentId: String!, $collectionName: ContentCollectionName!, $rejectedReason: String!, $messageContent: String) {\n    rejectContentAndRemoveUserFromQueue(userId: $userId, documentId: $documentId, collectionName: $collectionName, rejectedReason: $rejectedReason, messageContent: $messageContent)\n  }\n": typeof types.rejectContentAndRemoveFromQueueRestrictAndNotifyDocument,
    "\n  mutation updateModeratorActionSupermod($selector: SelectorInput!, $data: UpdateModeratorActionDataInput!) {\n    updateModeratorAction(selector: $selector, data: $data) {\n      data {\n        ...ModeratorActionDisplay\n      }\n    }\n  }\n": typeof types.updateModeratorActionSupermodDocument,
    "\n  query SupermodQueueChangesQuery($userIds: [String!]!, $postIds: [String!]!, $since: Date!) {\n    supermodQueueChanges(userIds: $userIds, postIds: $postIds, since: $since) {\n      documentId\n      moderatorName\n      lastChangedAt\n    }\n  }\n": typeof types.SupermodQueueChangesQueryDocument,
    "\n  mutation updateUserModerationKeyboard($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...SunshineUsersList\n      }\n    }\n  }\n": typeof types.updateUserModerationKeyboardDocument,
    "\n  mutation rejectContentAndRemoveFromQueueModerationKeyboard($userId: String!, $documentId: String!, $collectionName: ContentCollectionName!, $rejectedReason: String!) {\n    rejectContentAndRemoveUserFromQueue(userId: $userId, documentId: $documentId, collectionName: $collectionName, rejectedReason: $rejectedReason)\n  }\n": typeof types.rejectContentAndRemoveFromQueueModerationKeyboardDocument,
    "\n  mutation approveCurrentContentOnlyModerationKeyboard($userId: String!) {\n    approveUserCurrentContentOnly(userId: $userId)\n  }\n": typeof types.approveCurrentContentOnlyModerationKeyboardDocument,
    "\n  mutation updatePostPostReviewActions($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.updatePostPostReviewActionsDocument,
    "\n  mutation createModeratorActionPostReviewActions($data: CreateModeratorActionDataInput!) {\n    createModeratorAction(data: $data) {\n      data {\n        _id\n      }\n    }\n  }\n": typeof types.createModeratorActionPostReviewActionsDocument,
    "\n  mutation updateReportReportActions($selector: SelectorInput!, $data: UpdateReportDataInput!) {\n    updateReport(selector: $selector, data: $data) {\n      data {\n        _id\n        closedAt\n        claimedUserId\n        markedAsSpam\n      }\n    }\n  }\n": typeof types.updateReportReportActionsDocument,
    "\n  mutation updateCommentReportActions($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n": typeof types.updateCommentReportActionsDocument,
    "\n  mutation updatePostReportActions($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.updatePostReportActionsDocument,
    "\n  mutation RerunLlmCheckHook($documentId: String!, $collectionName: ContentCollectionName!) {\n    rerunLlmCheck(documentId: $documentId, collectionName: $collectionName) {\n      ...AutomatedContentEvaluationsFragment\n    }\n  }\n": typeof types.RerunLlmCheckHookDocument,
    "\n  mutation updateTagTagReviewActions($selector: SelectorInput!, $data: UpdateTagDataInput!) {\n    updateTag(selector: $selector, data: $data) {\n      data {\n        ...SunshineTagFragment\n      }\n    }\n  }\n": typeof types.updateTagTagReviewActionsDocument,
    "\n  mutation updateRejectionAppealTeamInboxThreadUpdates($selector: SelectorInput!, $data: UpdateRejectionAppealDataInput!) {\n    updateRejectionAppeal(selector: $selector, data: $data) {\n      data {\n        ...RejectionAppealsModerationInfo\n      }\n    }\n  }\n": typeof types.updateRejectionAppealTeamInboxThreadUpdatesDocument,
    "\n  mutation updateConversationTeamInboxThreadUpdates($selector: SelectorInput!, $data: UpdateConversationDataInput!) {\n    updateConversation(selector: $selector, data: $data) {\n      data {\n        ...TeamInboxConversation\n      }\n    }\n  }\n": typeof types.updateConversationTeamInboxThreadUpdatesDocument,
    "\n  mutation updateUserContentPermissions($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...SunshineUsersList\n      }\n    }\n  }\n": typeof types.updateUserContentPermissionsDocument,
    "\n  mutation createModeratorActionContentPermissions($data: CreateModeratorActionDataInput!) {\n    createModeratorAction(data: $data) {\n      data {\n        _id\n        type\n        userId\n        endedAt\n      }\n    }\n  }\n": typeof types.createModeratorActionContentPermissionsDocument,
    "\n  mutation updateModeratorActionContentPermissions($selector: SelectorInput!, $data: UpdateModeratorActionDataInput!) {\n    updateModeratorAction(selector: $selector, data: $data) {\n      data {\n        _id\n        type\n        userId\n        endedAt\n      }\n    }\n  }\n": typeof types.updateModeratorActionContentPermissionsDocument,
    "\n  mutation addModeratorNote($userId: String!, $note: String!) {\n    addModeratorNote(userId: $userId, note: $note) {\n      ...SunshineUsersList\n    }\n  }\n": typeof types.addModeratorNoteDocument,
    "\n    mutation addPostsToTag($tagId: String, $postId: String) {\n      addOrUpvoteTag(tagId: $tagId, postId: $postId) {\n        ...TagRelCreationFragment\n      }\n    }\n  ": typeof types.addPostsToTagDocument,
    "\n  query AllPostsPageTagRevisionItem($documentId: String) {\n    revision(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...RevisionHistoryEntry\n      }\n    }\n  }\n": typeof types.AllPostsPageTagRevisionItemDocument,
    "\n  query multiTagAllTagsAlphabeticalQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagPreviewFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiTagAllTagsAlphabeticalQueryDocument,
    "\n  query AllWikiTagsPageQuery($slugs: [String!]!) {\n    tags(selector: { tagsBySlugs: { slugs: $slugs } }) {\n      results {\n        ...ConceptItemFragment\n      }\n    }\n  }\n": typeof types.AllWikiTagsPageQueryDocument,
    "\n  query multiTagArbitalExplorePageQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean, $contributorsLimit: Int) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ExplorePageTagFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiTagArbitalExplorePageQueryDocument,
    "\n  query multiTagCoreTagsSectionQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagDetailsFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiTagCoreTagsSectionQueryDocument,
    "\n  query FilterMode($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagPreviewFragment\n      }\n    }\n  }\n": typeof types.FilterModeDocument,
    "\n    query multiTagRelFooterTagListQuery($selector: TagRelSelector, $limit: Int, $enableTotal: Boolean) {\n      tagRels(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n        results {\n          ...TagRelMinimumFragment\n        }\n        totalCount\n      }\n    }\n  ": typeof types.multiTagRelFooterTagListQueryDocument,
    "\n    mutation addOrUpvoteTag($tagId: String, $postId: String) {\n      addOrUpvoteTag(tagId: $tagId, postId: $postId) {\n        ...TagRelMinimumFragment\n      }\n    }\n  ": typeof types.addOrUpvoteTagDocument,
    "\n  query multiTagLWTagPageQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagWithFlagsFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiTagLWTagPageQueryDocument,
    "\n  query LWTagPage($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagEditFragment\n      }\n    }\n  }\n": typeof types.LWTagPageDocument,
    "\n  mutation updateTagNewTagPage($selector: SelectorInput!, $data: UpdateTagDataInput!) {\n    updateTag(selector: $selector, data: $data) {\n      data {\n        ...TagEditFragment\n      }\n    }\n  }\n": typeof types.updateTagNewTagPageDocument,
    "\n  query multiTagNewTagsListQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshineTagFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiTagNewTagsListQueryDocument,
    "\n    query getRandomTag {\n      RandomTag {slug}\n    }\n  ": typeof types.getRandomTagDocument,
    "\n  query multiMultiDocumentRedlinkTagPageQuery($selector: MultiDocumentSelector, $limit: Int, $enableTotal: Boolean) {\n    multiDocuments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...MultiDocumentMinimumInfo\n      }\n      totalCount\n    }\n  }\n": typeof types.multiMultiDocumentRedlinkTagPageQueryDocument,
    "\n  query multiTagRedlinkTagPageQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagBasicInfo\n      }\n      totalCount\n    }\n  }\n": typeof types.multiTagRedlinkTagPageQueryDocument,
    "\n  query multiSubscriptionSubscribeButtonQuery($selector: SubscriptionSelector, $limit: Int, $enableTotal: Boolean) {\n    subscriptions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SubscriptionState\n      }\n      totalCount\n    }\n  }\n": typeof types.multiSubscriptionSubscribeButtonQueryDocument,
    "\n  mutation createSubscriptionSubscribeButton($data: CreateSubscriptionDataInput!) {\n    createSubscription(data: $data) {\n      data {\n        ...SubscriptionState\n      }\n    }\n  }\n": typeof types.createSubscriptionSubscribeButtonDocument,
    "\n  query multiMultiDocumentSummariesEditFormQuery($selector: MultiDocumentSelector, $limit: Int, $enableTotal: Boolean) {\n    multiDocuments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...MultiDocumentContentDisplay\n      }\n      totalCount\n    }\n  }\n": typeof types.multiMultiDocumentSummariesEditFormQueryDocument,
    "\n    mutation reorderSummaries($parentDocumentId: String!, $parentDocumentCollectionName: String!, $summaryIds: [String!]!) {\n      reorderSummaries(parentDocumentId: $parentDocumentId, parentDocumentCollectionName: $parentDocumentCollectionName, summaryIds: $summaryIds)\n    }\n  ": typeof types.reorderSummariesDocument,
    "\n  mutation updateMultiDocumentSummaryForm($selector: SelectorInput!, $data: UpdateMultiDocumentDataInput!) {\n    updateMultiDocument(selector: $selector, data: $data) {\n      data {\n        ...MultiDocumentContentDisplay\n      }\n    }\n  }\n": typeof types.updateMultiDocumentSummaryFormDocument,
    "\n  mutation createMultiDocumentSummaryForm($data: CreateMultiDocumentDataInput!) {\n    createMultiDocument(data: $data) {\n      data {\n        ...MultiDocumentContentDisplay\n      }\n    }\n  }\n": typeof types.createMultiDocumentSummaryFormDocument,
    "\n  query multiRevisionTagCompareRevisionsQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionHistoryEntry\n      }\n      totalCount\n    }\n  }\n": typeof types.multiRevisionTagCompareRevisionsQueryDocument,
    "\n  query TagContributorsList($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagFullContributorsList\n      }\n    }\n  }\n": typeof types.TagContributorsListDocument,
    "\n  query multiCommentTagDiscussionQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentTagDiscussionQueryDocument,
    "\n  query multiCommentTagDiscussionButtonQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentTagDiscussionButtonQueryDocument,
    "\n  query multiCommentTagDiscussionSectionQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiCommentTagDiscussionSectionQueryDocument,
    "\n  query multiRevisionTagEditsByUserQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionTagFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiRevisionTagEditsByUserQueryDocument,
    "\n    query getTagUpdates($before: Date!, $after: Date!) {\n      TagUpdatesInTimeBlock(before: $before, after: $after) {\n        tag {\n          ...TagHistoryFragment\n        }\n        revisionIds\n        commentCount\n        commentIds\n        lastRevisedAt\n        lastCommentedAt\n        added\n        removed\n        users {\n          ...UsersMinimumInfo\n        }\n        documentDeletions {\n          userId\n          documentId\n          netChange\n          type\n          docFields {\n            _id\n            slug\n            tabTitle\n            tabSubtitle\n          }\n          createdAt\n        }\n      }\n    }\n  ": typeof types.getTagUpdatesDocument,
    "\n  mutation updateTagFlagTagFlagEditAndNewForm($selector: SelectorInput!, $data: UpdateTagFlagDataInput!) {\n    updateTagFlag(selector: $selector, data: $data) {\n      data {\n        ...TagFlagFragment\n      }\n    }\n  }\n": typeof types.updateTagFlagTagFlagEditAndNewFormDocument,
    "\n  mutation createTagFlagTagFlagEditAndNewForm($data: CreateTagFlagDataInput!) {\n    createTagFlag(data: $data) {\n      data {\n        ...TagFlagFragment\n      }\n    }\n  }\n": typeof types.createTagFlagTagFlagEditAndNewFormDocument,
    "\n  query multiTagTagFlagItemQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagWithFlagsFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiTagTagFlagItemQueryDocument,
    "\n  query TagFlagItem($documentId: String) {\n    tagFlag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagFlagFragment\n      }\n    }\n  }\n": typeof types.TagFlagItemDocument,
    "\n  mutation updateTagTagForm($selector: SelectorInput!, $data: UpdateTagDataInput!) {\n    updateTag(selector: $selector, data: $data) {\n      data {\n        ...TagWithFlagsFragment\n      }\n    }\n  }\n": typeof types.updateTagTagFormDocument,
    "\n  mutation createTagTagForm($data: CreateTagDataInput!) {\n    createTag(data: $data) {\n      data {\n        ...TagWithFlagsFragment\n      }\n    }\n  }\n": typeof types.createTagTagFormDocument,
    "\n  query multiChapterTagIntroSequenceQuery($selector: ChapterSelector, $limit: Int, $enableTotal: Boolean) {\n    chapters(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ChaptersFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiChapterTagIntroSequenceQueryDocument,
    "\n  query TagMergePage($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagFragment\n      }\n    }\n  }\n": typeof types.TagMergePageDocument,
    "\n    mutation mergeTags(\n      $sourceTagId: String!\n      $targetTagId: String!\n      $transferSubtags: Boolean!\n      $redirectSource: Boolean!\n    ) {\n      mergeTags(\n        sourceTagId: $sourceTagId\n        targetTagId: $targetTagId\n        transferSubtags: $transferSubtags\n        redirectSource: $redirectSource\n      )\n    }\n  ": typeof types.mergeTagsDocument,
    "\n    mutation promoteLensToMain($lensId: String!) {\n      promoteLensToMain(lensId: $lensId)\n    }\n  ": typeof types.promoteLensToMainDocument,
    "\n  query multiPostTagPreviewQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsList\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostTagPreviewQueryDocument,
    "\n  query TagSearchHit($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagPreviewFragment\n      }\n    }\n  }\n": typeof types.TagSearchHitDocument,
    "\n  query multiVoteTagVoteActivityQuery($selector: VoteSelector, $limit: Int, $enableTotal: Boolean) {\n    votes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagVotingActivity\n      }\n      totalCount\n    }\n  }\n": typeof types.multiVoteTagVoteActivityQueryDocument,
    "\n  query multiTagFlagTaggingDashboardQuery($selector: TagFlagSelector, $limit: Int, $enableTotal: Boolean) {\n    tagFlags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagFlagFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiTagFlagTaggingDashboardQueryDocument,
    "\n  query multiTagTaggingDashboardQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagWithFlagsFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiTagTaggingDashboardQueryDocument,
    "\n  query TaggingDashboard($documentId: String) {\n    tagFlag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagFlagEditFragment\n      }\n    }\n  }\n": typeof types.TaggingDashboardDocument,
    "\n  query multiTagRelTagsDetailsItemQuery($selector: TagRelSelector, $limit: Int, $enableTotal: Boolean) {\n    tagRels(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagRelFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiTagRelTagsDetailsItemQueryDocument,
    "\n  query TagsDetailsItem($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagEditFragment\n      }\n    }\n  }\n": typeof types.TagsDetailsItemDocument,
    "\n    query GetTagsByCoreTagId(\n      $coreTagId: String,\n      $limit: Int,\n      $searchTagIds: [String]\n    ) {\n      TagsByCoreTagId(\n        coreTagId: $coreTagId,\n        limit: $limit,\n        searchTagIds: $searchTagIds\n      ) {\n        tags {\n          ...ConceptItemFragment\n        }\n        totalCount\n      }\n    }\n  ": typeof types.GetTagsByCoreTagIdDocument,
    "\n  mutation updateMultiDocumentLensForm($selector: SelectorInput!, $data: UpdateMultiDocumentDataInput!) {\n    updateMultiDocument(selector: $selector, data: $data) {\n      data {\n        ...MultiDocumentEdit\n      }\n    }\n  }\n": typeof types.updateMultiDocumentLensFormDocument,
    "\n  mutation createMultiDocumentLensForm($data: CreateMultiDocumentDataInput!) {\n    createMultiDocument(data: $data) {\n      data {\n        ...MultiDocumentEdit\n      }\n    }\n  }\n": typeof types.createMultiDocumentLensFormDocument,
    "\n  query tagFragmentBySlug($selector: TagSelector, $limit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagFragment\n      }\n    }\n  }\n": typeof types.tagBySlugDocument,
    "\n  query tagBasicInfoBySlug($selector: TagSelector, $limit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagBasicInfo\n      }\n    }\n  }\n": typeof types.tagBasicInfoBySlugDocument,
    "\n  query allTagsPageFragmentBySlug($selector: TagSelector, $limit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...AllTagsPageFragment\n      }\n    }\n  }\n": typeof types.allTagsPageBySlugDocument,
    "\n  query tagPageFragmentBySlug($selector: TagSelector, $limit: Int, $contributorsLimit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagPageFragment\n      }\n    }\n  }\n": typeof types.tagPageBySlugDocument,
    "\n  query tagPageWithRevisionFragmentBySlug($selector: TagSelector, $limit: Int, $version: String, $contributorsLimit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagPageWithRevisionFragment\n      }\n    }\n  }\n": typeof types.tagPageWithRevisionBySlugDocument,
    "\n  query tagEditFragmentBySlug($selector: TagSelector, $limit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagEditFragment\n      }\n    }\n  }\n": typeof types.tagEditBySlugDocument,
    "\n  query tagHistoryFragmentBySlug($selector: TagSelector, $limit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagHistoryFragment\n      }\n    }\n  }\n": typeof types.tagHistoryBySlugDocument,
    "\n  query tagPageWithArbitalContentFragmentBySlug($selector: TagSelector, $limit: Int, $contributorsLimit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagPageWithArbitalContentFragment\n      }\n    }\n  }\n": typeof types.tagPageWithArbitalContentBySlugDocument,
    "\n  query tagPageRevisionWithArbitalContentFragmentBySlug($selector: TagSelector, $limit: Int, $version: String, $contributorsLimit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagPageRevisionWithArbitalContentFragment\n      }\n    }\n  }\n": typeof types.tagPageRevisionWithArbitalContentBySlugDocument,
    "\n  query tagPageWithArbitalContentAndLensRevisionFragmentBySlug($selector: TagSelector, $limit: Int, $version: String, $contributorsLimit: Int, $lensSlug: String) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagPageWithArbitalContentAndLensRevisionFragment\n      }\n    }\n  }\n": typeof types.tagPageWithArbitalContentAndLensRevisionBySlugDocument,
    "\n  query multiTagCoreTagsChecklistQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.multiTagCoreTagsChecklistQueryDocument,
    "\n  query getTagOrLensPreview($slug: String!, $hash: String) {\n    TagPreview(slug: $slug, hash: $hash) {\n      tag {\n        ...TagPreviewFragment\n      }\n      lens {\n        ...LensPreviewFragment\n      }\n      summaries {\n        ...SummaryPreviewFragment\n      }\n    }\n  }\n": typeof types.getTagOrLensPreviewDocument,
    "\n  query getTagOrLensSectionPreview($slug: String!, $hash: String) {\n    TagPreview(slug: $slug, hash: $hash) {\n      tag {\n        ...TagSectionPreviewFragment\n      }\n      lens {\n        ...LensPreviewFragment\n      }\n      summaries {\n        ...SummaryPreviewFragment\n      }\n    }\n  }\n": typeof types.getTagOrLensSectionPreviewDocument,
    "\n  query getTagPreview($selector: TagSelector, $limit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagPreviewFragment\n      }\n    }\n  }\n": typeof types.getTagPreviewDocument,
    "\n  query getTagSectionPreview($selector: TagSelector, $limit: Int, $hash: String) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagSectionPreviewFragment\n      }\n    }\n  }\n": typeof types.getTagSectionPreviewDocument,
    "\n  query SequencesPageTitle($documentId: String) {\n    sequence(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...SequencesPageTitleFragment\n      }\n    }\n  }\n": typeof types.SequencesPageTitleDocument,
    "\n  query multiUserUserPageTitleQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersMinimumInfo\n      }\n      totalCount\n    }\n  }\n": typeof types.multiUserUserPageTitleQueryDocument,
    "\n  query UltraFeedFullComment($documentId: String!) {\n    comment(selector: { _id: $documentId }) {\n      result {\n        _id\n        contents {\n          _id\n          html\n        }\n      }\n    }\n  }\n": typeof types.UltraFeedFullCommentDocument,
    "\n  query SingleCommentForFeedback($documentId: String!) {\n    comment(input: { selector: { _id: $documentId } }) {\n      result {\n        ...UltraFeedComment\n      }\n    }\n  }\n": typeof types.SingleCommentForFeedbackDocument,
    "\n  query LocalPostQuery($documentId: String!) {\n    post(selector: { _id: $documentId }) {\n      result {\n        _id\n        contents {\n          _id\n          html\n        }\n      }\n    }\n  }\n": typeof types.LocalPostQueryDocument,
    "\n  query UltraFeedThreadPost($documentId: String) {\n    post(selector: { _id: $documentId }) {\n      result {\n        ...UltraFeedPost\n      }\n    }\n  }\n": typeof types.UltraFeedThreadPostDocument,
    "\n  mutation createUltraFeedEvent($data: CreateUltraFeedEventDataInput!) {\n    createUltraFeedEvent(data: $data) {\n      data {\n        _id\n      }\n    }\n  }\n": typeof types.createUltraFeedEventDocument,
    "\n  mutation updateUltraFeedEvent($selector: String!, $data: UpdateUltraFeedEventDataInput!) {\n    updateUltraFeedEvent(selector: $selector, data: $data) {\n      data {\n        _id\n      }\n    }\n  }\n": typeof types.updateUltraFeedEventDocument,
    "\n    mutation connectCrossposter($token: String) {\n      connectCrossposter(token: $token)\n    }\n  ": typeof types.connectCrossposterDocument,
    "\n    mutation useEmailToken($token: String) {\n      useEmailToken(token: $token)\n    }\n  ": typeof types.useEmailTokenDocument,
    "\n    mutation sendEventTriggeredDM($eventType: String!) {\n      sendEventTriggeredDM(eventType: $eventType)\n    }\n  ": typeof types.sendEventTriggeredDMDocument,
    "\n  query userTooltipProfileQuery($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        _id\n        voteReceivedCount\n        htmlBio\n      }\n    }\n  }\n": typeof types.userTooltipProfileQueryDocument,
    "\n  query TopKarmaUsers($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersMinimumInfo\n      }\n      totalCount\n    }\n  }\n": typeof types.TopKarmaUsersDocument,
    "\n  query AirtableLeaderboards {\n    AirtableLeaderboards {\n      name\n      leaderboardAmount\n    }\n  }\n": typeof types.AirtableLeaderboardsDocument,
    "\n        query getNetKarmaChangesForAuthorsOverPeriod($days: Int!, $limit: Int!) {\n          NetKarmaChangesForAuthorsOverPeriod(days: $days, limit: $limit) {\n            userId\n            netKarma\n          }\n        }\n      ": typeof types.getNetKarmaChangesForAuthorsOverPeriodDocument,
    "\n    mutation login($username: String, $password: String) {\n      login(username: $username, password: $password) {\n        token\n      }\n    }\n  ": typeof types.loginDocument,
    "\n    mutation signup($email: String, $username: String, $password: String, $subscribeToCurated: Boolean, $reCaptchaToken: String, $abTestKey: String) {\n      signup(email: $email, username: $username, password: $password, subscribeToCurated: $subscribeToCurated, reCaptchaToken: $reCaptchaToken, abTestKey: $abTestKey) {\n        token\n      }\n    }\n  ": typeof types.signupDocument,
    "\n    mutation resetPassword($email: String) {\n      resetPassword(email: $email)\n    }\n  ": typeof types.resetPasswordDocument,
    "\n    mutation usePasswordResetEmailToken($token: String, $args: JSON) {\n      useEmailToken(token: $token, args: $args)\n    }\n  ": typeof types.usePasswordResetEmailTokenDocument,
    "\n  query multiSubscriptionSubscriptionsListQuery($selector: SubscriptionSelector, $limit: Int, $enableTotal: Boolean) {\n    subscriptions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SubscriptionState\n      }\n      totalCount\n    }\n  }\n": typeof types.multiSubscriptionSubscriptionsListQueryDocument,
    "\n  query UserContentFeedPosts($userId: String!, $limit: Int!, $sortedBy: String!) {\n    posts(selector: { userPosts: { userId: $userId, sortedBy: $sortedBy, authorIsUnreviewed: null } }, limit: $limit, enableTotal: true) {\n      results {\n        ...UltraFeedPost\n      }\n      totalCount\n    }\n  }\n": typeof types.UserContentFeedPostsDocument,
    "\n  query UserContentFeedComments($userId: String!, $limit: Int!, $sortBy: String!) {\n    comments(selector: { profileComments: { userId: $userId, sortBy: $sortBy } }, limit: $limit, enableTotal: true) {\n      results {\n        ...UltraFeedComment\n      }\n      totalCount\n    }\n  }\n": typeof types.UserContentFeedCommentsDocument,
    "\n  query UserContentFeedWikiEdits($userId: String!, $limit: Int!) {\n    revisions(selector: { revisionsByUser: { userId: $userId } }, limit: $limit, enableTotal: true) {\n      results {\n        ...RevisionTagFragment\n      }\n      totalCount\n    }\n  }\n": typeof types.UserContentFeedWikiEditsDocument,
    "\n  query UserContentFeedShortform($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UltraFeedComment\n      }\n      totalCount\n    }\n  }\n": typeof types.UserContentFeedShortformDocument,
    "\n  query UserContentFeedThread($topLevelCommentId: String!, $limit: Int) {\n    comments(selector: { repliesToCommentThreadIncludingRoot: { topLevelCommentId: $topLevelCommentId } }, limit: $limit) {\n      results {\n        ...UltraFeedComment\n      }\n    }\n  }\n": typeof types.UserContentFeedThreadDocument,
    "\n  query UsersNameWrapper($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n": typeof types.UsersNameWrapperDocument,
    "\n  query multiUserUsersProfileQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersProfile\n      }\n      totalCount\n    }\n  }\n": typeof types.multiUserUsersProfileQueryDocument,
    "\n  query CommentNotificationFilterSettingsHistory($userId: String!) {\n    commentNotificationFilterHistory(userId: $userId) {\n      commentKarma\n      commenterKarma\n      commenterIsFollowed\n      topLevelOnMyPost\n      downthreadOnMyPost\n      replyToMyComment\n    }\n  }\n": typeof types.CommentNotificationFilterSettingsHistoryDocument,
    "\n  mutation updateUserDeactivateAccountSection($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersEdit\n      }\n    }\n  }\n": typeof types.updateUserDeactivateAccountSectionDocument,
    "\n  mutation updateUserDeleteAccountSection($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersEdit\n      }\n    }\n  }\n": typeof types.updateUserDeleteAccountSectionDocument,
    "\n  query UsersSearchForMerge($query: String!) {\n    UsersSearchForMerge(query: $query) {\n      ...UsersMergeSearchResult\n    }\n  }\n": typeof types.UsersSearchForMergeDocument,
    "\n  mutation MergeAccounts($sourceUserId: String!, $targetUserId: String!, $dryRun: Boolean!) {\n    MergeAccounts(sourceUserId: $sourceUserId, targetUserId: $targetUserId, dryRun: $dryRun) {\n      completed\n      success\n      failures {\n        stage\n        message\n        collectionName\n        documentId\n      }\n    }\n  }\n": typeof types.MergeAccountsDocument,
    "\n  mutation SoftDeleteUser($userId: String!) {\n    SoftDeleteUser(userId: $userId)\n  }\n": typeof types.SoftDeleteUserDocument,
    "\n  query UserTopPostsForManager($selector: PostSelector, $limit: Int) {\n    posts(selector: $selector, limit: $limit) {\n      results {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.UserTopPostsForManagerDocument,
    "\n  query UsersAccountTargetUser($slug: String!) {\n    GetUserBySlug(slug: $slug) {\n      ...UsersMinimumInfo\n    }\n  }\n": typeof types.UsersAccountTargetUserDocument,
    "\n  query UsersAccountManagementGetUserBySlug($slug: String!) {\n    GetUserBySlug(slug: $slug) {\n      ...UsersEdit\n    }\n  }\n": typeof types.UsersAccountManagementGetUserBySlugDocument,
    "\n  query UsersEditFormGetUserBySlug($slug: String!) {\n    GetUserBySlug(slug: $slug) {\n      ...UsersEdit\n    }\n  }\n": typeof types.UsersEditFormGetUserBySlugDocument,
    "\n  mutation updateUserAutoSavedSettings($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersEdit\n      }\n    }\n  }\n": typeof types.updateUserAutoSavedSettingsDocument,
    "\n  query KarmaChangeNotifier($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UserKarmaChanges\n      }\n    }\n  }\n": typeof types.KarmaChangeNotifierDocument,
    "\n  mutation karmaChangesCheckedKarmaChangeNotifier($startDate: Date, $endDate: Date) {\n    karmaChangesChecked(startDate: $startDate, endDate: $endDate)\n  }\n": typeof types.karmaChangesCheckedKarmaChangeNotifierDocument,
    "\n  query KarmaChangePostBodies($selector: PostSelector, $limit: Int) {\n    posts(selector: $selector, limit: $limit, enableTotal: false) {\n      results {\n        _id\n        contentsExcerpt {\n          _id\n          htmlHighlight\n        }\n      }\n    }\n  }\n": typeof types.KarmaChangePostBodiesDocument,
    "\n  query KarmaChangeCommentBodies($selector: CommentSelector, $limit: Int) {\n    comments(selector: $selector, limit: $limit, enableTotal: false) {\n      results {\n        _id\n        contents {\n          _id\n          html\n        }\n      }\n    }\n  }\n": typeof types.KarmaChangeCommentBodiesDocument,
    "\n  query SubscribedUser($documentId: String!) {\n    user(input: { selector: { _id: $documentId } }) {\n      result {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n": typeof types.SubscribedUserDocument,
    "\n  query SubscribedPost($documentId: String!) {\n    post(input: { selector: { _id: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.SubscribedPostDocument,
    "\n  query SubscribedComment($documentId: String!) {\n    comment(input: { selector: { _id: $documentId } }) {\n      result {\n        ...CommentsListWithParentMetadata\n      }\n    }\n  }\n": typeof types.SubscribedCommentDocument,
    "\n  query SubscribedLocalgroup($documentId: String!) {\n    localgroup(input: { selector: { _id: $documentId } }) {\n      result {\n        ...localGroupsBase\n      }\n    }\n  }\n": typeof types.SubscribedLocalgroupDocument,
    "\n  query SubscribedTag($documentId: String!) {\n    tag(input: { selector: { _id: $documentId } }) {\n      result {\n        ...TagPreviewFragment\n      }\n    }\n  }\n": typeof types.SubscribedTagDocument,
    "\n  query SubscribedSequence($documentId: String!) {\n    sequence(input: { selector: { _id: $documentId } }) {\n      result {\n        ...SequencesPageTitleFragment\n      }\n    }\n  }\n": typeof types.SubscribedSequenceDocument,
    "\n  query RecentPostsByUser($userId: String!, $limit: Int!) {\n    posts(selector: { userPosts: { userId: $userId, sortedBy: \"new\" } }, limit: $limit) {\n      results {\n        ...SmallPostLink\n      }\n    }\n  }\n": typeof types.RecentPostsByUserDocument,
    "\n  mutation updateUserReactionsPalette($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n": typeof types.updateUserReactionsPaletteDocument,
    "\n  mutation performVoteComment($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVoteComment(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVoteComment\n      }\n      showVotingPatternWarning\n    }\n  }\n": typeof types.performVoteCommentDocument,
    "\n  mutation performVotePost($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVotePost(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVotePost\n      }\n      showVotingPatternWarning\n    }\n  }\n": typeof types.performVotePostDocument,
    "\n  mutation performVoteTagRel($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVoteTagRel(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVoteTagRel\n      }\n      showVotingPatternWarning\n    }\n  }\n": typeof types.performVoteTagRelDocument,
    "\n  mutation performVoteRevision($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVoteRevision(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVoteRevision\n      }\n      showVotingPatternWarning\n    }\n  }\n": typeof types.performVoteRevisionDocument,
    "\n  mutation performVoteTag($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVoteTag(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVoteTag\n      }\n      showVotingPatternWarning\n    }\n  }\n": typeof types.performVoteTagDocument,
    "\n  mutation performVoteMultiDocument($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVoteMultiDocument(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVoteMultiDocument\n      }\n      showVotingPatternWarning\n    }\n  }\n": typeof types.performVoteMultiDocumentDocument,
    "\n  mutation performVoteMessage($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVoteMessage(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVoteMessage\n      }\n      showVotingPatternWarning\n    }\n  }\n": typeof types.performVoteMessageDocument,
    "\n  query emailstests($documentId: String, $version: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsRevision\n      }\n    }\n  }\n": typeof types.emailstestsDocument,
    "\n  fragment AiDigestIssuesList on AiDigestIssue {\n    _id\n    subject\n    createdAt\n    trigger\n    countsTowardHistory\n  }\n": typeof types.AiDigestIssuesListDoc,
    "\n  fragment AiDigestIssuesContent on AiDigestIssue {\n    ...AiDigestIssuesList\n    spec\n  }\n": typeof types.AiDigestIssuesContentDoc,
    "\n  fragment AutomatedContentEvaluationsFragment on AutomatedContentEvaluation {\n    _id\n    score\n    sentenceScores {\n      sentence\n      score\n    }\n    aiChoice\n    aiReasoning\n    aiCoT\n    pangramApiVersion\n    pangramScore\n    pangramFractionAi\n    pangramFractionAiAssisted\n    pangramFractionHuman\n    pangramMaxScore\n    pangramPrediction\n    pangramWindowScores {\n      text\n      score\n      startIndex\n      endIndex\n      label\n      confidence\n      wordCount\n    }\n  }\n": typeof types.AutomatedContentEvaluationsFragmentDoc,
    "\n  fragment BookmarksMinimumInfoFragment on Bookmark {\n    _id\n    active\n  }\n": typeof types.BookmarksMinimumInfoFragmentDoc,
    "\n  fragment BookmarksWithDocumentFragment on Bookmark {\n    ...BookmarksMinimumInfoFragment\n    post {\n      ...PostsListWithVotes\n    }\n  }\n": typeof types.BookmarksWithDocumentFragmentDoc,
    "\n  fragment BookmarksWithCommentFragment on Bookmark {\n    ...BookmarksMinimumInfoFragment\n    comment {\n      ...CommentsListWithParentMetadata\n    }\n  }\n": typeof types.BookmarksWithCommentFragmentDoc,
    "\n  fragment BookmarksFeedItemFragment on Bookmark {\n    ...BookmarksMinimumInfoFragment\n    collectionName\n    lastUpdated\n    post {\n      ...UltraFeedPost\n    }\n    comment {\n      ...UltraFeedComment\n    }\n  }\n": typeof types.BookmarksFeedItemFragmentDoc,
    "\n  fragment BookPageFragment on Book {\n    _id\n    createdAt\n    title\n    number\n    subtitle\n    tocTitle\n    contents {\n      ...RevisionDisplay\n    }\n    sequenceIds\n    sequences {\n      ...SequencesPageWithChaptersFragment\n    }\n    postIds\n    posts {\n      ...PostsListWithVotes\n    }\n    collectionId\n    displaySequencesAsGrid\n    hideProgressBar\n    showChapters\n  }\n": typeof types.BookPageFragmentDoc,
    "\n  fragment BookEdit on Book {\n    ...BookPageFragment\n    contents {\n      ...RevisionEdit\n    }\n  }\n": typeof types.BookEditDoc,
    "\n  fragment ChaptersFragment on Chapter {\n    _id\n    createdAt\n    title\n    subtitle\n    contents {\n      ...RevisionDisplay\n    }\n    number\n    sequenceId\n    postIds\n    posts {\n      ...PostsListWithVotes\n    }\n  }\n": typeof types.ChaptersFragmentDoc,
    "\n  fragment SlimChapter on Chapter {\n    _id\n    createdAt\n    title\n    subtitle\n    contents {\n      ...RevisionDisplay\n    }\n    number\n    sequenceId\n    postIds\n    posts {\n      ...ChapterPostSlim\n    }\n  }\n": typeof types.SlimChapterDoc,
    "\n  fragment ChaptersEdit on Chapter {\n    ...ChaptersFragment\n    contents {\n      ...RevisionEdit\n    }\n  }\n": typeof types.ChaptersEditDoc,
    "\n  fragment CkEditorUserSessionInfo on CkEditorUserSession {\n    _id\n    userId\n    documentId\n    endedAt\n    endedBy\n  }\n": typeof types.CkEditorUserSessionInfoDoc,
    "\n  fragment ModeratorClientIDInfo on ClientId {\n    _id\n    clientId\n    createdAt\n    firstSeenReferrer\n    firstSeenLandingPage\n    users {\n      ...UsersMinimumInfo\n    }\n  }\n": typeof types.ModeratorClientIDInfoDoc,
    "\n  fragment CollectionContinueReadingFragment on Collection {\n    _id\n    title\n    slug\n    gridImageId\n  }\n": typeof types.CollectionContinueReadingFragmentDoc,
    "\n  fragment CollectionsPageFragment on Collection {\n    _id\n    createdAt\n    slug\n    userId\n    user {\n      ...UsersMinimumInfo\n    }\n    title\n    contents {\n      ...RevisionDisplay\n    }\n    firstPageLink\n    gridImageId\n    books {\n      ...BookPageFragment\n    }\n    hideStartReadingButton\n    noindex\n  }\n": typeof types.CollectionsPageFragmentDoc,
    "\n  fragment CollectionsEditFragment on Collection {\n    ...CollectionsPageFragment\n    contents {\n      ...RevisionEdit\n    }\n  }\n": typeof types.CollectionsEditFragmentDoc,
    "\n  fragment CommentsListBase on Comment {\n    _id\n    postId\n    tagId\n    tag {\n      _id\n      slug\n    }\n    relevantTagIds\n    relevantTags {\n      ...TagBasicInfo\n    }\n    tagCommentType\n    parentCommentId\n    topLevelCommentId\n    descendentCount\n    title\n    postedAt\n    lastEditedAt\n    repliesBlockedUntil\n    userId\n    draft\n    deleted\n    deletedPublic\n    deletedByUserId\n    deletedReason\n    hideAuthor\n    authorIsUnreviewed\n    user {\n      ...UsersMinimumInfo\n    }\n    llmRunId\n    currentUserVote\n    currentUserExtendedVote\n    isBookmarked\n    baseScore\n    extendedScore\n    score\n    voteCount\n    af\n    afDate\n    moveToAlignmentUserId\n    afBaseScore\n    afExtendedScore\n    suggestForAlignmentUserIds\n    reviewForAlignmentUserId\n    needsReview\n    answer\n    parentAnswerId\n    retracted\n    postVersion\n    reviewedByUserId\n    shortform\n    shortformFrontpage\n    lastSubthreadActivity\n    moderatorHat\n    hideModeratorHat\n    nominatedForReview\n    reviewingForReview\n    promoted\n    promotedByUser {\n      ...UsersMinimumInfo\n    }\n    directChildrenCount\n    votingSystem\n    isPinnedOnProfile\n    debateResponse\n    rejected\n    rejectedReason\n    originalDialogueId\n  }\n": typeof types.CommentsListBaseDoc,
    "\n  fragment CommentsList on Comment {\n    ...CommentsListBase\n    contents {\n      _id\n      html\n      plaintextMainText(maxLength: 160)\n      wordCount\n    }\n  }\n": typeof types.CommentsListDoc,
    "\n  fragment CommentsListWithTopLevelComment on Comment {\n    ...CommentsList\n    topLevelComment {\n      ...CommentsList\n    }\n  }\n": typeof types.CommentsListWithTopLevelCommentDoc,
    "\n  fragment UltraFeedCommentContents on Revision {\n    _id\n    htmlFeedExcerpt\n    plaintextMainText(maxLength: 160)\n    wordCount\n  }\n": typeof types.UltraFeedCommentContentsDoc,
    "\n  fragment CommentsListWithFeedExcerpt on Comment {\n    ...CommentsList\n    contents {\n      ...UltraFeedCommentContents\n    }\n  }\n": typeof types.CommentsListWithFeedExcerptDoc,
    "\n  fragment UltraFeedComment on Comment {\n    ...CommentsListBase\n    contents {\n      ...UltraFeedCommentContents\n    }\n    post {\n      ...UltraFeedPost\n    }\n  }\n": typeof types.UltraFeedCommentDoc,
    "\n  fragment ShortformComments on Comment {\n    ...CommentsList\n    post {\n      ...PostsMinimumInfo\n    }\n  }\n": typeof types.ShortformCommentsDoc,
    "\n  fragment FrontpageShortformComments on Comment {\n    ...ShortformComments\n    contents {\n      multiLinePreview: plaintextMainText(maxLength: 500)\n    }\n    latestChildren {\n      _id\n      postedAt\n      user {\n        _id\n        displayName\n      }\n    }\n  }\n": typeof types.FrontpageShortformCommentsDoc,
    "\n  fragment DraftComments on Comment {\n    ...CommentsList\n    post {\n      ...PostsMinimumInfo\n    }\n    parentComment {\n      _id\n      user {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n": typeof types.DraftCommentsDoc,
    "\n  fragment CommentWithRepliesFragment on Comment {\n    ...CommentsList\n    lastSubthreadActivity\n    latestChildren {\n      ...CommentsList\n    }\n    tag {\n      ...TagBasicInfo\n    }\n    post {\n      ...PostsBase\n    }\n  }\n": typeof types.CommentWithRepliesFragmentDoc,
    "\n  fragment CommentEdit on Comment {\n    ...CommentsList\n    relevantTagIds\n    contents {\n      ...RevisionEdit\n    }\n  }\n": typeof types.CommentEditDoc,
    "\n  fragment DeletedCommentsMetaData on Comment {\n    _id\n    deleted\n    deletedDate\n    deletedByUser {\n      _id\n      displayName\n    }\n    deletedReason\n    deletedPublic\n  }\n": typeof types.DeletedCommentsMetaDataDoc,
    "\n  fragment CommentsListWithParentMetadata on Comment {\n    ...CommentsList\n    post {\n      ...PostsMinimumInfo\n      isRead\n    }\n    tag {\n      ...TagBasicInfo\n    }\n  }\n": typeof types.CommentsListWithParentMetadataDoc,
    "\n  fragment SunshineCommentsList on Comment {\n    ...CommentsListWithParentMetadata\n    automatedContentEvaluations {\n      ...AutomatedContentEvaluationsFragment\n    }\n  }\n": typeof types.SunshineCommentsListDoc,
    "\n  fragment WithVoteComment on Comment {\n    __typename\n    _id\n    currentUserVote\n    currentUserExtendedVote\n    baseScore\n    extendedScore\n    score\n    afBaseScore\n    afExtendedScore\n    voteCount\n  }\n": typeof types.WithVoteCommentDoc,
    "\n  fragment CommentsForAutocomplete on Comment {\n    _id\n    postId\n    baseScore\n    extendedScore\n    createdAt\n    user {\n      ...UsersMinimumInfo\n    }\n    contents {\n      markdown\n    }\n    post {\n      ...PostsForAutocomplete\n    }\n  }\n": typeof types.CommentsForAutocompleteDoc,
    "\n  fragment CommentsForAutocompleteWithParents on Comment {\n    ...CommentsForAutocomplete\n    parentComment {\n      ...CommentsForAutocomplete\n      parentComment {\n        ...CommentsForAutocomplete\n        parentComment {\n          ...CommentsForAutocomplete\n          parentComment {\n            ...CommentsForAutocomplete\n            parentComment {\n              ...CommentsForAutocomplete\n              parentComment {\n                ...CommentsForAutocomplete\n                parentComment {\n                  ...CommentsForAutocomplete\n                  parentComment {\n                    ...CommentsForAutocomplete\n                    parentComment {\n                      ...CommentsForAutocomplete\n                      parentComment {\n                        ...CommentsForAutocomplete\n                      }\n                    }\n                  }\n                }\n              }\n            }\n          }\n        }\n      }\n    }\n  }\n": typeof types.CommentsForAutocompleteWithParentsDoc,
    "\n  fragment SuggestAlignmentComment on Comment {\n    ...CommentsList\n    post {\n      ...PostsMinimumInfo\n    }\n    suggestForAlignmentUserIds\n    suggestForAlignmentUsers {\n      _id\n      displayName\n    }\n  }\n": typeof types.SuggestAlignmentCommentDoc,
    "\n  fragment CommentsMarkdownFragment on Comment {\n    _id\n    postId\n    parentCommentId\n    postedAt\n    baseScore\n    voteCount\n    votingSystem\n    extendedScore\n    user { _id slug displayName }\n    contents { agentMarkdown plaintextMainText }\n  }\n": typeof types.CommentsMarkdownFragmentDoc,
    "\nfragment AiDigestEmailComment on Comment {\n  _id\n  postedAt\n  parentCommentId\n  shortform\n  tagCommentType\n  contents {\n    plaintextMainText\n  }\n  user {\n    _id\n    displayName\n  }\n  post {\n    _id\n    slug\n    title\n  }\n  tag {\n    _id\n    slug\n    name\n  }\n}\n": typeof types.AiDigestEmailCommentDoc,
    "\n  fragment ConversationsMinimumInfo on Conversation {\n    _id\n    createdAt\n    latestActivity\n    title\n    participantIds\n    archivedByIds\n    messageCount\n    moderator\n  }\n": typeof types.ConversationsMinimumInfoDoc,
    "\n  fragment ConversationsList on Conversation {\n    ...ConversationsMinimumInfo\n    participants {\n      ...UsersMinimumInfo\n    }\n    latestMessage {\n      ...messageListFragment\n    }\n  }\n": typeof types.ConversationsListDoc,
    "\n  fragment ConversationsListWithReadStatus on Conversation {\n    ...ConversationsList\n    hasUnreadMessages\n  }\n": typeof types.ConversationsListWithReadStatusDoc,
    "\n  fragment TeamInboxConversation on Conversation {\n    ...ConversationsList\n    awaitingModeratorReply\n    moderatorReplyWaitingSince\n    nonStaffParticipants {\n      ...SunshineUsersList\n    }\n  }\n": typeof types.TeamInboxConversationDoc,
    "\n  fragment DoneTeamInboxConversation on Conversation {\n    ...TeamInboxConversation\n    rejectionAppeal {\n      ...RejectionAppealsModerationInfo\n    }\n  }\n": typeof types.DoneTeamInboxConversationDoc,
    "\n  fragment CurationNoticesFragment on CurationNotice {\n    _id\n    createdAt\n    userId\n    user {\n      ...UsersMinimumInfo\n    }\n    commentId\n    comment {\n      ...CommentsList\n    }\n    postId\n    post {\n      ...PostsMinimumInfo\n    }\n    deleted\n    contents {\n      ...RevisionEdit\n    }\n  }\n": typeof types.CurationNoticesFragmentDoc,
    "\n  fragment ElicitQuestionFragment on ElicitQuestion {\n    _id\n    title\n    notes\n    resolution\n    resolvesBy\n  }\n": typeof types.ElicitQuestionFragmentDoc,
    "\n  fragment FieldChangeFragment on FieldChange {\n    _id\n    createdAt\n    userId\n    changeGroup\n    documentId\n    fieldName\n    oldValue\n    newValue\n  }\n": typeof types.FieldChangeFragmentDoc,
    "\n  fragment GoogleServiceAccountSessionAdminInfo on GoogleServiceAccountSession {\n    _id\n    email\n    estimatedExpiry\n  }\n": typeof types.GoogleServiceAccountSessionAdminInfoDoc,
    "\n  fragment JargonTerms on JargonTerm {\n    _id\n    postId\n    term\n    contents {\n      ...RevisionEdit\n    }\n    humansAndOrAIEdited\n    approved\n    deleted\n    altTerms\n  }\n": typeof types.JargonTermsDoc,
    "\n  fragment JargonTermsPost on JargonTerm {\n    _id\n    term\n    humansAndOrAIEdited\n    approved\n    deleted\n    altTerms\n    contents {\n      ...RevisionDisplay\n    }\n  }\n": typeof types.JargonTermsPostDoc,
    "\n  fragment LlmConversationsFragment on LlmConversation {\n    _id\n    userId\n    title\n    createdAt\n    lastUpdatedAt\n    deleted\n  }\n": typeof types.LlmConversationsFragmentDoc,
    "\n  fragment LlmConversationsViewingPageFragment on LlmConversation {\n    ...LlmConversationsFragment\n    totalCharacterCount\n    user {\n      ...UsersMinimumInfo\n    }\n  }\n": typeof types.LlmConversationsViewingPageFragmentDoc,
    "\n  fragment LlmConversationsWithMessagesFragment on LlmConversation {\n    ...LlmConversationsFragment\n    messages {\n      ...LlmMessagesFragment\n    }\n  }\n": typeof types.LlmConversationsWithMessagesFragmentDoc,
    "\n  fragment LlmMessagesFragment on LlmMessage {\n    _id\n    userId\n    conversationId\n    role\n    content\n    createdAt\n  }\n": typeof types.LlmMessagesFragmentDoc,
    "\n  fragment LlmRunTranscriptEntryFragment on LlmRunTranscriptEntry {\n    _id\n    type\n    text\n    toolCallId\n    toolName\n    query\n    url\n    title\n  }\n": typeof types.LlmRunTranscriptEntryFragmentDoc,
    "\n  fragment LlmRunPageFragment on LlmRun {\n    _id\n    createdAt\n    status\n    modelName\n    post {\n      _id\n      slug\n      title\n    }\n    triggerCommentId\n    replyCommentId\n    systemPrompt\n    contextMessage\n    transcriptEntries {\n      ...LlmRunTranscriptEntryFragment\n    }\n    response\n    error\n  }\n": typeof types.LlmRunPageFragmentDoc,
    "\n  fragment localGroupsBase on Localgroup {\n    _id\n    createdAt\n    organizerIds\n    organizers {\n      ...UsersMinimumInfo\n    }\n    lastActivity\n    name\n    nameInAnotherLanguage\n    isOnline\n    location\n    googleLocation\n    mongoLocation\n    types\n    categories\n    contactInfo\n    facebookLink\n    facebookPageLink\n    meetupLink\n    slackLink\n    website\n    bannerImageId\n    inactive\n    deleted\n  }\n": typeof types.localGroupsBaseDoc,
    "\n  fragment localGroupsHomeFragment on Localgroup {\n    ...localGroupsBase\n    contents {\n      ...RevisionDisplay\n    }\n  }\n": typeof types.localGroupsHomeFragmentDoc,
    "\n  fragment localGroupsEdit on Localgroup {\n    ...localGroupsBase\n    contents {\n      ...RevisionEdit\n    }\n  }\n": typeof types.localGroupsEditDoc,
    "\n  fragment localGroupsIsOnline on Localgroup {\n    _id\n    name\n    isOnline\n  }\n": typeof types.localGroupsIsOnlineDoc,
    "\n  fragment newEventFragment on LWEvent {\n    _id\n    createdAt\n    userId\n    name\n    important\n    properties\n    intercom\n  }\n": typeof types.newEventFragmentDoc,
    "\n  fragment lastEventFragment on LWEvent {\n    _id\n    createdAt\n    documentId\n    userId\n    name\n    important\n    properties\n    intercom\n  }\n": typeof types.lastEventFragmentDoc,
    "\n  fragment emailHistoryFragment on LWEvent {\n    _id\n    createdAt\n    userId\n    name\n    properties\n  }\n": typeof types.emailHistoryFragmentDoc,
    "\n  fragment messageListFragment on Message {\n    _id\n    user {\n      ...UsersMinimumInfo\n      profileImageId\n    }\n    contents {\n      html\n      plaintextMainText\n    }\n    createdAt\n    conversationId\n    voteCount\n    baseScore\n    score\n    extendedScore\n    currentUserVote\n    currentUserExtendedVote\n  }\n": typeof types.messageListFragmentDoc,
    "\n  fragment WithVoteMessage on Message {\n    __typename\n    _id\n    score\n    baseScore\n    extendedScore\n    afBaseScore\n    voteCount\n    currentUserVote\n    currentUserExtendedVote\n  }\n": typeof types.WithVoteMessageDoc,
    "\n  fragment ModerationTemplateFragment on ModerationTemplate {\n    _id\n    name\n    collectionName\n    order\n    groupLabel\n    deleted\n    contents {\n      ...RevisionEdit\n    }\n  }\n": typeof types.ModerationTemplateFragmentDoc,
    "\n  fragment ModeratorActionDisplay on ModeratorAction {\n    _id\n    user {\n      ...UsersMinimumInfo\n    }\n    userId\n    type\n    active\n    createdAt\n    endedAt\n  }\n": typeof types.ModeratorActionDisplayDoc,
    "\n  fragment MultiDocumentMinimumInfo on MultiDocument {\n    _id\n    parentDocumentId\n    collectionName\n    fieldName\n    userId\n    slug\n    oldSlugs\n    title\n    tabTitle\n    tabSubtitle\n    preview\n    index\n    deleted\n    createdAt\n    legacyData\n\n    baseScore\n    extendedScore\n    score\n    afBaseScore\n    afExtendedScore\n    voteCount\n    currentUserVote\n    currentUserExtendedVote\n  }\n": typeof types.MultiDocumentMinimumInfoDoc,
    "\n  fragment MultiDocumentContentDisplay on MultiDocument {\n    ...MultiDocumentMinimumInfo\n    tableOfContents\n    textLastUpdatedAt\n    contents {\n      ...RevisionEdit\n    }\n  }\n": typeof types.MultiDocumentContentDisplayDoc,
    "\n  fragment LensPreviewFragment on MultiDocument {\n    ...MultiDocumentMinimumInfo\n    contents {\n      _id\n      htmlHighlight\n    }\n  }\n": typeof types.LensPreviewFragmentDoc,
    "\n  fragment SummaryPreviewFragment on MultiDocument {\n    _id\n    tabTitle\n    contents {\n      _id\n      html\n    }\n  }\n": typeof types.SummaryPreviewFragmentDoc,
    "\n  fragment MultiDocumentEdit on MultiDocument {\n    ...MultiDocumentContentDisplay\n    arbitalLinkedPages {\n      ...ArbitalLinkedPagesFragment\n    }\n    summaries {\n      ...MultiDocumentContentDisplay\n    }\n    textLastUpdatedAt\n  }\n": typeof types.MultiDocumentEditDoc,
    "\n  fragment MultiDocumentParentDocument on MultiDocument {\n    ...MultiDocumentEdit\n    parentTag {\n      ...TagHistoryFragment\n    }\n  }\n": typeof types.MultiDocumentParentDocumentDoc,
    "\n  fragment MultiDocumentWithContributors on MultiDocument {\n    ...MultiDocumentEdit\n    contributors {\n      totalCount\n      contributors {\n        user {\n          ...UsersMinimumInfo\n        }\n        currentAttributionCharCount\n      }\n    }\n  }\n": typeof types.MultiDocumentWithContributorsDoc,
    "\n  fragment MultiDocumentRevision on MultiDocument {\n    ...MultiDocumentMinimumInfo\n    contents(version: $version) {\n      ...RevisionEdit\n    }\n    tableOfContents(version: $version)\n  }\n": typeof types.MultiDocumentRevisionDoc,
    "\n  fragment MultiDocumentWithContributorsRevision on MultiDocument {\n    ...MultiDocumentRevision\n    contributors(version: $version) {\n      totalCount\n      contributors {\n        user {\n          ...UsersMinimumInfo\n        }\n        currentAttributionCharCount\n        contributionScore\n      }\n    }\n    arbitalLinkedPages {\n      ...ArbitalLinkedPagesFragment\n    }\n    textLastUpdatedAt\n  }\n": typeof types.MultiDocumentWithContributorsRevisionDoc,
    "\n  fragment WithVoteMultiDocument on MultiDocument {\n    ...MultiDocumentMinimumInfo\n  }\n": typeof types.WithVoteMultiDocumentDoc,
    "\n  fragment NarrationRecordingAlignmentFragment on NarrationRecordingAlignment {\n    _id\n    timingsUrl\n  }\n": typeof types.NarrationRecordingAlignmentFragmentDoc,
    "\n  fragment NarrationRecordingFragment on NarrationRecording {\n    _id\n    audioUrl\n    durationMs\n  }\n": typeof types.NarrationRecordingFragmentDoc,
    "\n  fragment NarrationScriptFragment on NarrationScript {\n    _id\n    scriptUrl\n    segments {\n      _id\n      segmentIndex\n      startBlockIndex\n      endBlockIndex\n      characterCount\n    }\n  }\n": typeof types.NarrationScriptFragmentDoc,
    "\n  fragment NarrationSegmentAudioFragment on NarrationSegmentAudio {\n    _id\n    narrationSegmentId\n    audioUrl\n    timingsUrl\n    durationMs\n  }\n": typeof types.NarrationSegmentAudioFragmentDoc,
    "\n  fragment NotificationsList on Notification {\n    _id\n    documentId\n    documentType\n    deleted\n    userId\n    createdAt\n    link\n    message\n    type\n    viewed\n    extraData\n  }\n": typeof types.NotificationsListDoc,
    "\n  fragment PetrovDayActionInfo on PetrovDayAction {\n    _id\n    createdAt\n    userId\n    actionType\n    data\n  }\n": typeof types.PetrovDayActionInfoDoc,
    "\n  fragment PodcastEpisodeCreateFragment on PodcastEpisode {\n    _id\n    schemaVersion\n    createdAt\n    legacyData\n    podcastId\n    title\n    episodeLink\n    externalEpisodeId\n  }\n": typeof types.PodcastEpisodeCreateFragmentDoc,
    "\n  fragment PodcastEpisodeFull on PodcastEpisode {\n    _id\n    podcastId\n    title\n    episodeLink\n    externalEpisodeId\n  }\n": typeof types.PodcastEpisodeFullDoc,
    "\n  fragment PodcastSelect on Podcast {\n    _id\n    title\n  }\n": typeof types.PodcastSelectDoc,
    "\n  fragment PostsMinimumInfo on Post {\n    _id\n    slug\n    title\n    draft\n    shortform\n    af\n    userId\n    coauthorUserIds\n    rejected\n    collabEditorDialogue\n  }\n": typeof types.PostsMinimumInfoDoc,
    "\n  fragment PostsTopItemInfo on Post {\n    ...PostsMinimumInfo\n    isRead\n    user {\n      _id\n      displayName\n    }\n    reviewWinner {\n      ...ReviewWinnerTopPostsPage\n    }\n  }\n": typeof types.PostsTopItemInfoDoc,
    "\n  fragment PostsBase on Post {\n    ...PostsMinimumInfo\n    \n    # Core fields\n    url\n    postedAt\n    sticky\n    metaSticky\n    stickyPriority\n    status\n    frontpageDate\n    meta\n    deletedDraft\n    postCategory\n    tagRelevance\n\n    shareWithUsers\n    sharingSettings\n    linkSharingKey\n\n    contents_latest\n    commentCount\n    voteCount\n    baseScore\n    unlisted\n    score\n    lastVisitedAt\n    isFuture\n    isRead\n    lastCommentedAt\n    lastCommentPromotedAt\n    canonicalCollectionSlug\n    curatedDate\n    commentsLocked\n    commentsLockedToAccountsCreatedAfter\n    debate\n\n    # questions\n    question\n    hiddenRelatedQuestion\n    originalPostRelationSourceId\n\n    userId\n    \n    # Local Event data\n    location\n    googleLocation\n    onlineEvent\n    globalEvent\n    startTime\n    endTime\n    localStartTime\n    localEndTime\n    eventRegistrationLink\n    joinEventLink\n    facebookLink\n    meetupLink\n    website\n    contactInfo\n    isEvent\n    eventImageId\n    eventType\n    types\n    groupId\n\n    # Review data \n    reviewedByUserId\n    suggestForCuratedUserIds\n    suggestForCuratedUsernames\n    reviewForCuratedUserId\n    authorIsUnreviewed\n\n    # Alignment Forum\n    afDate\n    suggestForAlignmentUserIds\n    reviewForAlignmentUserId\n    afBaseScore\n    afCommentCount\n    afLastCommentedAt\n    afSticky\n    \n    hideAuthor\n    moderationStyle\n    ignoreRateLimits\n\n    submitToFrontpage\n    shortform\n    onlyVisibleToLoggedIn\n    onlyVisibleToEstablishedAccounts\n\n    reviewCount\n    reviewVoteCount\n    positiveReviewVoteCount\n    manifoldReviewMarketId\n\n    annualReviewMarketProbability\n    annualReviewMarketIsResolved\n    annualReviewMarketYear\n    annualReviewMarketUrl\n\n    group {\n      _id\n      name\n      organizerIds\n    }\n    rsvpCounts\n\n    podcastEpisodeId\n    forceAllowType3Audio\n\n    # deprecated\n    nominationCount2019\n    reviewCount2019\n\n    votingSystem\n    \n    disableRecommendation\n  }\n": typeof types.PostsBaseDoc,
    "\n  fragment PostsWithVotes on Post {\n    ...PostsBase\n    currentUserVote\n    currentUserExtendedVote\n  }\n": typeof types.PostsWithVotesDoc,
    "\n  fragment PostWithReactions on Post {\n    ...PostsWithVotes\n    extendedScore\n    afExtendedScore\n  }\n": typeof types.PostWithReactionsDoc,
    "\n  fragment PostPodcastEpisode on Post {\n    podcastEpisode {\n      _id\n      title\n      podcast {\n        _id\n        title\n        applePodcastLink\n        spotifyPodcastLink\n      }\n      episodeLink\n      externalEpisodeId\n    }\n  }\n": typeof types.PostPodcastEpisodeDoc,
    "\n  fragment PostNarrationRecording on Post {\n    narrationRecording {\n      ...NarrationRecordingFragment\n    }\n  }\n": typeof types.PostNarrationRecordingDoc,
    "\n  fragment PostsListWithVotes on Post {\n    ...PostsList\n    currentUserVote\n    currentUserExtendedVote\n    \n    ...PostPodcastEpisode\n  }\n": typeof types.PostsListWithVotesDoc,
    "\n  fragment UltraFeedPost on Post {\n    ...PostsListWithVotes\n    ...PostWithReactions\n  }\n": typeof types.UltraFeedPostDoc,
    "\n  fragment PostsListWithVotesAndSequence on Post {\n    ...PostsListWithVotes\n    canonicalSequence {\n      ...SequencesPageFragment\n    }\n  }\n": typeof types.PostsListWithVotesAndSequenceDoc,
    "\n  fragment PostsReviewVotingList on Post {\n    ...PostsListWithVotes\n    reviewVoteScoreAllKarma\n    reviewVotesAllKarma\n    reviewVoteScoreHighKarma\n    reviewVotesHighKarma\n    reviewVoteScoreAF\n    reviewVotesAF\n    currentUserReviewVote {\n      _id\n      qualitativeScore\n      quadraticScore\n    }\n  }\n": typeof types.PostsReviewVotingListDoc,
    "\n  fragment PostsModerationGuidelines on Post {\n    ...PostsMinimumInfo\n    frontpageDate\n    user {\n      _id\n      displayName\n      moderationStyle\n    }\n    moderationStyle\n    moderationGuidelines {\n      _id\n      html\n      originalContents {\n        type\n        data\n      }\n    }\n  }\n": typeof types.PostsModerationGuidelinesDoc,
    "\n  fragment PostsAuthors on Post {\n    user {\n      ...UsersMinimumInfo\n      profileImageId\n      \n      # Author moderation info\n      moderationStyle\n      bannedUserIds\n      bannedPersonalUserIds\n      moderatorAssistance\n      groups\n      banned\n      allCommentingDisabled\n    }\n    coauthors {\n      ...UsersMinimumInfo\n    }\n  }\n": typeof types.PostsAuthorsDoc,
    "\n  fragment PostsListBase on Post {\n    ...PostsBase\n    ...PostsAuthors\n    readTimeMinutes\n    rejectedReason\n    customHighlight {\n      _id\n      html\n      plaintextDescription\n    }\n    lastPromotedComment {\n      _id\n      user {\n        ...UsersMinimumInfo\n      }\n    }\n    bestAnswer {\n      ...CommentsList\n    }\n    tags {\n      ...TagBasicInfo\n    }\n    socialPreviewData {\n      _id\n      imageUrl\n    }\n\n    feedId\n    totalDialogueResponseCount\n    unreadDebateResponseCount\n    dialogTooltipPreview\n    disableSidenotes\n  }\n": typeof types.PostsListBaseDoc,
    "\n  fragment PostsListWithoutExcerpt on Post {\n    ...PostsListBase\n    deletedDraft\n    isBookmarked\n    fmCrosspost {\n      isCrosspost\n      hostedHere\n      foreignPostId\n    }\n    bannedUserIds\n  }\n": typeof types.PostsListWithoutExcerptDoc,
    "\n  fragment PostsList on Post {\n    ...PostsListWithoutExcerpt\n    contentsExcerpt {\n      ...RevisionExcerptHighlight\n    }\n  }\n": typeof types.PostsListDoc,
    "\n  fragment PostsListForLinkPreview on Post {\n    ...PostsListWithoutExcerpt\n    contentsExcerpt {\n      _id\n      version\n      wordCount\n      htmlHighlight: htmlExcerpt(maxLength: 1200)\n    }\n  }\n": typeof types.PostsListForLinkPreviewDoc,
    "\n  fragment MarkdownPostsList on Post {\n    ...PostsListBase\n    contents {\n      _id\n      agentMarkdownExcerpt\n    }\n    isBookmarked\n    fmCrosspost {\n      isCrosspost\n      hostedHere\n      foreignPostId\n    }\n  }\n": typeof types.MarkdownPostsListDoc,
    "\n  fragment SunshineCurationPostsList on Post {\n    ...PostsList\n    curationNotices {\n      ...CurationNoticesFragment\n    }\n  }\n": typeof types.SunshineCurationPostsListDoc,
    "\n  fragment SunshineCurationPostsListItem on Post {\n    _id\n    title\n    postedAt\n    baseScore\n    suggestForCuratedUsernames\n    user {\n      _id\n      displayName\n    }\n    curationNotices {\n      _id\n      user {\n        _id\n        displayName\n      }\n    }\n  }\n": typeof types.SunshineCurationPostsListItemDoc,
    "\n  fragment PostsListTag on Post {\n    ...PostsList\n    tagRel(tagId: $tagId) {\n      ...WithVoteTagRel\n    }\n  }\n": typeof types.PostsListTagDoc,
    "\n  fragment PostsListTagWithVotes on Post {\n    ...PostsListWithVotes\n    tagRel(tagId: $tagId) {\n      ...WithVoteTagRel\n    }\n  }\n": typeof types.PostsListTagWithVotesDoc,
    "\n  fragment PostsDetails on Post {\n    ...PostsListBase\n\n    canonicalSource\n    noIndex\n    viewCount\n    socialPreviewData {\n      _id\n      text\n      imageUrl\n    }\n    \n    # Tags\n    tagRelevance\n    \n    # Posts-page display options\n    commentSortOrder\n    sideCommentVisibility\n    \n    # Sequence navigation\n    collectionTitle\n    canonicalPrevPostSlug\n    canonicalNextPostSlug\n    canonicalSequenceId\n    canonicalBookId\n    canonicalSequence {\n      _id\n      title\n    }\n    canonicalBook {\n      _id\n      title\n    }\n    canonicalCollection {\n      _id\n      title\n    }\n\n    # Moderation stuff\n    bannedUserIds\n    moderationStyle\n    \n    # Voting\n    extendedScore\n    afExtendedScore\n    currentUserVote\n    currentUserExtendedVote\n    isBookmarked\n    \n    # RSS metadata\n    feedLink\n    feed {\n      ...RSSFeedMinimumInfo\n    }\n    \n    # Related Questions\n    sourcePostRelations {\n      _id\n      sourcePostId\n      sourcePost {\n        ...PostsListWithVotes\n      }\n      order\n    }\n    targetPostRelations {\n      _id\n      sourcePostId\n      targetPostId\n      targetPost {\n        ...PostsListWithVotes\n      }\n      order\n    }\n    \n    # Events\n    rsvps\n    activateRSVPs\n\n    # Crossposting\n    fmCrosspost {\n      isCrosspost\n      hostedHere\n      foreignPostId\n    }\n  }\n": typeof types.PostsDetailsDoc,
    "\n  fragment PostsExpandedHighlight on Post {\n    _id\n    contents {\n      _id\n      html\n      wordCount\n    }\n  }\n": typeof types.PostsExpandedHighlightDoc,
    "\n  fragment PostsPlaintextDescription on Post {\n    _id\n    contentsExcerpt {\n      _id\n      plaintextDescription\n    }\n  }\n": typeof types.PostsPlaintextDescriptionDoc,
    "\n  fragment PostsRevision on Post {\n    ...PostsDetails\n\n    # Content & Revisions\n    version\n    contents(version: $version) {\n      ...RevisionDisplay\n    }\n    revisions {\n      ...RevisionMetadata\n    }\n  }\n": typeof types.PostsRevisionDoc,
    "\n  fragment PostsWithNavigationBase on Post {\n    ...PostsDetails\n    ...PostSequenceNavigation\n    version\n    reviewWinner {\n      ...ReviewWinnerAll\n    }\n    \n    ...PostPodcastEpisode\n    ...PostNarrationRecording\n\n    glossary {\n      ...JargonTermsPost\n    }\n  }\n": typeof types.PostsWithNavigationBaseDoc,
    "\n  fragment PostsWithNavigationAndRevision on Post {\n    ...PostsWithNavigationBase\n    contentsExcerpt(version: $version) {\n      ...RevisionExcerptDisplay\n      editedAt\n    }\n    pageContent(version: $version) {\n      html\n      sections\n    }\n    revisions {\n      ...RevisionMetadata\n    }\n    customHighlight {\n      ...RevisionDisplay\n    }\n  }\n": typeof types.PostsWithNavigationAndRevisionDoc,
    "\n  fragment PostsWithNavigation on Post {\n    ...PostsWithNavigationBase\n    myEditorAccess\n    contentsExcerpt {\n      ...RevisionExcerptDisplay\n    }\n    pageContent {\n      html\n      sections\n      commentsByBlock\n      highKarmaCommentsByBlock\n    }\n  }\n": typeof types.PostsWithNavigationDoc,
    "\n  fragment PostSequenceNavigation on Post {\n    # Prev/next sequence navigation\n    sequence(sequenceId: $sequenceId) {\n      ...SequencesPageFragment\n    }\n    prevPost(sequenceId: $sequenceId) {\n      ...PostsListWithVotes\n      sequence(sequenceId: $sequenceId, prevOrNext: \"prev\") {\n        _id\n      }\n    }\n    nextPost(sequenceId: $sequenceId) {\n      ...PostsListWithVotes\n      sequence(sequenceId: $sequenceId, prevOrNext: \"next\") {\n        _id\n      }\n    }\n  }\n": typeof types.PostSequenceNavigationDoc,
    "\n  fragment PostsPage on Post {\n    ...PostsDetails\n    version\n    contents {\n      ...RevisionDisplay\n    }\n    myEditorAccess\n  }\n": typeof types.PostsPageDoc,
    "\n  fragment PostsEdit on Post {\n    ...PostsDetails\n    myEditorAccess\n    version\n    coauthorUserIds\n    readTimeMinutesOverride\n    fmCrosspost {\n      isCrosspost\n      hostedHere\n      foreignPostId\n    }\n    hideFromRecentDiscussions\n    hideFromPopularComments\n    moderationGuidelines {\n      ...RevisionEdit\n    }\n    customHighlight {\n      ...RevisionEdit\n    }\n    subforumTagId\n    socialPreviewImageId\n    socialPreview {\n      imageId\n      text\n    }\n    socialPreviewData {\n      _id\n      imageId\n      text\n    }\n    user {\n      ...UsersMinimumInfo\n      moderationStyle\n      bannedUserIds\n      moderatorAssistance\n    }\n    usersSharedWith {\n      ...UsersMinimumInfo\n    }\n    coauthors {\n      ...UsersMinimumInfo\n    }\n    generateDraftJargon\n  }\n": typeof types.PostsEditDoc,
    "\n  fragment PostsEditQueryFragment on Post {\n    ...PostsEdit\n    contents(version: $version) {\n      ...RevisionEdit\n    }\n  }\n": typeof types.PostsEditQueryFragmentDoc,
    "\n  fragment PostsEditMutationFragment on Post {\n    ...PostsEdit\n    contents {\n      ...RevisionEdit\n    }\n    contentsExcerpt {\n      ...RevisionExcerptDisplay\n    }\n  }\n": typeof types.PostsEditMutationFragmentDoc,
    "\n  fragment PostsRevisionsList on Post {\n    _id\n    revisions {\n      ...RevisionMetadata\n    }\n  }\n": typeof types.PostsRevisionsListDoc,
    "\n  fragment PostsRecentDiscussion on Post {\n    ...PostsListWithVotes\n    recentComments(commentsLimit: $commentsLimit, maxAgeHours: $maxAgeHours, af: $af) {\n      ...CommentsList\n    }\n  }\n": typeof types.PostsRecentDiscussionDoc,
    "\n  fragment ShortformRecentDiscussion on Post {\n    ...PostsListWithVotes\n    recentComments(commentsLimit: $commentsLimit, maxAgeHours: $maxAgeHours, af: $af) {\n      ...CommentsListWithTopLevelComment\n    }\n  }\n": typeof types.ShortformRecentDiscussionDoc,
    "\n  fragment UsersBannedFromPostsModerationLog on Post {\n    user {\n      ...UsersMinimumInfo\n    }\n    title\n    slug\n    _id\n    bannedUserIds\n  }\n": typeof types.UsersBannedFromPostsModerationLogDoc,
    "\n  fragment SunshinePostsList on Post {\n    ...PostsListBase\n    ...PostWithReactions\n\n    isBookmarked\n    fmCrosspost {\n      isCrosspost\n      hostedHere\n      foreignPostId\n    }\n    rejectedReason\n    autoFrontpage\n\n    contents {\n      _id\n      html\n    }\n    contentsExcerpt {\n      ...RevisionExcerptDisplay\n    }\n\n    automatedContentEvaluations {\n      ...AutomatedContentEvaluationsFragment\n    }\n\n    moderationGuidelines {\n      _id\n      html\n    }\n\n    user {\n      ...UsersMinimumInfo\n      biography {\n        ...RevisionDisplay\n      }\n      profileImageId\n\n      # Author moderation info\n      moderationStyle\n      bannedUserIds\n      moderatorAssistance\n\n      moderationGuidelines {\n        _id\n        html\n      }\n\n      needsReview\n      moderatorActions {\n        ...ModeratorActionDisplay\n      }\n    }\n\n    frontpageClassification {\n      isFrontpage\n      probability\n    }\n    \n    tagRels {\n      ...TagRelMinimumFragment\n    }\n  }\n": typeof types.SunshinePostsListDoc,
    "\n  fragment WithVotePost on Post {\n    __typename\n    _id\n    currentUserVote\n    currentUserExtendedVote\n    baseScore\n    extendedScore\n    score\n    afBaseScore\n    afExtendedScore\n    voteCount\n  }\n": typeof types.WithVotePostDoc,
    "\n  fragment HighlightWithHash on Post {\n    _id\n    contents {\n      _id\n      htmlHighlightStartingAtHash(hash: $hash)\n    }\n  }\n": typeof types.HighlightWithHashDoc,
    "\n  fragment PostWithDialogueMessage on Post {\n    _id\n    dialogueMessageContents(dialogueMessageId: $dialogueMessageId)\n  }\n": typeof types.PostWithDialogueMessageDoc,
    "\n  fragment PostsBestOfList on Post {\n    ...PostsListWithVotes\n    podcastEpisode {\n      _id\n      title\n      podcast {\n        _id\n        title\n        applePodcastLink\n        spotifyPodcastLink\n      }\n      episodeLink\n      externalEpisodeId\n    }\n    socialPreviewData {\n      _id\n      text\n      imageUrl\n    }\n    firstVideoAttribsForPreview\n  }\n": typeof types.PostsBestOfListDoc,
    "\n  fragment SmallPostLink on Post {\n    _id\n    slug\n    title\n    isEvent\n    groupId\n    af\n    baseScore\n    afBaseScore\n    voteCount\n  }\n": typeof types.SmallPostLinkDoc,
    "\n  fragment SidebarEvent on Post {\n    _id\n    slug\n    title\n    isEvent\n    groupId\n    startTime\n    endTime\n    onlineEvent\n    location\n    cityName\n    group {\n      _id\n      name\n    }\n    contentsExcerpt {\n      _id\n      htmlExcerpt(maxLength: 450)\n    }\n  }\n": typeof types.SidebarEventDoc,
    "\n  fragment PostsRSSFeed on Post {\n    ...PostsDetails\n    contents {\n      ...RevisionDisplay\n    }\n    scoreExceeded2Date\n    scoreExceeded30Date\n    scoreExceeded45Date\n    scoreExceeded75Date\n    scoreExceeded125Date\n    scoreExceeded200Date\n    metaDate\n  }\n": typeof types.PostsRSSFeedDoc,
    "\n  fragment PostsHTML on Post {\n    _id\n    contents {\n      ...RevisionHTML\n    }\n  }\n": typeof types.PostsHTMLDoc,
    "\n  fragment PostsForAutocomplete on Post {\n    _id\n    title\n    userId\n    baseScore\n    extendedScore\n    user {\n      ...UsersMinimumInfo\n    }\n    contents {\n      markdown\n    }\n  }\n": typeof types.PostsForAutocompleteDoc,
    "\n  fragment SuggestAlignmentPost on Post {\n    ...PostsList\n    suggestForAlignmentUsers {\n      _id\n      displayName\n    }\n  }\n": typeof types.SuggestAlignmentPostDoc,
    "\n  fragment ChapterPostSlim on Post {\n    _id\n    title\n    slug\n    isRead\n  }\n": typeof types.ChapterPostSlimDoc,
    "\nfragment AiDigestEmailPost on Post {\n  _id\n  slug\n  title\n  postedAt\n  user {\n    _id\n    displayName\n  }\n  coauthors {\n    _id\n    displayName\n  }\n  socialPreviewData {\n    imageUrl\n  }\n  contentsExcerpt {\n    _id\n    plaintextDescription\n    wordCount\n  }\n}\n": typeof types.AiDigestEmailPostDoc,
    "\n  fragment RejectionAppealsUserInfo on RejectionAppeal {\n    _id\n    createdAt\n    postId\n    commentId\n    conversationId\n    status\n  }\n": typeof types.RejectionAppealsUserInfoDoc,
    "\n  fragment RejectionAppealsModerationInfo on RejectionAppeal {\n    ...RejectionAppealsUserInfo\n    explanation\n    reasonIds\n    post {\n      ...SunshinePostsList\n    }\n    comment {\n      ...SunshineCommentsList\n    }\n    conversation {\n      ...TeamInboxConversation\n    }\n  }\n": typeof types.RejectionAppealsModerationInfoDoc,
    "\n  fragment UnclaimedReportsList on Report {\n    _id\n    userId\n    user {\n      ...UsersMinimumInfo\n    }\n    commentId\n    comment {\n      ...CommentsList\n      post {\n        ...PostsMinimumInfo\n      }\n      tag {\n        ...TagBasicInfo\n      }\n    }\n    postId\n    post {\n      ...PostsList\n    }\n    reportedUser {\n      ...SunshineUsersList\n    }\n    closedAt\n    createdAt\n    claimedUserId\n    claimedUser {\n      _id\n      displayName\n      username\n      slug\n    }\n    link\n    description\n    reportedAsSpam\n    markedAsSpam\n  }\n": typeof types.UnclaimedReportsListDoc,
    "\n  fragment reviewVoteFragment on ReviewVote {\n    _id\n    createdAt\n    userId\n    postId\n    qualitativeScore\n    quadraticScore\n    comment\n    year\n    dummy\n    reactions\n  }\n": typeof types.reviewVoteFragmentDoc,
    "\n  fragment reviewAdminDashboard on ReviewVote {\n    _id\n    createdAt\n    userId\n    user {\n      _id\n      displayName\n      karma\n    }\n  }\n": typeof types.reviewAdminDashboardDoc,
    "\n  fragment ReviewWinnerArtImages on ReviewWinnerArt {\n    _id\n    createdAt\n    postId\n    splashArtImagePrompt\n    splashArtImageUrl\n    midjourneyJobId\n    midjourneyImageIndex\n    upscaledImageUrl\n    activeSplashArtCoordinates {\n      ...SplashArtCoordinatesEdit\n    }\n  }\n": typeof types.ReviewWinnerArtImagesDoc,
    "\n  fragment ReviewWinnerAll on ReviewWinner {\n    _id\n    category\n    curatedOrder\n    postId\n    reviewYear\n    reviewRanking\n    reviewWinnerArt {\n      ...ReviewWinnerArtImages\n    }\n    competitorCount\n  }\n": typeof types.ReviewWinnerAllDoc,
    "\n  fragment ReviewWinnerTopPostsPage on ReviewWinner {\n    _id\n    category\n    curatedOrder\n    reviewYear\n    reviewRanking\n    reviewWinnerArt {\n      splashArtImageUrl\n      activeSplashArtCoordinates {\n        ...SplashArtCoordinatesEdit\n      }\n    }\n  }\n": typeof types.ReviewWinnerTopPostsPageDoc,
    "\n  fragment ReviewWinnerAnnouncement on ReviewWinner {\n    _id\n    category\n    curatedOrder\n    reviewYear\n    reviewRanking\n    competitorCount\n    postId\n    post {\n      _id\n      title\n      slug\n    }\n  }\n": typeof types.ReviewWinnerAnnouncementDoc,
    "\n  fragment RevisionExcerptHighlight on RevisionExcerpt {\n    _id\n    version\n    wordCount\n    htmlHighlight\n  }\n": typeof types.RevisionExcerptHighlightDoc,
    "\n  fragment RevisionExcerptDisplay on RevisionExcerpt {\n    ...RevisionExcerptHighlight\n    plaintextDescription\n  }\n": typeof types.RevisionExcerptDisplayDoc,
    "\n  fragment RevisionDisplay on Revision {\n    _id\n    version\n    html\n    wordCount\n    htmlHighlight\n    plaintextDescription\n  }\n": typeof types.RevisionDisplayDoc,
    "\n  fragment RevisionHTML on Revision {\n    _id\n    html\n  }\n": typeof types.RevisionHTMLDoc,
    "\n  fragment RevisionEdit on Revision {\n    ...RevisionDisplay\n    updateType\n    editedAt\n    userId\n    commitMessage\n    originalContents {\n      type\n      data\n    }\n    markdown\n    ckEditorMarkup\n  }\n": typeof types.RevisionEditDoc,
    "\n  fragment RevisionMetadata on Revision {\n    _id\n    version\n    editedAt\n    commitMessage\n    userId\n    \n    score\n    baseScore\n    extendedScore\n    voteCount\n    currentUserVote\n    currentUserExtendedVote\n  }\n": typeof types.RevisionMetadataDoc,
    "\n  fragment RevisionMetadataWithChangeMetrics on Revision {\n    ...RevisionMetadata\n    changeMetrics\n    user {\n      ...UsersMinimumInfo\n    }\n  }\n": typeof types.RevisionMetadataWithChangeMetricsDoc,
    "\n  fragment RevisionHistoryEntry on Revision {\n    ...RevisionMetadata\n    documentId\n    collectionName\n    changeMetrics\n    legacyData\n    skipAttributions\n    user {\n      ...UsersMinimumInfo\n    }\n  }\n": typeof types.RevisionHistoryEntryDoc,
    "\n  fragment RevisionHistorySummaryEdit on Revision {\n    ...RevisionHistoryEntry\n    summary {\n      ...MultiDocumentMinimumInfo\n      parentTag {\n        _id\n        name\n      }\n      parentLens {\n        _id\n        title\n        tabTitle\n        tabSubtitle\n      }\n    }\n  }\n": typeof types.RevisionHistorySummaryEditDoc,
    "\n  fragment RevisionTagFragment on Revision {\n    ...RevisionHistoryEntry\n    tag {\n      ...TagHistoryFragment\n    }\n    lens {\n      ...MultiDocumentParentDocument\n    }\n  }\n": typeof types.RevisionTagFragmentDoc,
    "\n  fragment RecentDiscussionRevisionTagFragment on Revision {\n    ...RevisionHistoryEntry\n    tag {\n      ...TagRecentDiscussion\n    }\n  }\n": typeof types.RecentDiscussionRevisionTagFragmentDoc,
    "\n  fragment WithVoteRevision on Revision {\n    __typename\n    _id\n    currentUserVote\n    currentUserExtendedVote\n    baseScore\n    extendedScore\n    score\n    voteCount\n  }\n": typeof types.WithVoteRevisionDoc,
    "\n  fragment RSSFeedMinimumInfo on RSSFeed {\n    _id\n    userId\n    user {\n      ...UsersMinimumInfo\n    }\n    createdAt\n    ownedByUser\n    displayFullContent\n    nickname\n    url\n    importAsDraft\n  }\n": typeof types.RSSFeedMinimumInfoDoc,
    "\n  fragment newRSSFeedFragment on RSSFeed {\n    _id\n    userId\n    createdAt\n    ownedByUser\n    displayFullContent\n    nickname\n    url\n    status\n    importAsDraft\n  }\n": typeof types.newRSSFeedFragmentDoc,
    "\n  fragment SequencesPageTitleFragment on Sequence {\n    _id\n    title\n    canonicalCollectionSlug\n    canonicalCollection {\n      _id\n      title\n    }\n  }\n": typeof types.SequencesPageTitleFragmentDoc,
    "\n  fragment SequencesPageFragment on Sequence {\n    ...SequencesPageTitleFragment\n    createdAt\n    userId\n    user {\n      ...UsersMinimumInfo\n    }\n    contents {\n      ...RevisionDisplay\n    }\n    gridImageId\n    bannerImageId\n    canonicalCollectionSlug\n    draft\n    isDeleted\n    hidden\n    hideFromAuthorPage\n    noindex\n    curatedOrder\n    userProfileOrder\n    af\n    postsCount\n    readPostsCount\n  }\n": typeof types.SequencesPageFragmentDoc,
    "\n  fragment SequenceContinueReadingFragment on Sequence {\n    _id\n    title\n    gridImageId\n    canonicalCollectionSlug\n  }\n": typeof types.SequenceContinueReadingFragmentDoc,
    "\n  fragment SequencesPageWithChaptersFragment on Sequence {\n    ...SequencesPageFragment\n    chapters {\n      ...SlimChapter\n    }\n  }\n": typeof types.SequencesPageWithChaptersFragmentDoc,
    "\n  fragment SequencesEdit on Sequence {\n    ...SequencesPageFragment\n    contents { \n      ...RevisionEdit\n    }\n  }\n": typeof types.SequencesEditDoc,
    "\n  fragment SplashArtCoordinates on SplashArtCoordinate {\n    _id\n    reviewWinnerArtId\n    leftXPct\n    leftYPct\n    leftHeightPct\n    leftWidthPct\n    leftFlipped\n    middleXPct\n    middleYPct\n    middleHeightPct\n    middleWidthPct\n    middleFlipped\n    rightXPct\n    rightYPct\n    rightHeightPct\n    rightWidthPct\n    rightFlipped\n  }\n": typeof types.SplashArtCoordinatesDoc,
    "\n  fragment SplashArtCoordinatesEdit on SplashArtCoordinate {\n    ...SplashArtCoordinates\n    createdAt\n  }\n": typeof types.SplashArtCoordinatesEditDoc,
    "\n  fragment SpotlightMinimumInfo on Spotlight {\n    _id\n    documentId\n    documentType\n    spotlightImageId\n    spotlightDarkImageId\n    spotlightSplashImageUrl\n    draft\n    deletedDraft\n    position\n    lastPromotedAt\n    customTitle\n    customSubtitle\n    subtitleUrl\n    headerTitle\n    headerTitleLeftColor\n    headerTitleRightColor\n    duration\n    showAuthor\n    imageFade\n    imageFadeColor\n  }\n": typeof types.SpotlightMinimumInfoDoc,
    "\n  fragment SpotlightHeaderEventSubtitle on Spotlight {\n    ...SpotlightMinimumInfo\n    post {\n      _id\n      slug\n    }\n    sequence {\n      _id\n    }\n    tag {\n      _id\n      slug\n    }\n  }\n": typeof types.SpotlightHeaderEventSubtitleDoc,
    "\n  fragment SpotlightDisplay on Spotlight {\n    ...SpotlightMinimumInfo\n    post {\n      _id\n      slug\n      title\n\n      user {\n        ...UsersMinimumInfo\n      }\n      reviews {\n        _id\n      }\n    }\n    sequence {\n      _id\n      title\n      user {\n        ...UsersMinimumInfo\n      }\n    }\n    tag {\n      _id\n      name\n      slug\n      user {\n        ...UsersMinimumInfo\n      }\n    }\n    description {\n      html\n    }\n  }\n": typeof types.SpotlightDisplayDoc,
    "\n  fragment SpotlightEditQueryFragment on Spotlight {\n    ...SpotlightMinimumInfo\n    description {\n      ...RevisionEdit\n    }\n  }\n": typeof types.SpotlightEditQueryFragmentDoc,
    "\n  fragment SubscriptionState on Subscription {\n    _id\n    userId\n    createdAt\n    state\n    documentId\n    collectionName\n    deleted\n    type\n  }\n": typeof types.SubscriptionStateDoc,
    "\n  fragment MembersOfGroupFragment on Subscription {\n    user {\n      ...UsersMinimumInfo\n    }\n  }\n": typeof types.MembersOfGroupFragmentDoc,
    "\n  fragment TagFlagFragment on TagFlag {\n    _id\n    createdAt\n    name\n    slug\n    order\n    deleted\n    contents { \n      html\n      htmlHighlight\n      plaintextDescription\n    }\n  }\n": typeof types.TagFlagFragmentDoc,
    "\n  fragment TagFlagEditFragment on TagFlag {\n    ...TagFlagFragment\n    contents {\n      ...RevisionEdit\n    }\n  }\n": typeof types.TagFlagEditFragmentDoc,
    "\n  fragment TagRelBasicInfo on TagRel {\n    _id\n    score\n    baseScore\n    extendedScore\n    afBaseScore\n    voteCount\n    tagId\n    postId\n    autoApplied\n  }\n": typeof types.TagRelBasicInfoDoc,
    "\n  fragment TagRelFragment on TagRel {\n    ...TagRelBasicInfo\n    tag {\n      ...TagPreviewFragment\n    }\n    post {\n      ...PostsList\n    }\n    currentUserVote\n    currentUserExtendedVote\n    currentUserCanVote\n  }\n": typeof types.TagRelFragmentDoc,
    "\n  fragment TagRelHistoryFragment on TagRel {\n    ...TagRelBasicInfo\n    createdAt\n    user {\n      ...UsersMinimumInfo\n    }\n    post {\n      ...PostsList\n    }\n  }\n": typeof types.TagRelHistoryFragmentDoc,
    "\n  fragment TagRelCreationFragment on TagRel {\n    ...TagRelBasicInfo\n    tag {\n      ...TagPreviewFragment\n    }\n    post {\n      ...PostsList\n      tagRelevance\n      tagRel(tagId: $tagId) {\n        ...WithVoteTagRel\n      }\n    }\n    currentUserVote\n    currentUserExtendedVote\n  }\n": typeof types.TagRelCreationFragmentDoc,
    "\n  fragment TagRelMinimumFragment on TagRel {\n    ...TagRelBasicInfo\n    tag {\n      ...TagPreviewFragment\n    }\n    currentUserVote\n    currentUserExtendedVote\n    currentUserCanVote\n  }\n": typeof types.TagRelMinimumFragmentDoc,
    "\n  fragment WithVoteTagRel on TagRel {\n    __typename\n    _id\n    score\n    baseScore\n    extendedScore\n    afBaseScore\n    voteCount\n    currentUserVote\n    currentUserExtendedVote\n  }\n": typeof types.WithVoteTagRelDoc,
    "\n  fragment TagBasicInfo on Tag {\n    _id\n    userId\n    name\n    shortName\n    slug\n    core\n    postCount\n    adminOnly\n    canEditUserIds\n    suggestedAsFilter\n    needsReview\n    descriptionTruncationCount\n    createdAt\n    wikiOnly\n    deleted\n    isSubforum\n    noindex\n    isArbitalImport\n    isPlaceholderPage\n\n    baseScore\n    score\n    afBaseScore\n    voteCount\n    currentUserVote\n    currentUserExtendedVote\n  }\n": typeof types.TagBasicInfoDoc,
    "\n  fragment TagDetailsFragment on Tag {\n    ...TagBasicInfo\n    extendedScore\n    afExtendedScore\n    subtitle\n    oldSlugs\n    isRead\n    defaultOrder\n    reviewedByUserId\n    wikiGrade\n    subforumModeratorIds\n    subforumModerators {\n      ...UsersMinimumInfo\n    }\n    moderationGuidelines {\n      _id\n      html\n    }\n    bannerImageId\n    squareImageId\n    lesswrongWikiImportSlug\n    lesswrongWikiImportRevision\n    sequence {\n      ...SequencesPageFragment\n    }\n  }\n": typeof types.TagDetailsFragmentDoc,
    "\n  fragment TagFragment on Tag {\n    ...TagDetailsFragment\n    parentTag {\n      ...TagBasicInfo\n    }\n    subTags {\n      ...TagBasicInfo\n    }\n    description {\n      _id\n      html\n      htmlHighlight\n      plaintextDescription\n      version\n      editedAt\n    }\n    canVoteOnRels\n    authorOnly\n  }\n": typeof types.TagFragmentDoc,
    "\n  fragment TagHistoryFragment on Tag {\n    ...TagFragment\n    textLastUpdatedAt\n    tableOfContents\n    user {\n      ...UsersMinimumInfo\n    }\n    lensesIncludingDeleted {\n      ...MultiDocumentContentDisplay\n    }\n  }\n": typeof types.TagHistoryFragmentDoc,
    "\n  fragment TagCreationHistoryFragment on Tag {\n    ...TagFragment\n    user {\n      ...UsersMinimumInfo\n    }\n    description {\n      html\n    }\n  }\n": typeof types.TagCreationHistoryFragmentDoc,
    "\n  fragment TagRevisionFragment on Tag {\n    ...TagDetailsFragment\n    parentTag {\n      ...TagBasicInfo\n    }\n    subTags {\n      ...TagBasicInfo\n    }\n    isRead\n    description(version: $version) {\n      _id\n      version\n      html\n      htmlHighlight\n      plaintextDescription\n      editedAt\n      \n      user {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n": typeof types.TagRevisionFragmentDoc,
    "\n  fragment TagPreviewFragment on Tag {\n    ...TagBasicInfo\n    isRead\n    parentTag {\n      ...TagBasicInfo\n    }\n    subTags {\n      ...TagBasicInfo\n    }\n    description {\n      _id\n      htmlHighlight\n    }\n    canVoteOnRels\n    authorOnly\n    isArbitalImport\n  }\n": typeof types.TagPreviewFragmentDoc,
    "\n  fragment TagSectionPreviewFragment on Tag {\n    ...TagBasicInfo\n    isRead\n    parentTag {\n      ...TagBasicInfo\n    }\n    subTags {\n      ...TagBasicInfo\n    }\n    description {\n      _id\n      htmlHighlightStartingAtHash(hash: $hash)\n    }\n    canVoteOnRels\n    authorOnly\n  }\n": typeof types.TagSectionPreviewFragmentDoc,
    "\n  fragment TagWithFlagsFragment on Tag {\n    ...TagFragment\n    tagFlagsIds\n    tagFlags {\n      ...TagFlagFragment\n    }\n  }\n": typeof types.TagWithFlagsFragmentDoc,
    "\n  fragment TagWithFlagsAndRevisionFragment on Tag {\n    ...TagRevisionFragment\n    tagFlagsIds\n    tagFlags {\n      ...TagFlagFragment\n    }\n  }\n": typeof types.TagWithFlagsAndRevisionFragmentDoc,
    "\n  fragment ArbitalLinkedPagesFragment on ArbitalLinkedPages {\n    faster {\n      _id\n      name\n      slug\n    }\n    slower {\n      _id\n      name\n      slug\n    }\n    moreTechnical {\n      _id\n      name\n      slug\n    }\n    lessTechnical {\n      _id\n      name\n      slug\n    }\n    requirements {\n      _id\n      name\n      slug\n    }\n    teaches {\n      _id\n      name\n      slug\n    }\n    parents {\n      _id\n      name\n      slug\n    }\n    children {\n      _id\n      name\n      slug\n    }\n  }\n": typeof types.ArbitalLinkedPagesFragmentDoc,
    "\n  fragment TagPageArbitalContentFragment on Tag {\n    lenses {\n      ...MultiDocumentWithContributors\n    }\n    arbitalLinkedPages {\n      ...ArbitalLinkedPagesFragment\n    }\n  }\n": typeof types.TagPageArbitalContentFragmentDoc,
    "\n  fragment TagPageFragment on Tag {\n    ...TagWithFlagsFragment\n    tableOfContents\n    postsDefaultSortOrder\n    subforumIntroPost {\n      ...PostsListWithVotes\n    }\n    subforumWelcomeText {\n      _id\n      html\n    }\n    contributors(limit: $contributorsLimit) {\n      totalCount\n      contributors {\n        user {\n          ...UsersMinimumInfo\n        }\n        contributionScore\n        currentAttributionCharCount\n        numCommits\n        voteCount\n      }\n    }\n    canVoteOnRels\n    authorOnly\n    forceAllowType3Audio\n    textLastUpdatedAt\n  }\n": typeof types.TagPageFragmentDoc,
    "\n  fragment TagPageWithArbitalContentFragment on Tag {\n    ...TagPageFragment\n    ...TagPageArbitalContentFragment\n  }\n": typeof types.TagPageWithArbitalContentFragmentDoc,
    "\n  fragment AllTagsPageFragment on Tag {\n    ...TagWithFlagsFragment\n    tableOfContents\n  }\n": typeof types.AllTagsPageFragmentDoc,
    "\n  fragment TagPageWithRevisionFragment on Tag {\n    ...TagWithFlagsAndRevisionFragment\n    tableOfContents(version: $version)\n    textLastUpdatedAt\n    postsDefaultSortOrder\n    subforumIntroPost {\n      ...PostsListWithVotes\n    }\n    subforumWelcomeText {\n      _id\n      html\n    }\n    contributors(limit: $contributorsLimit, version: $version) {\n      totalCount\n      contributors {\n        user {\n          ...UsersMinimumInfo\n        }\n        contributionScore\n        currentAttributionCharCount\n        numCommits\n        voteCount\n      }\n    }\n    canVoteOnRels\n    authorOnly\n    forceAllowType3Audio\n  }\n": typeof types.TagPageWithRevisionFragmentDoc,
    "\n  fragment TagPageRevisionWithArbitalContentFragment on Tag {\n    ...TagPageWithRevisionFragment\n    ...TagPageArbitalContentFragment\n  }\n": typeof types.TagPageRevisionWithArbitalContentFragmentDoc,
    "\n  fragment TagFullContributorsList on Tag {\n    contributors {\n      totalCount\n      contributors {\n        user {\n          ...UsersMinimumInfo\n        }\n        contributionScore\n        currentAttributionCharCount\n        numCommits\n        voteCount\n      }\n    }\n  }\n": typeof types.TagFullContributorsListDoc,
    "\n  fragment TagEditFragment on Tag {\n    ...TagDetailsFragment\n    isPostType\n    parentTagId\n    parentTag {\n      ...TagBasicInfo\n    }\n    subforumIntroPostId\n    tagFlagsIds\n    postsDefaultSortOrder\n    introSequenceId\n    canVoteOnRels\n    removalResistant\n    authorOnly\n    \n    description {\n      ...RevisionEdit\n    }\n    subforumWelcomeText {\n      ...RevisionEdit\n    }\n    moderationGuidelines {\n      ...RevisionEdit\n    }\n  }\n": typeof types.TagEditFragmentDoc,
    "\n  fragment TagRecentDiscussion on Tag {\n    ...TagFragment\n    lastVisitedAt\n    recentComments(tagCommentsLimit: $tagCommentsLimit, maxAgeHours: $maxAgeHours, af: $af) {\n      ...CommentsList\n    }\n  }\n": typeof types.TagRecentDiscussionDoc,
    "\n  fragment SunshineTagFragment on Tag {\n    ...TagFragment\n    user {\n      ...UsersMinimumInfo\n    }\n  }\n": typeof types.SunshineTagFragmentDoc,
    "\n  fragment ExplorePageTagFragment on Tag {\n    ...TagFragment\n    contributors(limit: $contributorsLimit) {\n      totalCount\n      contributors {\n        user {\n          ...UsersMinimumInfo\n        }\n        contributionScore\n        currentAttributionCharCount\n        numCommits\n        voteCount\n      }\n    }\n    legacyData\n  }\n": typeof types.ExplorePageTagFragmentDoc,
    "\n  fragment ConceptItemFragment on Tag {\n    _id\n    core\n    name\n    slug\n    oldSlugs\n    postCount\n    baseScore\n    description {\n      _id\n      wordCount\n    }\n    wikiOnly\n    isArbitalImport\n    coreTagId\n    maxScore\n    usersWhoLiked {\n      userId\n      displayName\n    }\n  }\n": typeof types.ConceptItemFragmentDoc,
    "\n  fragment TagPageWithArbitalContentAndLensRevisionFragment on Tag {\n    ...TagPageFragment\n    arbitalLinkedPages {\n      ...ArbitalLinkedPagesFragment\n    }\n    lenses(lensSlug: $lensSlug, version: $version) {\n      ...MultiDocumentWithContributorsRevision\n    }\n  }\n": typeof types.TagPageWithArbitalContentAndLensRevisionFragmentDoc,
    "\n  fragment WithVoteTag on Tag {\n    ...TagBasicInfo\n    extendedScore\n    afExtendedScore\n  }\n": typeof types.WithVoteTagDoc,
    "\n  fragment TypoSuggestionsDefaultFragment on TypoSuggestion {\n    _id\n    createdAt\n    documentId\n    collectionName\n    fieldName\n    voteId\n    reactor {\n      ...UsersMinimumInfo\n    }\n    authorId\n    author {\n      ...UsersMinimumInfo\n    }\n    quote\n    llmCanonicalQuote\n    proposedReplacement\n    narrowedQuote\n    narrowedReplacement\n    explanation\n    llmVerdict\n    status\n    resolvedByUserId\n    appliedRevisionId\n    resolvedAt\n  }\n": typeof types.TypoSuggestionsDefaultFragmentDoc,
    "\n  fragment UserMostValuablePostInfo on UserMostValuablePost {\n    _id\n    userId\n    postId\n    deleted\n  }\n": typeof types.UserMostValuablePostInfoDoc,
    "\n  fragment UserRateLimitMutationFragment on UserRateLimit {\n    _id\n    schemaVersion\n    createdAt\n    legacyData\n    userId\n    type\n    intervalUnit\n    intervalLength\n    actionsPerInterval\n    endedAt\n  }\n": typeof types.UserRateLimitMutationFragmentDoc,
    "\n  fragment UserRateLimitDisplay on UserRateLimit {\n    _id\n    user {\n      ...UsersMinimumInfo\n    }\n    userId\n    type\n    actionsPerInterval\n    intervalUnit\n    intervalLength\n    createdAt\n    endedAt\n    liftAtAverageKarma\n    liftAverageKarmaCount\n  }\n": typeof types.UserRateLimitDisplayDoc,
    "\n  fragment UsersMinimumInfo on User {\n    _id\n    slug\n    createdAt\n    username\n    displayName\n    profileImageId\n    karma\n    afKarma\n    deleted\n    isAdmin\n    htmlBioExcerpt: htmlBio(maxLength: 1500)\n    postCount\n    commentCount\n    sequenceCount\n    afPostCount\n    afCommentCount\n    tagRevisionCount\n    reviewedByUserId\n  }\n": typeof types.UsersMinimumInfoDoc,
    "\n  fragment UsersProfile on User {\n    ...UsersMinimumInfo\n    htmlBio\n    coauthoredPostCount\n    fullName\n    previousDisplayName\n    oldSlugs\n    groups\n    biography {\n      ...RevisionDisplay\n    }\n    organizerOfGroupIds\n    website\n    linkedinProfileURL\n    facebookProfileURL\n    blueskyProfileURL\n    twitterProfileURL\n    githubProfileURL\n    afSequenceCount\n    afSequenceDraftCount\n    sequenceDraftCount\n    moderationStyle\n    moderationGuidelines {\n      ...RevisionDisplay\n    }\n    bannedUserIds\n    location\n    googleLocation\n    mapLocation\n    mapLocationSet\n    mapMarkerText\n    htmlMapMarkerText\n    mongoLocation\n    shortformFeedId\n    petrovPressedButtonDate\n    petrovOptOut\n    sortDraftsBy\n    email\n    emails\n    banned\n    deleteContent\n    noindex\n    paymentEmail\n    paymentInfo\n    postingDisabled\n    allCommentingDisabled\n    commentingOnOtherUsersDisabled\n    conversationsDisabled\n    pinnedPostIds\n    hideProfileTopPosts\n    voteReceivedCount\n  }\n": typeof types.UsersProfileDoc,
    "\n  fragment UsersCurrent on User {\n    ...UsersMinimumInfo\n    oldSlugs\n    groups\n    organizerOfGroupIds\n    moderationStyle\n    moderationGuidelines {\n      ...RevisionDisplay\n    }\n    bannedUserIds\n    location\n    googleLocation\n    mapLocation\n    mapLocationSet\n    mapMarkerText\n    mongoLocation\n    shortformFeedId\n    sortDraftsBy\n    email\n    emails\n    banned\n    deleteContent\n    paymentEmail\n    paymentInfo\n    postingDisabled\n    allCommentingDisabled\n    commentingOnOtherUsersDisabled\n    conversationsDisabled\n\n    usernameUnset\n    taggingDashboardCollapsed\n\n    beta\n    acceptedTos\n    pageUrl\n    isReviewed\n    nullifyVotes\n    hideIntercom\n    hailboxOptIn\n    hideNavigationSidebar\n    hideCommunitySection\n    hasContinueReading\n    expandedFrontpageSections {\n      community\n      recommendations\n      quickTakes\n      quickTakesCommunity\n      popularComments\n    }\n    currentFrontpageFilter\n    frontpageSelectedTab\n    frontpageFilterSettings\n    ultraFeedSettings\n    hideFrontpageFilterSettingsDesktop\n    allPostsTimeframe\n    allPostsSorting\n    allPostsFilter\n    allPostsShowLowKarma\n    allPostsIncludeEvents\n    allPostsOpenSettings\n    draftsListSorting\n    draftsListShowArchived\n    draftsListShowShared\n    lastNotificationsCheck\n    hideCommentNotificationFilterSuggestion\n    bannedUserIds\n    bannedPersonalUserIds\n    moderationStyle\n    noKibitz\n    markDownPostEditor\n    hideElicitPredictions\n    hideAFNonMemberInitialWarning\n    commentSorting\n    location\n    googleLocation\n    mongoLocation\n    mapLocation\n    mapLocationSet\n    mapMarkerText\n    htmlMapMarkerText\n    nearbyEventsNotifications\n    nearbyEventsNotificationsLocation\n    nearbyEventsNotificationsRadius\n    nearbyPeopleNotificationThreshold\n    hideFrontpageMap\n    emailSubscribedToCurated\n    emailSubscribedToAiDigest\n    unsubscribeFromAll\n    whenConfirmationEmailSent\n    hideSubscribePoke\n    hideMeetupsPoke\n    hideHomeRHS\n    noCollapseCommentsFrontpage\n    noCollapseCommentsPosts\n    noSingleLineComments\n    justifiedText\n    showCommunityInRecentDiscussion\n    karmaChangeNotifierSettings\n    karmaChangeLastOpened\n    shortformFeedId\n    viewUnreviewedComments\n    recommendationSettings\n    theme\n\n    hasAnyBookmarks\n\n    hiddenPostsMetadata {\n      postId\n    }\n\n    auto_subscribe_to_my_posts\n    auto_subscribe_to_my_comments\n    autoSubscribeAsOrganizer\n    noExpandUnreadCommentsReview\n    hideFrontpageBookAd\n\n    abTestKey\n    abTestOverrides\n\n    sortDraftsBy\n    reactPaletteStyle\n\n    petrovPressedButtonDate\n    petrovLaunchCodeDate\n    petrovOptOut\n    lastUsedTimezone\n\n    acknowledgedNewUserGuidelines\n    notificationSubforumUnread\n    notificationRepliesToMyComments\n    subforumPreferredLayout\n    \n    hideFrontpageBook2020Ad\n\n    showDialoguesList\n    showMyDialogues\n    showMatches\n    showRecommendedPartners\n    hideActiveDialogueUsers\n\n    hideSunshineSidebar\n    postGlossariesPinned\n    generateJargonForDrafts\n    generateJargonForPublishedPosts\n    claudeLinkedAt\n  }\n": typeof types.UsersCurrentDoc,
    "\n  fragment UsersCurrentCommentRateLimit on User {\n    _id\n    rateLimitNextAbleToComment(postId: $postId)\n  }\n": typeof types.UsersCurrentCommentRateLimitDoc,
    "\n  fragment UsersCurrentPostRateLimit on User {\n    _id\n    rateLimitNextAbleToPost(eventForm: $eventForm)\n  }\n": typeof types.UsersCurrentPostRateLimitDoc,
    "\n  fragment UserKarmaChanges on User {\n    _id\n    karmaChanges {\n      totalChange\n      updateFrequency\n      startDate\n      endDate\n      nextBatchDate\n      posts {\n        _id\n        scoreChange\n        postId\n        title\n        slug\n        addedReacts {\n          reactionType\n          userId\n          quote\n        }\n        collectionName\n      }\n      comments {\n        _id\n        scoreChange\n        commentId\n        description\n        postId\n        postTitle\n        postSlug\n        tagSlug\n        tagName\n        tagCommentType\n        addedReacts {\n          reactionType\n          userId\n          quote\n        }\n        collectionName\n      }\n      tagRevisions {\n        _id\n        scoreChange\n        tagId\n        tagSlug\n        tagName\n        addedReacts {\n          reactionType\n          userId\n          quote\n        }\n        collectionName\n      }\n    }\n  }\n": typeof types.UserKarmaChangesDoc,
    "\n  fragment SunshineUsersList on User {\n    ...UsersMinimumInfo\n    karma\n    htmlBio\n    website\n    createdAt\n    email\n    emails\n    mailgunValidation {\n      email\n      status\n      validatedAt\n      httpStatus\n      error\n      isValid\n      risk\n      reason\n      didYouMean\n      isDisposableAddress\n      isRoleAddress\n      sourceUserId\n    }\n    commentCount\n    maxCommentCount\n    postCount\n    maxPostCount\n    shortformFeedId\n    voteCount\n    smallUpvoteCount\n    bigUpvoteCount\n    smallDownvoteCount\n    bigDownvoteCount\n    banned\n    reviewedByUserId\n    reviewedAt\n    signUpReCaptchaRating\n    mapLocation\n    mapMarkerText\n    htmlMapMarkerText\n    needsReview\n    sunshineNotes\n    sunshineFlagged\n    postingDisabled\n    allCommentingDisabled\n    commentingOnOtherUsersDisabled\n    conversationsDisabled\n    votingDisabled\n    snoozedUntilContentCount\n    nullifyVotes\n    deleteContent\n    \n    moderatorActions {\n      ...ModeratorActionDisplay\n    }\n    reviewGroup\n    pendingPostCount\n    pendingCommentCount\n    oldestPendingContentAt\n    usersContactedBeforeReview\n\n    voteReceivedCount\n    smallUpvoteReceivedCount\n    bigUpvoteReceivedCount\n    smallDownvoteReceivedCount\n    bigDownvoteReceivedCount\n\n    recentKarmaInfo\n    lastNotificationsCheck\n    \n    lastRemovedFromReviewQueueAt\n    rejectedContentCount\n    userRateLimits {\n      ...UserRateLimitDisplay\n    }\n  }\n": typeof types.SunshineUsersListDoc,
    "\n  fragment UserAltAccountsFragment on User {\n    ...SunshineUsersList\n    associatedClientIds {\n      clientId\n      firstSeenReferrer\n      firstSeenLandingPage\n      userIds\n    }\n    IPs\n  }\n": typeof types.UserAltAccountsFragmentDoc,
    "\n  fragment UserClientIdsInfo on User {\n    _id\n    slug\n    associatedClientIds {\n      clientId\n      firstSeenReferrer\n      firstSeenLandingPage\n      userIds\n    }\n    altAccountsDetected\n  }\n": typeof types.UserClientIdsInfoDoc,
    "\n  fragment UsersMapEntry on User {\n    _id\n    displayName\n    username\n    fullName\n    slug\n    mapLocationLatLng {\n      lat\n      lng\n    }\n    mapLocationSet\n    htmlMapMarkerText\n  }\n": typeof types.UsersMapEntryDoc,
    "\n  fragment UsersEdit on User {\n    ...UsersProfile\n    ...UsersCurrent\n\n    biography {\n      ...RevisionEdit\n    }\n    # Moderation Guidelines editor information\n    moderationGuidelines {\n      ...RevisionEdit\n    }\n\n    # UI Settings\n    markDownPostEditor\n    hideElicitPredictions\n    hideAFNonMemberInitialWarning\n    hideIntercom\n    hailboxOptIn\n    commentSorting\n    currentFrontpageFilter\n    noCollapseCommentsPosts\n    noCollapseCommentsFrontpage\n    noSingleLineComments\n    justifiedText\n    hideCommunitySection\n    showCommunityInRecentDiscussion\n    beta\n    theme\n    narrationVoiceId\n    narrationNamePronunciation\n\n    # Emails\n    email\n    whenConfirmationEmailSent\n    emailSubscribedToCurated\n    emailSubscribedToAiDigest\n    unsubscribeFromAll\n\n    # Moderation\n    moderatorAssistance\n    collapseModerationGuidelines\n    bannedUserIds\n    bannedPersonalUserIds\n    noKibitz\n\n    # Ban & Purge\n    nullifyVotes\n    deleteContent\n    banned\n\n    # Linked OAuth providers (admin-only)\n    associatedOAuthServices\n\n    # Name\n    username\n    displayName\n    fullName\n\n    # Location\n    mongoLocation\n    googleLocation\n    location\n    \n    # Map Location (public)\n    mapLocation\n    \n    # Privacy settings\n    hideFromPeopleDirectory\n\n    # Admin & Review\n    reviewedByUserId\n\n    # Alignment Forum\n    reviewForAlignmentForumUserId\n    groups\n    afApplicationText\n    afSubmittedApplication\n\n    # Karma Settings\n    karmaChangeLastOpened\n    karmaChangeNotifierSettings\n\n    notificationShortformContent\n    notificationCommentsOnSubscribedPost\n    notificationRepliesToMyComments\n    commentNotificationFilter\n    notificationRepliesToSubscribedComments\n    notificationSubscribedUserPost\n    notificationSubscribedUserComment\n    notificationSubscribedTagPost\n    notificationSubscribedSequencePost\n    notificationPostsInGroups\n    notificationPrivateMessage\n    notificationSharedWithMe\n    notificationAlignmentSubmissionApproved\n    notificationEventInRadius\n    notificationRSVPs\n    notificationCommentsOnDraft\n    notificationPostsNominatedReview\n    notificationGroupAdministration\n    notificationSubforumUnread\n    notificationNewMention\n    notificationTypoSuggestions\n    notificationNewDialogueChecks\n    notificationYourTurnMatchForm\n    notificationDialogueMessages\n    notificationPublishedDialogueMessages\n\n    hideFrontpageMap\n    hideTaggingProgressBar\n    hideFrontpageBookAd\n    hideFrontpageBook2020Ad\n\n    deleted\n    permanentDeletionRequestedAt\n\n    twitterProfileURLAdmin\n  }\n": typeof types.UsersEditDoc,
    "\n  fragment UsersWithReviewInfo on User {\n    ...UsersMinimumInfo\n    reviewVoteCount\n    email\n  }\n": typeof types.UsersWithReviewInfoDoc,
    "\n  fragment UsersProfileEdit on User {\n    _id\n    slug\n    displayName\n    profileImageId\n    biography {\n      ...RevisionEdit\n    }\n    organizerOfGroupIds\n    organizerOfGroups {\n      ...localGroupsBase\n    }\n    programParticipation\n    mapLocation\n    website\n    linkedinProfileURL\n    facebookProfileURL\n    blueskyProfileURL\n    twitterProfileURL\n    githubProfileURL\n  }\n": typeof types.UsersProfileEditDoc,
    "\n  fragment UsersCrosspostInfo on User {\n    _id\n    username\n    slug\n    fmCrosspostUserId\n  }\n": typeof types.UsersCrosspostInfoDoc,
    "\n  fragment SuggestAlignmentUser on User {\n    ...UsersMinimumInfo\n    afKarma\n    afPostCount\n    afCommentCount\n    reviewForAlignmentForumUserId\n    groups\n    afApplicationText\n    afSubmittedApplication\n  }\n": typeof types.SuggestAlignmentUserDoc,
    "\n  fragment UsersMergeSearchResult on User {\n    ...UsersMinimumInfo\n    email\n    emails\n    associatedOAuthServices\n  }\n": typeof types.UsersMergeSearchResultDoc,
    "\n  fragment TagRelVotes on Vote {\n    _id\n    userId\n    voteType\n    power\n    documentId\n    votedAt\n    isUnvote\n    tagRel {\n      ...WithVoteTagRel\n    }\n  }\n": typeof types.TagRelVotesDoc,
    "\n  fragment TagVotingActivity on Vote {\n    ...TagRelVotes\n    tagRel {\n      ...TagRelFragment\n    }\n  }\n": typeof types.TagVotingActivityDoc,
    "\n  fragment UserVotes on Vote {\n    _id\n    userId\n    voteType\n    power\n    cancelled\n    documentId\n    votedAt\n    isUnvote\n    collectionName\n  }\n": typeof types.UserVotesDoc,
    "\n  fragment UserVotesWithDocument on Vote {\n    ...UserVotes\n    comment {\n      ...CommentsListWithParentMetadata\n    }\n    post {\n      ...PostsListWithVotes\n    }\n  }\n": typeof types.UserVotesWithDocumentDoc,
    "\n  query getCurrentUser {\n    currentUser {\n      ...UsersCurrent\n    }\n  }\n": typeof types.getCurrentUserDocument,
    "\n  mutation createLWEventwithNewEvents($data: CreateLWEventDataInput!) {\n    createLWEvent(data: $data) {\n      data {\n        ...newEventFragment\n      }\n    }\n  }\n": typeof types.createLWEventwithNewEventsDocument,
    "\n    query Lightcone2024FundraiserStripeAmounts {\n      Lightcone2024FundraiserStripeAmounts\n    }\n  ": typeof types.Lightcone2024FundraiserStripeAmountsDocument,
    "\n    query Lightcone2025FundraiserAirtableAmounts {\n      Lightcone2025FundraiserAirtableAmounts\n    }\n  ": typeof types.Lightcone2025FundraiserAirtableAmountsDocument,
    "\n  fragment FeedPostFragment on FeedPost {\n    _id\n    postMetaInfo\n    post {\n      ...UltraFeedPost\n    }\n  }\n": typeof types.FeedPostFragmentDoc,
    "\n  fragment FeedCommentThreadFragment on FeedCommentThread {\n    _id\n    commentMetaInfos\n    postSources\n    postMetaInfo\n    post {\n      ...UltraFeedPost\n    }\n    comments {\n      ...UltraFeedComment\n    }\n  }\n": typeof types.FeedCommentThreadFragmentDoc,
    "\n  fragment FeedSpotlightFragment on FeedSpotlightItem {\n    _id\n    spotlight {\n      ...SpotlightDisplay\n    }\n    post {\n      ...UltraFeedPost\n    }\n    spotlightMetaInfo {\n      sources\n      servedEventId\n      rankingMetadata\n    }\n  }\n": typeof types.FeedSpotlightFragmentDoc,
    "\n  fragment FeedSubscriptionSuggestionsFragment on FeedSubscriptionSuggestions {\n    _id\n    suggestedUsers {\n      ...UsersMinimumInfo\n    }\n  }\n": typeof types.FeedSubscriptionSuggestionsFragmentDoc,
    "\n  fragment FeedMarkerFragment on FeedMarker {\n    _id\n    markerType\n    timestamp\n  }\n": typeof types.FeedMarkerFragmentDoc,
    "\n  query multiPostsForAutocompleteQuery($input: MultiPostInput) {\n    posts(input: $input) {\n      results {\n        ...PostsForAutocomplete\n      }\n    }\n  }\n": typeof types.multiPostsForAutocompleteQueryDocument,
    "\n  query multiCommentsForAutocompleteQuery($input: MultiCommentInput) {\n    comments(input: $input) {\n      results {\n        ...CommentsForAutocomplete\n      }\n    }\n  }\n": typeof types.multiCommentsForAutocompleteQueryDocument,
    "\n  query multiCommentsForAutocompleteWithParentsQuery($input: MultiCommentInput) {\n    comments(input: $input) {\n      results {\n        ...CommentsForAutocompleteWithParents\n      }\n    }\n  }\n": typeof types.multiCommentsForAutocompleteWithParentsQueryDocument,
    "\n  query AiDigestEmailPosts($postIds: [String!]) {\n    posts(\n      selector: { default: { exactPostIds: $postIds } }\n      limit: 20\n      enableTotal: false\n    ) {\n      results {\n        ...AiDigestEmailPost\n      }\n    }\n  }\n\n": typeof types.AiDigestEmailPostsDocument,
    "\n  query AiDigestEmailComments($commentIds: [String!]) {\n    comments(\n      selector: { default: { commentIds: $commentIds } }\n      limit: 20\n      enableTotal: false\n    ) {\n      results {\n        ...AiDigestEmailComment\n      }\n    }\n  }\n\n": typeof types.AiDigestEmailCommentsDocument,
    "\n  query EmailComment2($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentsListWithParentMetadata\n      }\n    }\n  }\n": typeof types.EmailComment2Document,
    "\n  query EmailComment1($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagPreviewFragment\n      }\n    }\n  }\n": typeof types.EmailComment1Document,
    "\n  query EmailComment($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n": typeof types.EmailCommentDocument,
    "\n    query EmailFooterRecommendationsQuery($count: Int, $algorithm: JSON) {\n      Recommendations(count: $count, algorithm: $algorithm) {\n        ...PostsListWithVotesAndSequence\n      }\n    }\n  ": typeof types.EmailFooterRecommendationsQueryDocument,
    "\n  query EmailUsernameByID($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n": typeof types.EmailUsernameByIDDocument,
    "\n  query EventUpdatedEmail($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsBase\n      }\n    }\n  }\n": typeof types.EventUpdatedEmailDocument,
    "\n  query NewDialogueMessagesEmail1($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n": typeof types.NewDialogueMessagesEmail1Document,
    "\n  query NewDialogueMessagesEmail($documentId: String, $version: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsRevision\n      }\n    }\n  }\n": typeof types.NewDialogueMessagesEmailDocument,
    "\n  query PostNominatedEmail($documentId: String, $version: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsRevision\n      }\n    }\n  }\n": typeof types.PostNominatedEmailDocument,
    "\n  query multiPostPostsEmailQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean, $version: String) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsRevision\n        ...PostPodcastEpisode\n      }\n      totalCount\n    }\n  }\n": typeof types.multiPostPostsEmailQueryDocument,
    "\n  query PostMetadata($postId: String) {\n    post(selector: { _id: $postId }) {\n      result {\n        _id\n        title\n        slug\n        isEvent\n        groupId\n        canonicalSource\n        socialPreviewData {\n          _id\n          imageUrl\n          text\n        }\n        customHighlight {\n          plaintextDescription\n        }\n        contentsExcerpt {\n          _id\n          plaintextDescription\n        }\n        user {\n          _id\n          displayName\n        }\n        coauthors {\n          _id\n          displayName\n        }\n        coauthorUserIds\n        shortform\n        noIndex\n        rejected\n        baseScore\n        createdAt\n      }\n    }\n  }\n": typeof types.PostMetadataDocument,
    "\n  query SequenceMetadata($sequenceId: String) {\n    sequence(selector: { _id: $sequenceId }) {\n      result {\n        _id\n        title\n        bannerImageId\n        gridImageId\n        noindex\n        contents {\n          plaintextDescription\n        }\n      }\n    }\n  }\n": typeof types.SequenceMetadataDocument,
    "\n  query CommentPermalinkMetadata($commentId: String) {\n    comment(selector: { _id: $commentId }) {\n      result {\n        _id\n        postId\n        user {\n          displayName\n        }\n        contents {\n          plaintextMainText\n        }\n        deleted\n      }\n    }\n  }\n": typeof types.CommentPermalinkMetadataDocument,
    "\n  query TagMetadata($tagSlug: String) {\n    tags(selector: { tagBySlug: { slug: $tagSlug } }) {\n      results {\n        _id\n        name\n        slug\n        noindex\n        description {\n          _id\n          plaintextDescription\n        }\n      }\n    }\n  }\n": typeof types.TagMetadataDocument,
    "\n  query UserMetadata($slug: String) {\n    users(selector: { usersProfile: { slug: $slug } }) {\n      results {\n        _id\n        displayName\n        username\n        slug\n        profileImageId\n        postCount\n        commentCount\n        karma\n        noindex\n      }\n    }\n  }\n": typeof types.UserMetadataDocument,
    "\n  query singleDraftPostForLLMQuery($input: SinglePostInput, $version: String) {\n    post(input: $input) {\n      result {\n        ...PostsEditQueryFragment\n      }\n    }\n  }\n": typeof types.singleDraftPostForLLMQueryDocument,
    "\n  query singlePublishedPostForLLMQuery($input: SinglePostInput) {\n    post(input: $input) {\n      result {\n        ...PostsPage\n      }\n    }\n  }\n": typeof types.singlePublishedPostForLLMQueryDocument,
    "\n  query multiPostsForLLMQuery($input: MultiPostInput) {\n    posts(input: $input) {\n      results {\n        ...PostsPage\n      }\n    }\n  }\n": typeof types.multiPostsForLLMQueryDocument,
    "\n      query GetReviewWinners {\n        GetAllReviewWinners {\n          ...PostsTopItemInfo\n        }\n      }\n    ": typeof types.GetReviewWinnersDocument,
    "\n  query postWithMarkdownForCoverImage($input: SinglePostInput) {\n    post(input: $input) {\n      result {\n        _id\n        title\n        contents {\n          markdown\n        }\n      }\n    }\n  }\n": typeof types.postWithMarkdownForCoverImageDocument,
    "\n  query postsWithMarkdownForCoverImage($input: MultiPostInput) {\n    posts(input: $input) {\n      results {\n        _id\n        title\n        contents {\n          markdown\n        }\n      }\n    }\n  }\n": typeof types.postsWithMarkdownForCoverImageDocument,
    "\n  query DisplaySpotlightQuery {\n    currentSpotlight {\n      ...SpotlightDisplay\n    }\n  }\n": typeof types.DisplaySpotlightQueryDocument,
    "\n  query CommentsForEmbeddings($selector: CommentSelector) {\n    comments(selector: $selector) {\n      results {\n        _id\n        postedAt\n        contents {\n          _id\n          html\n        }\n        user {\n          _id\n          displayName\n          username\n          fullName\n        }\n        post {\n          _id\n          title\n        }\n      }\n    }\n  }\n": typeof types.CommentsForEmbeddingsDocument,
};
const fragmentSources = {
  "UserProfilePost": "fragment UserProfilePost on Post{...PostsMinimumInfo baseScore postedAt hideAuthor user{_id displayName}coauthors{_id displayName}contentsExcerpt{_id plaintextDescription}}",
  "ProfileTopPost": "fragment ProfileTopPost on Post{...PostsMinimumInfo baseScore postedAt socialPreviewData{imageUrl}contentsExcerpt{_id plaintextDescription}}",
  "PostPreload": "fragment PostPreload on Post{...PostsListWithVotes}",
  "SequencePreload": "fragment SequencePreload on Sequence{...SequencesPageFragment}",
  "SequenceSummaryFragment": "fragment SequenceSummaryFragment on Sequence{_id title postsCount canonicalCollectionSlug user{...UsersMinimumInfo}contents{htmlHighlight wordCount}}",
  "AiDigestIssuesList": "fragment AiDigestIssuesList on AiDigestIssue{_id subject createdAt trigger countsTowardHistory}",
  "AiDigestIssuesContent": "fragment AiDigestIssuesContent on AiDigestIssue{...AiDigestIssuesList spec}",
  "AutomatedContentEvaluationsFragment": "fragment AutomatedContentEvaluationsFragment on AutomatedContentEvaluation{_id score sentenceScores{sentence score}aiChoice aiReasoning aiCoT pangramApiVersion pangramScore pangramFractionAi pangramFractionAiAssisted pangramFractionHuman pangramMaxScore pangramPrediction pangramWindowScores{text score startIndex endIndex label confidence wordCount}}",
  "BookmarksMinimumInfoFragment": "fragment BookmarksMinimumInfoFragment on Bookmark{_id active}",
  "BookmarksWithDocumentFragment": "fragment BookmarksWithDocumentFragment on Bookmark{...BookmarksMinimumInfoFragment post{...PostsListWithVotes}}",
  "BookmarksWithCommentFragment": "fragment BookmarksWithCommentFragment on Bookmark{...BookmarksMinimumInfoFragment comment{...CommentsListWithParentMetadata}}",
  "BookmarksFeedItemFragment": "fragment BookmarksFeedItemFragment on Bookmark{...BookmarksMinimumInfoFragment collectionName lastUpdated post{...UltraFeedPost}comment{...UltraFeedComment}}",
  "BookPageFragment": "fragment BookPageFragment on Book{_id createdAt title number subtitle tocTitle contents{...RevisionDisplay}sequenceIds sequences{...SequencesPageWithChaptersFragment}postIds posts{...PostsListWithVotes}collectionId displaySequencesAsGrid hideProgressBar showChapters}",
  "BookEdit": "fragment BookEdit on Book{...BookPageFragment contents{...RevisionEdit}}",
  "ChaptersFragment": "fragment ChaptersFragment on Chapter{_id createdAt title subtitle contents{...RevisionDisplay}number sequenceId postIds posts{...PostsListWithVotes}}",
  "SlimChapter": "fragment SlimChapter on Chapter{_id createdAt title subtitle contents{...RevisionDisplay}number sequenceId postIds posts{...ChapterPostSlim}}",
  "ChaptersEdit": "fragment ChaptersEdit on Chapter{...ChaptersFragment contents{...RevisionEdit}}",
  "CkEditorUserSessionInfo": "fragment CkEditorUserSessionInfo on CkEditorUserSession{_id userId documentId endedAt endedBy}",
  "ModeratorClientIDInfo": "fragment ModeratorClientIDInfo on ClientId{_id clientId createdAt firstSeenReferrer firstSeenLandingPage users{...UsersMinimumInfo}}",
  "CollectionContinueReadingFragment": "fragment CollectionContinueReadingFragment on Collection{_id title slug gridImageId}",
  "CollectionsPageFragment": "fragment CollectionsPageFragment on Collection{_id createdAt slug userId user{...UsersMinimumInfo}title contents{...RevisionDisplay}firstPageLink gridImageId books{...BookPageFragment}hideStartReadingButton noindex}",
  "CollectionsEditFragment": "fragment CollectionsEditFragment on Collection{...CollectionsPageFragment contents{...RevisionEdit}}",
  "CommentsListBase": "fragment CommentsListBase on Comment{_id postId tagId tag{_id slug}relevantTagIds relevantTags{...TagBasicInfo}tagCommentType parentCommentId topLevelCommentId descendentCount title postedAt lastEditedAt repliesBlockedUntil userId draft deleted deletedPublic deletedByUserId deletedReason hideAuthor authorIsUnreviewed user{...UsersMinimumInfo}llmRunId currentUserVote currentUserExtendedVote isBookmarked baseScore extendedScore score voteCount af afDate moveToAlignmentUserId afBaseScore afExtendedScore suggestForAlignmentUserIds reviewForAlignmentUserId needsReview answer parentAnswerId retracted postVersion reviewedByUserId shortform shortformFrontpage lastSubthreadActivity moderatorHat hideModeratorHat nominatedForReview reviewingForReview promoted promotedByUser{...UsersMinimumInfo}directChildrenCount votingSystem isPinnedOnProfile debateResponse rejected rejectedReason originalDialogueId}",
  "CommentsList": "fragment CommentsList on Comment{...CommentsListBase contents{_id html plaintextMainText(maxLength:160)wordCount}}",
  "CommentsListWithTopLevelComment": "fragment CommentsListWithTopLevelComment on Comment{...CommentsList topLevelComment{...CommentsList}}",
  "UltraFeedCommentContents": "fragment UltraFeedCommentContents on Revision{_id htmlFeedExcerpt plaintextMainText(maxLength:160)wordCount}",
  "CommentsListWithFeedExcerpt": "fragment CommentsListWithFeedExcerpt on Comment{...CommentsList contents{...UltraFeedCommentContents}}",
  "UltraFeedComment": "fragment UltraFeedComment on Comment{...CommentsListBase contents{...UltraFeedCommentContents}post{...UltraFeedPost}}",
  "ShortformComments": "fragment ShortformComments on Comment{...CommentsList post{...PostsMinimumInfo}}",
  "FrontpageShortformComments": "fragment FrontpageShortformComments on Comment{...ShortformComments contents{multiLinePreview:plaintextMainText(maxLength:500)}latestChildren{_id postedAt user{_id displayName}}}",
  "DraftComments": "fragment DraftComments on Comment{...CommentsList post{...PostsMinimumInfo}parentComment{_id user{...UsersMinimumInfo}}}",
  "CommentWithRepliesFragment": "fragment CommentWithRepliesFragment on Comment{...CommentsList lastSubthreadActivity latestChildren{...CommentsList}tag{...TagBasicInfo}post{...PostsBase}}",
  "CommentEdit": "fragment CommentEdit on Comment{...CommentsList relevantTagIds contents{...RevisionEdit}}",
  "DeletedCommentsMetaData": "fragment DeletedCommentsMetaData on Comment{_id deleted deletedDate deletedByUser{_id displayName}deletedReason deletedPublic}",
  "CommentsListWithParentMetadata": "fragment CommentsListWithParentMetadata on Comment{...CommentsList post{...PostsMinimumInfo isRead}tag{...TagBasicInfo}}",
  "SunshineCommentsList": "fragment SunshineCommentsList on Comment{...CommentsListWithParentMetadata automatedContentEvaluations{...AutomatedContentEvaluationsFragment}}",
  "WithVoteComment": "fragment WithVoteComment on Comment{__typename _id currentUserVote currentUserExtendedVote baseScore extendedScore score afBaseScore afExtendedScore voteCount}",
  "CommentsForAutocomplete": "fragment CommentsForAutocomplete on Comment{_id postId baseScore extendedScore createdAt user{...UsersMinimumInfo}contents{markdown}post{...PostsForAutocomplete}}",
  "CommentsForAutocompleteWithParents": "fragment CommentsForAutocompleteWithParents on Comment{...CommentsForAutocomplete parentComment{...CommentsForAutocomplete parentComment{...CommentsForAutocomplete parentComment{...CommentsForAutocomplete parentComment{...CommentsForAutocomplete parentComment{...CommentsForAutocomplete parentComment{...CommentsForAutocomplete parentComment{...CommentsForAutocomplete parentComment{...CommentsForAutocomplete parentComment{...CommentsForAutocomplete parentComment{...CommentsForAutocomplete}}}}}}}}}}}",
  "SuggestAlignmentComment": "fragment SuggestAlignmentComment on Comment{...CommentsList post{...PostsMinimumInfo}suggestForAlignmentUserIds suggestForAlignmentUsers{_id displayName}}",
  "CommentsMarkdownFragment": "fragment CommentsMarkdownFragment on Comment{_id postId parentCommentId postedAt baseScore voteCount votingSystem extendedScore user{_id slug displayName}contents{agentMarkdown plaintextMainText}}",
  "AiDigestEmailComment": "fragment AiDigestEmailComment on Comment{_id postedAt parentCommentId shortform tagCommentType contents{plaintextMainText}user{_id displayName}post{_id slug title}tag{_id slug name}}",
  "ConversationsMinimumInfo": "fragment ConversationsMinimumInfo on Conversation{_id createdAt latestActivity title participantIds archivedByIds messageCount moderator}",
  "ConversationsList": "fragment ConversationsList on Conversation{...ConversationsMinimumInfo participants{...UsersMinimumInfo}latestMessage{...messageListFragment}}",
  "ConversationsListWithReadStatus": "fragment ConversationsListWithReadStatus on Conversation{...ConversationsList hasUnreadMessages}",
  "TeamInboxConversation": "fragment TeamInboxConversation on Conversation{...ConversationsList awaitingModeratorReply moderatorReplyWaitingSince nonStaffParticipants{...SunshineUsersList}}",
  "DoneTeamInboxConversation": "fragment DoneTeamInboxConversation on Conversation{...TeamInboxConversation rejectionAppeal{...RejectionAppealsModerationInfo}}",
  "CurationNoticesFragment": "fragment CurationNoticesFragment on CurationNotice{_id createdAt userId user{...UsersMinimumInfo}commentId comment{...CommentsList}postId post{...PostsMinimumInfo}deleted contents{...RevisionEdit}}",
  "ElicitQuestionFragment": "fragment ElicitQuestionFragment on ElicitQuestion{_id title notes resolution resolvesBy}",
  "FieldChangeFragment": "fragment FieldChangeFragment on FieldChange{_id createdAt userId changeGroup documentId fieldName oldValue newValue}",
  "GoogleServiceAccountSessionAdminInfo": "fragment GoogleServiceAccountSessionAdminInfo on GoogleServiceAccountSession{_id email estimatedExpiry}",
  "JargonTerms": "fragment JargonTerms on JargonTerm{_id postId term contents{...RevisionEdit}humansAndOrAIEdited approved deleted altTerms}",
  "JargonTermsPost": "fragment JargonTermsPost on JargonTerm{_id term humansAndOrAIEdited approved deleted altTerms contents{...RevisionDisplay}}",
  "LlmConversationsFragment": "fragment LlmConversationsFragment on LlmConversation{_id userId title createdAt lastUpdatedAt deleted}",
  "LlmConversationsViewingPageFragment": "fragment LlmConversationsViewingPageFragment on LlmConversation{...LlmConversationsFragment totalCharacterCount user{...UsersMinimumInfo}}",
  "LlmConversationsWithMessagesFragment": "fragment LlmConversationsWithMessagesFragment on LlmConversation{...LlmConversationsFragment messages{...LlmMessagesFragment}}",
  "LlmMessagesFragment": "fragment LlmMessagesFragment on LlmMessage{_id userId conversationId role content createdAt}",
  "LlmRunTranscriptEntryFragment": "fragment LlmRunTranscriptEntryFragment on LlmRunTranscriptEntry{_id type text toolCallId toolName query url title}",
  "LlmRunPageFragment": "fragment LlmRunPageFragment on LlmRun{_id createdAt status modelName post{_id slug title}triggerCommentId replyCommentId systemPrompt contextMessage transcriptEntries{...LlmRunTranscriptEntryFragment}response error}",
  "localGroupsBase": "fragment localGroupsBase on Localgroup{_id createdAt organizerIds organizers{...UsersMinimumInfo}lastActivity name nameInAnotherLanguage isOnline location googleLocation mongoLocation types categories contactInfo facebookLink facebookPageLink meetupLink slackLink website bannerImageId inactive deleted}",
  "localGroupsHomeFragment": "fragment localGroupsHomeFragment on Localgroup{...localGroupsBase contents{...RevisionDisplay}}",
  "localGroupsEdit": "fragment localGroupsEdit on Localgroup{...localGroupsBase contents{...RevisionEdit}}",
  "localGroupsIsOnline": "fragment localGroupsIsOnline on Localgroup{_id name isOnline}",
  "newEventFragment": "fragment newEventFragment on LWEvent{_id createdAt userId name important properties intercom}",
  "lastEventFragment": "fragment lastEventFragment on LWEvent{_id createdAt documentId userId name important properties intercom}",
  "emailHistoryFragment": "fragment emailHistoryFragment on LWEvent{_id createdAt userId name properties}",
  "messageListFragment": "fragment messageListFragment on Message{_id user{...UsersMinimumInfo profileImageId}contents{html plaintextMainText}createdAt conversationId voteCount baseScore score extendedScore currentUserVote currentUserExtendedVote}",
  "WithVoteMessage": "fragment WithVoteMessage on Message{__typename _id score baseScore extendedScore afBaseScore voteCount currentUserVote currentUserExtendedVote}",
  "ModerationTemplateFragment": "fragment ModerationTemplateFragment on ModerationTemplate{_id name collectionName order groupLabel deleted contents{...RevisionEdit}}",
  "ModeratorActionDisplay": "fragment ModeratorActionDisplay on ModeratorAction{_id user{...UsersMinimumInfo}userId type active createdAt endedAt}",
  "MultiDocumentMinimumInfo": "fragment MultiDocumentMinimumInfo on MultiDocument{_id parentDocumentId collectionName fieldName userId slug oldSlugs title tabTitle tabSubtitle preview index deleted createdAt legacyData baseScore extendedScore score afBaseScore afExtendedScore voteCount currentUserVote currentUserExtendedVote}",
  "MultiDocumentContentDisplay": "fragment MultiDocumentContentDisplay on MultiDocument{...MultiDocumentMinimumInfo tableOfContents textLastUpdatedAt contents{...RevisionEdit}}",
  "LensPreviewFragment": "fragment LensPreviewFragment on MultiDocument{...MultiDocumentMinimumInfo contents{_id htmlHighlight}}",
  "SummaryPreviewFragment": "fragment SummaryPreviewFragment on MultiDocument{_id tabTitle contents{_id html}}",
  "MultiDocumentEdit": "fragment MultiDocumentEdit on MultiDocument{...MultiDocumentContentDisplay arbitalLinkedPages{...ArbitalLinkedPagesFragment}summaries{...MultiDocumentContentDisplay}textLastUpdatedAt}",
  "MultiDocumentParentDocument": "fragment MultiDocumentParentDocument on MultiDocument{...MultiDocumentEdit parentTag{...TagHistoryFragment}}",
  "MultiDocumentWithContributors": "fragment MultiDocumentWithContributors on MultiDocument{...MultiDocumentEdit contributors{totalCount contributors{user{...UsersMinimumInfo}currentAttributionCharCount}}}",
  "MultiDocumentRevision": "fragment MultiDocumentRevision on MultiDocument{...MultiDocumentMinimumInfo contents(version:$version){...RevisionEdit}tableOfContents(version:$version)}",
  "MultiDocumentWithContributorsRevision": "fragment MultiDocumentWithContributorsRevision on MultiDocument{...MultiDocumentRevision contributors(version:$version){totalCount contributors{user{...UsersMinimumInfo}currentAttributionCharCount contributionScore}}arbitalLinkedPages{...ArbitalLinkedPagesFragment}textLastUpdatedAt}",
  "WithVoteMultiDocument": "fragment WithVoteMultiDocument on MultiDocument{...MultiDocumentMinimumInfo}",
  "NarrationRecordingAlignmentFragment": "fragment NarrationRecordingAlignmentFragment on NarrationRecordingAlignment{_id timingsUrl}",
  "NarrationRecordingFragment": "fragment NarrationRecordingFragment on NarrationRecording{_id audioUrl durationMs}",
  "NarrationScriptFragment": "fragment NarrationScriptFragment on NarrationScript{_id scriptUrl segments{_id segmentIndex startBlockIndex endBlockIndex characterCount}}",
  "NarrationSegmentAudioFragment": "fragment NarrationSegmentAudioFragment on NarrationSegmentAudio{_id narrationSegmentId audioUrl timingsUrl durationMs}",
  "NotificationsList": "fragment NotificationsList on Notification{_id documentId documentType deleted userId createdAt link message type viewed extraData}",
  "PetrovDayActionInfo": "fragment PetrovDayActionInfo on PetrovDayAction{_id createdAt userId actionType data}",
  "PodcastEpisodeCreateFragment": "fragment PodcastEpisodeCreateFragment on PodcastEpisode{_id schemaVersion createdAt legacyData podcastId title episodeLink externalEpisodeId}",
  "PodcastEpisodeFull": "fragment PodcastEpisodeFull on PodcastEpisode{_id podcastId title episodeLink externalEpisodeId}",
  "PodcastSelect": "fragment PodcastSelect on Podcast{_id title}",
  "PostsMinimumInfo": "fragment PostsMinimumInfo on Post{_id slug title draft shortform af userId coauthorUserIds rejected collabEditorDialogue}",
  "PostsTopItemInfo": "fragment PostsTopItemInfo on Post{...PostsMinimumInfo isRead user{_id displayName}reviewWinner{...ReviewWinnerTopPostsPage}}",
  "PostsBase": "fragment PostsBase on Post{...PostsMinimumInfo url postedAt sticky metaSticky stickyPriority status frontpageDate meta deletedDraft postCategory tagRelevance shareWithUsers sharingSettings linkSharingKey contents_latest commentCount voteCount baseScore unlisted score lastVisitedAt isFuture isRead lastCommentedAt lastCommentPromotedAt canonicalCollectionSlug curatedDate commentsLocked commentsLockedToAccountsCreatedAfter debate question hiddenRelatedQuestion originalPostRelationSourceId userId location googleLocation onlineEvent globalEvent startTime endTime localStartTime localEndTime eventRegistrationLink joinEventLink facebookLink meetupLink website contactInfo isEvent eventImageId eventType types groupId reviewedByUserId suggestForCuratedUserIds suggestForCuratedUsernames reviewForCuratedUserId authorIsUnreviewed afDate suggestForAlignmentUserIds reviewForAlignmentUserId afBaseScore afCommentCount afLastCommentedAt afSticky hideAuthor moderationStyle ignoreRateLimits submitToFrontpage shortform onlyVisibleToLoggedIn onlyVisibleToEstablishedAccounts reviewCount reviewVoteCount positiveReviewVoteCount manifoldReviewMarketId annualReviewMarketProbability annualReviewMarketIsResolved annualReviewMarketYear annualReviewMarketUrl group{_id name organizerIds}rsvpCounts podcastEpisodeId forceAllowType3Audio nominationCount2019 reviewCount2019 votingSystem disableRecommendation}",
  "PostsWithVotes": "fragment PostsWithVotes on Post{...PostsBase currentUserVote currentUserExtendedVote}",
  "PostWithReactions": "fragment PostWithReactions on Post{...PostsWithVotes extendedScore afExtendedScore}",
  "PostPodcastEpisode": "fragment PostPodcastEpisode on Post{podcastEpisode{_id title podcast{_id title applePodcastLink spotifyPodcastLink}episodeLink externalEpisodeId}}",
  "PostNarrationRecording": "fragment PostNarrationRecording on Post{narrationRecording{...NarrationRecordingFragment}}",
  "PostsListWithVotes": "fragment PostsListWithVotes on Post{...PostsList currentUserVote currentUserExtendedVote ...PostPodcastEpisode}",
  "UltraFeedPost": "fragment UltraFeedPost on Post{...PostsListWithVotes ...PostWithReactions}",
  "PostsListWithVotesAndSequence": "fragment PostsListWithVotesAndSequence on Post{...PostsListWithVotes canonicalSequence{...SequencesPageFragment}}",
  "PostsReviewVotingList": "fragment PostsReviewVotingList on Post{...PostsListWithVotes reviewVoteScoreAllKarma reviewVotesAllKarma reviewVoteScoreHighKarma reviewVotesHighKarma reviewVoteScoreAF reviewVotesAF currentUserReviewVote{_id qualitativeScore quadraticScore}}",
  "PostsModerationGuidelines": "fragment PostsModerationGuidelines on Post{...PostsMinimumInfo frontpageDate user{_id displayName moderationStyle}moderationStyle moderationGuidelines{_id html originalContents{type data}}}",
  "PostsAuthors": "fragment PostsAuthors on Post{user{...UsersMinimumInfo profileImageId moderationStyle bannedUserIds bannedPersonalUserIds moderatorAssistance groups banned allCommentingDisabled}coauthors{...UsersMinimumInfo}}",
  "PostsListBase": "fragment PostsListBase on Post{...PostsBase ...PostsAuthors readTimeMinutes rejectedReason customHighlight{_id html plaintextDescription}lastPromotedComment{_id user{...UsersMinimumInfo}}bestAnswer{...CommentsList}tags{...TagBasicInfo}socialPreviewData{_id imageUrl}feedId totalDialogueResponseCount unreadDebateResponseCount dialogTooltipPreview disableSidenotes}",
  "PostsListWithoutExcerpt": "fragment PostsListWithoutExcerpt on Post{...PostsListBase deletedDraft isBookmarked fmCrosspost{isCrosspost hostedHere foreignPostId}bannedUserIds}",
  "PostsList": "fragment PostsList on Post{...PostsListWithoutExcerpt contentsExcerpt{...RevisionExcerptHighlight}}",
  "PostsListForLinkPreview": "fragment PostsListForLinkPreview on Post{...PostsListWithoutExcerpt contentsExcerpt{_id version wordCount htmlHighlight:htmlExcerpt(maxLength:1200)}}",
  "MarkdownPostsList": "fragment MarkdownPostsList on Post{...PostsListBase contents{_id agentMarkdownExcerpt}isBookmarked fmCrosspost{isCrosspost hostedHere foreignPostId}}",
  "SunshineCurationPostsList": "fragment SunshineCurationPostsList on Post{...PostsList curationNotices{...CurationNoticesFragment}}",
  "SunshineCurationPostsListItem": "fragment SunshineCurationPostsListItem on Post{_id title postedAt baseScore suggestForCuratedUsernames user{_id displayName}curationNotices{_id user{_id displayName}}}",
  "PostsListTag": "fragment PostsListTag on Post{...PostsList tagRel(tagId:$tagId){...WithVoteTagRel}}",
  "PostsListTagWithVotes": "fragment PostsListTagWithVotes on Post{...PostsListWithVotes tagRel(tagId:$tagId){...WithVoteTagRel}}",
  "PostsDetails": "fragment PostsDetails on Post{...PostsListBase canonicalSource noIndex viewCount socialPreviewData{_id text imageUrl}tagRelevance commentSortOrder sideCommentVisibility collectionTitle canonicalPrevPostSlug canonicalNextPostSlug canonicalSequenceId canonicalBookId canonicalSequence{_id title}canonicalBook{_id title}canonicalCollection{_id title}bannedUserIds moderationStyle extendedScore afExtendedScore currentUserVote currentUserExtendedVote isBookmarked feedLink feed{...RSSFeedMinimumInfo}sourcePostRelations{_id sourcePostId sourcePost{...PostsListWithVotes}order}targetPostRelations{_id sourcePostId targetPostId targetPost{...PostsListWithVotes}order}rsvps activateRSVPs fmCrosspost{isCrosspost hostedHere foreignPostId}}",
  "PostsExpandedHighlight": "fragment PostsExpandedHighlight on Post{_id contents{_id html wordCount}}",
  "PostsPlaintextDescription": "fragment PostsPlaintextDescription on Post{_id contentsExcerpt{_id plaintextDescription}}",
  "PostsRevision": "fragment PostsRevision on Post{...PostsDetails version contents(version:$version){...RevisionDisplay}revisions{...RevisionMetadata}}",
  "PostsWithNavigationBase": "fragment PostsWithNavigationBase on Post{...PostsDetails ...PostSequenceNavigation version reviewWinner{...ReviewWinnerAll}...PostPodcastEpisode ...PostNarrationRecording glossary{...JargonTermsPost}}",
  "PostsWithNavigationAndRevision": "fragment PostsWithNavigationAndRevision on Post{...PostsWithNavigationBase contentsExcerpt(version:$version){...RevisionExcerptDisplay editedAt}pageContent(version:$version){html sections}revisions{...RevisionMetadata}customHighlight{...RevisionDisplay}}",
  "PostsWithNavigation": "fragment PostsWithNavigation on Post{...PostsWithNavigationBase myEditorAccess contentsExcerpt{...RevisionExcerptDisplay}pageContent{html sections commentsByBlock highKarmaCommentsByBlock}}",
  "PostSequenceNavigation": "fragment PostSequenceNavigation on Post{sequence(sequenceId:$sequenceId){...SequencesPageFragment}prevPost(sequenceId:$sequenceId){...PostsListWithVotes sequence(sequenceId:$sequenceId prevOrNext:\"prev\"){_id}}nextPost(sequenceId:$sequenceId){...PostsListWithVotes sequence(sequenceId:$sequenceId prevOrNext:\"next\"){_id}}}",
  "PostsPage": "fragment PostsPage on Post{...PostsDetails version contents{...RevisionDisplay}myEditorAccess}",
  "PostsEdit": "fragment PostsEdit on Post{...PostsDetails myEditorAccess version coauthorUserIds readTimeMinutesOverride fmCrosspost{isCrosspost hostedHere foreignPostId}hideFromRecentDiscussions hideFromPopularComments moderationGuidelines{...RevisionEdit}customHighlight{...RevisionEdit}subforumTagId socialPreviewImageId socialPreview{imageId text}socialPreviewData{_id imageId text}user{...UsersMinimumInfo moderationStyle bannedUserIds moderatorAssistance}usersSharedWith{...UsersMinimumInfo}coauthors{...UsersMinimumInfo}generateDraftJargon}",
  "PostsEditQueryFragment": "fragment PostsEditQueryFragment on Post{...PostsEdit contents(version:$version){...RevisionEdit}}",
  "PostsEditMutationFragment": "fragment PostsEditMutationFragment on Post{...PostsEdit contents{...RevisionEdit}contentsExcerpt{...RevisionExcerptDisplay}}",
  "PostsRevisionsList": "fragment PostsRevisionsList on Post{_id revisions{...RevisionMetadata}}",
  "PostsRecentDiscussion": "fragment PostsRecentDiscussion on Post{...PostsListWithVotes recentComments(commentsLimit:$commentsLimit maxAgeHours:$maxAgeHours af:$af){...CommentsList}}",
  "ShortformRecentDiscussion": "fragment ShortformRecentDiscussion on Post{...PostsListWithVotes recentComments(commentsLimit:$commentsLimit maxAgeHours:$maxAgeHours af:$af){...CommentsListWithTopLevelComment}}",
  "UsersBannedFromPostsModerationLog": "fragment UsersBannedFromPostsModerationLog on Post{user{...UsersMinimumInfo}title slug _id bannedUserIds}",
  "SunshinePostsList": "fragment SunshinePostsList on Post{...PostsListBase ...PostWithReactions isBookmarked fmCrosspost{isCrosspost hostedHere foreignPostId}rejectedReason autoFrontpage contents{_id html}contentsExcerpt{...RevisionExcerptDisplay}automatedContentEvaluations{...AutomatedContentEvaluationsFragment}moderationGuidelines{_id html}user{...UsersMinimumInfo biography{...RevisionDisplay}profileImageId moderationStyle bannedUserIds moderatorAssistance moderationGuidelines{_id html}needsReview moderatorActions{...ModeratorActionDisplay}}frontpageClassification{isFrontpage probability}tagRels{...TagRelMinimumFragment}}",
  "WithVotePost": "fragment WithVotePost on Post{__typename _id currentUserVote currentUserExtendedVote baseScore extendedScore score afBaseScore afExtendedScore voteCount}",
  "HighlightWithHash": "fragment HighlightWithHash on Post{_id contents{_id htmlHighlightStartingAtHash(hash:$hash)}}",
  "PostWithDialogueMessage": "fragment PostWithDialogueMessage on Post{_id dialogueMessageContents(dialogueMessageId:$dialogueMessageId)}",
  "PostsBestOfList": "fragment PostsBestOfList on Post{...PostsListWithVotes podcastEpisode{_id title podcast{_id title applePodcastLink spotifyPodcastLink}episodeLink externalEpisodeId}socialPreviewData{_id text imageUrl}firstVideoAttribsForPreview}",
  "SmallPostLink": "fragment SmallPostLink on Post{_id slug title isEvent groupId af baseScore afBaseScore voteCount}",
  "SidebarEvent": "fragment SidebarEvent on Post{_id slug title isEvent groupId startTime endTime onlineEvent location cityName group{_id name}contentsExcerpt{_id htmlExcerpt(maxLength:450)}}",
  "PostsRSSFeed": "fragment PostsRSSFeed on Post{...PostsDetails contents{...RevisionDisplay}scoreExceeded2Date scoreExceeded30Date scoreExceeded45Date scoreExceeded75Date scoreExceeded125Date scoreExceeded200Date metaDate}",
  "PostsHTML": "fragment PostsHTML on Post{_id contents{...RevisionHTML}}",
  "PostsForAutocomplete": "fragment PostsForAutocomplete on Post{_id title userId baseScore extendedScore user{...UsersMinimumInfo}contents{markdown}}",
  "SuggestAlignmentPost": "fragment SuggestAlignmentPost on Post{...PostsList suggestForAlignmentUsers{_id displayName}}",
  "ChapterPostSlim": "fragment ChapterPostSlim on Post{_id title slug isRead}",
  "AiDigestEmailPost": "fragment AiDigestEmailPost on Post{_id slug title postedAt user{_id displayName}coauthors{_id displayName}socialPreviewData{imageUrl}contentsExcerpt{_id plaintextDescription wordCount}}",
  "RejectionAppealsUserInfo": "fragment RejectionAppealsUserInfo on RejectionAppeal{_id createdAt postId commentId conversationId status}",
  "RejectionAppealsModerationInfo": "fragment RejectionAppealsModerationInfo on RejectionAppeal{...RejectionAppealsUserInfo explanation reasonIds post{...SunshinePostsList}comment{...SunshineCommentsList}conversation{...TeamInboxConversation}}",
  "UnclaimedReportsList": "fragment UnclaimedReportsList on Report{_id userId user{...UsersMinimumInfo}commentId comment{...CommentsList post{...PostsMinimumInfo}tag{...TagBasicInfo}}postId post{...PostsList}reportedUser{...SunshineUsersList}closedAt createdAt claimedUserId claimedUser{_id displayName username slug}link description reportedAsSpam markedAsSpam}",
  "reviewVoteFragment": "fragment reviewVoteFragment on ReviewVote{_id createdAt userId postId qualitativeScore quadraticScore comment year dummy reactions}",
  "reviewAdminDashboard": "fragment reviewAdminDashboard on ReviewVote{_id createdAt userId user{_id displayName karma}}",
  "ReviewWinnerArtImages": "fragment ReviewWinnerArtImages on ReviewWinnerArt{_id createdAt postId splashArtImagePrompt splashArtImageUrl midjourneyJobId midjourneyImageIndex upscaledImageUrl activeSplashArtCoordinates{...SplashArtCoordinatesEdit}}",
  "ReviewWinnerAll": "fragment ReviewWinnerAll on ReviewWinner{_id category curatedOrder postId reviewYear reviewRanking reviewWinnerArt{...ReviewWinnerArtImages}competitorCount}",
  "ReviewWinnerTopPostsPage": "fragment ReviewWinnerTopPostsPage on ReviewWinner{_id category curatedOrder reviewYear reviewRanking reviewWinnerArt{splashArtImageUrl activeSplashArtCoordinates{...SplashArtCoordinatesEdit}}}",
  "ReviewWinnerAnnouncement": "fragment ReviewWinnerAnnouncement on ReviewWinner{_id category curatedOrder reviewYear reviewRanking competitorCount postId post{_id title slug}}",
  "RevisionExcerptHighlight": "fragment RevisionExcerptHighlight on RevisionExcerpt{_id version wordCount htmlHighlight}",
  "RevisionExcerptDisplay": "fragment RevisionExcerptDisplay on RevisionExcerpt{...RevisionExcerptHighlight plaintextDescription}",
  "RevisionDisplay": "fragment RevisionDisplay on Revision{_id version html wordCount htmlHighlight plaintextDescription}",
  "RevisionHTML": "fragment RevisionHTML on Revision{_id html}",
  "RevisionEdit": "fragment RevisionEdit on Revision{...RevisionDisplay updateType editedAt userId commitMessage originalContents{type data}markdown ckEditorMarkup}",
  "RevisionMetadata": "fragment RevisionMetadata on Revision{_id version editedAt commitMessage userId score baseScore extendedScore voteCount currentUserVote currentUserExtendedVote}",
  "RevisionMetadataWithChangeMetrics": "fragment RevisionMetadataWithChangeMetrics on Revision{...RevisionMetadata changeMetrics user{...UsersMinimumInfo}}",
  "RevisionHistoryEntry": "fragment RevisionHistoryEntry on Revision{...RevisionMetadata documentId collectionName changeMetrics legacyData skipAttributions user{...UsersMinimumInfo}}",
  "RevisionHistorySummaryEdit": "fragment RevisionHistorySummaryEdit on Revision{...RevisionHistoryEntry summary{...MultiDocumentMinimumInfo parentTag{_id name}parentLens{_id title tabTitle tabSubtitle}}}",
  "RevisionTagFragment": "fragment RevisionTagFragment on Revision{...RevisionHistoryEntry tag{...TagHistoryFragment}lens{...MultiDocumentParentDocument}}",
  "RecentDiscussionRevisionTagFragment": "fragment RecentDiscussionRevisionTagFragment on Revision{...RevisionHistoryEntry tag{...TagRecentDiscussion}}",
  "WithVoteRevision": "fragment WithVoteRevision on Revision{__typename _id currentUserVote currentUserExtendedVote baseScore extendedScore score voteCount}",
  "RSSFeedMinimumInfo": "fragment RSSFeedMinimumInfo on RSSFeed{_id userId user{...UsersMinimumInfo}createdAt ownedByUser displayFullContent nickname url importAsDraft}",
  "newRSSFeedFragment": "fragment newRSSFeedFragment on RSSFeed{_id userId createdAt ownedByUser displayFullContent nickname url status importAsDraft}",
  "SequencesPageTitleFragment": "fragment SequencesPageTitleFragment on Sequence{_id title canonicalCollectionSlug canonicalCollection{_id title}}",
  "SequencesPageFragment": "fragment SequencesPageFragment on Sequence{...SequencesPageTitleFragment createdAt userId user{...UsersMinimumInfo}contents{...RevisionDisplay}gridImageId bannerImageId canonicalCollectionSlug draft isDeleted hidden hideFromAuthorPage noindex curatedOrder userProfileOrder af postsCount readPostsCount}",
  "SequenceContinueReadingFragment": "fragment SequenceContinueReadingFragment on Sequence{_id title gridImageId canonicalCollectionSlug}",
  "SequencesPageWithChaptersFragment": "fragment SequencesPageWithChaptersFragment on Sequence{...SequencesPageFragment chapters{...SlimChapter}}",
  "SequencesEdit": "fragment SequencesEdit on Sequence{...SequencesPageFragment contents{...RevisionEdit}}",
  "SplashArtCoordinates": "fragment SplashArtCoordinates on SplashArtCoordinate{_id reviewWinnerArtId leftXPct leftYPct leftHeightPct leftWidthPct leftFlipped middleXPct middleYPct middleHeightPct middleWidthPct middleFlipped rightXPct rightYPct rightHeightPct rightWidthPct rightFlipped}",
  "SplashArtCoordinatesEdit": "fragment SplashArtCoordinatesEdit on SplashArtCoordinate{...SplashArtCoordinates createdAt}",
  "SpotlightMinimumInfo": "fragment SpotlightMinimumInfo on Spotlight{_id documentId documentType spotlightImageId spotlightDarkImageId spotlightSplashImageUrl draft deletedDraft position lastPromotedAt customTitle customSubtitle subtitleUrl headerTitle headerTitleLeftColor headerTitleRightColor duration showAuthor imageFade imageFadeColor}",
  "SpotlightHeaderEventSubtitle": "fragment SpotlightHeaderEventSubtitle on Spotlight{...SpotlightMinimumInfo post{_id slug}sequence{_id}tag{_id slug}}",
  "SpotlightDisplay": "fragment SpotlightDisplay on Spotlight{...SpotlightMinimumInfo post{_id slug title user{...UsersMinimumInfo}reviews{_id}}sequence{_id title user{...UsersMinimumInfo}}tag{_id name slug user{...UsersMinimumInfo}}description{html}}",
  "SpotlightEditQueryFragment": "fragment SpotlightEditQueryFragment on Spotlight{...SpotlightMinimumInfo description{...RevisionEdit}}",
  "SubscriptionState": "fragment SubscriptionState on Subscription{_id userId createdAt state documentId collectionName deleted type}",
  "MembersOfGroupFragment": "fragment MembersOfGroupFragment on Subscription{user{...UsersMinimumInfo}}",
  "TagFlagFragment": "fragment TagFlagFragment on TagFlag{_id createdAt name slug order deleted contents{html htmlHighlight plaintextDescription}}",
  "TagFlagEditFragment": "fragment TagFlagEditFragment on TagFlag{...TagFlagFragment contents{...RevisionEdit}}",
  "TagRelBasicInfo": "fragment TagRelBasicInfo on TagRel{_id score baseScore extendedScore afBaseScore voteCount tagId postId autoApplied}",
  "TagRelFragment": "fragment TagRelFragment on TagRel{...TagRelBasicInfo tag{...TagPreviewFragment}post{...PostsList}currentUserVote currentUserExtendedVote currentUserCanVote}",
  "TagRelHistoryFragment": "fragment TagRelHistoryFragment on TagRel{...TagRelBasicInfo createdAt user{...UsersMinimumInfo}post{...PostsList}}",
  "TagRelCreationFragment": "fragment TagRelCreationFragment on TagRel{...TagRelBasicInfo tag{...TagPreviewFragment}post{...PostsList tagRelevance tagRel(tagId:$tagId){...WithVoteTagRel}}currentUserVote currentUserExtendedVote}",
  "TagRelMinimumFragment": "fragment TagRelMinimumFragment on TagRel{...TagRelBasicInfo tag{...TagPreviewFragment}currentUserVote currentUserExtendedVote currentUserCanVote}",
  "WithVoteTagRel": "fragment WithVoteTagRel on TagRel{__typename _id score baseScore extendedScore afBaseScore voteCount currentUserVote currentUserExtendedVote}",
  "TagBasicInfo": "fragment TagBasicInfo on Tag{_id userId name shortName slug core postCount adminOnly canEditUserIds suggestedAsFilter needsReview descriptionTruncationCount createdAt wikiOnly deleted isSubforum noindex isArbitalImport isPlaceholderPage baseScore score afBaseScore voteCount currentUserVote currentUserExtendedVote}",
  "TagDetailsFragment": "fragment TagDetailsFragment on Tag{...TagBasicInfo extendedScore afExtendedScore subtitle oldSlugs isRead defaultOrder reviewedByUserId wikiGrade subforumModeratorIds subforumModerators{...UsersMinimumInfo}moderationGuidelines{_id html}bannerImageId squareImageId lesswrongWikiImportSlug lesswrongWikiImportRevision sequence{...SequencesPageFragment}}",
  "TagFragment": "fragment TagFragment on Tag{...TagDetailsFragment parentTag{...TagBasicInfo}subTags{...TagBasicInfo}description{_id html htmlHighlight plaintextDescription version editedAt}canVoteOnRels authorOnly}",
  "TagHistoryFragment": "fragment TagHistoryFragment on Tag{...TagFragment textLastUpdatedAt tableOfContents user{...UsersMinimumInfo}lensesIncludingDeleted{...MultiDocumentContentDisplay}}",
  "TagCreationHistoryFragment": "fragment TagCreationHistoryFragment on Tag{...TagFragment user{...UsersMinimumInfo}description{html}}",
  "TagRevisionFragment": "fragment TagRevisionFragment on Tag{...TagDetailsFragment parentTag{...TagBasicInfo}subTags{...TagBasicInfo}isRead description(version:$version){_id version html htmlHighlight plaintextDescription editedAt user{...UsersMinimumInfo}}}",
  "TagPreviewFragment": "fragment TagPreviewFragment on Tag{...TagBasicInfo isRead parentTag{...TagBasicInfo}subTags{...TagBasicInfo}description{_id htmlHighlight}canVoteOnRels authorOnly isArbitalImport}",
  "TagSectionPreviewFragment": "fragment TagSectionPreviewFragment on Tag{...TagBasicInfo isRead parentTag{...TagBasicInfo}subTags{...TagBasicInfo}description{_id htmlHighlightStartingAtHash(hash:$hash)}canVoteOnRels authorOnly}",
  "TagWithFlagsFragment": "fragment TagWithFlagsFragment on Tag{...TagFragment tagFlagsIds tagFlags{...TagFlagFragment}}",
  "TagWithFlagsAndRevisionFragment": "fragment TagWithFlagsAndRevisionFragment on Tag{...TagRevisionFragment tagFlagsIds tagFlags{...TagFlagFragment}}",
  "ArbitalLinkedPagesFragment": "fragment ArbitalLinkedPagesFragment on ArbitalLinkedPages{faster{_id name slug}slower{_id name slug}moreTechnical{_id name slug}lessTechnical{_id name slug}requirements{_id name slug}teaches{_id name slug}parents{_id name slug}children{_id name slug}}",
  "TagPageArbitalContentFragment": "fragment TagPageArbitalContentFragment on Tag{lenses{...MultiDocumentWithContributors}arbitalLinkedPages{...ArbitalLinkedPagesFragment}}",
  "TagPageFragment": "fragment TagPageFragment on Tag{...TagWithFlagsFragment tableOfContents postsDefaultSortOrder subforumIntroPost{...PostsListWithVotes}subforumWelcomeText{_id html}contributors(limit:$contributorsLimit){totalCount contributors{user{...UsersMinimumInfo}contributionScore currentAttributionCharCount numCommits voteCount}}canVoteOnRels authorOnly forceAllowType3Audio textLastUpdatedAt}",
  "TagPageWithArbitalContentFragment": "fragment TagPageWithArbitalContentFragment on Tag{...TagPageFragment ...TagPageArbitalContentFragment}",
  "AllTagsPageFragment": "fragment AllTagsPageFragment on Tag{...TagWithFlagsFragment tableOfContents}",
  "TagPageWithRevisionFragment": "fragment TagPageWithRevisionFragment on Tag{...TagWithFlagsAndRevisionFragment tableOfContents(version:$version)textLastUpdatedAt postsDefaultSortOrder subforumIntroPost{...PostsListWithVotes}subforumWelcomeText{_id html}contributors(limit:$contributorsLimit version:$version){totalCount contributors{user{...UsersMinimumInfo}contributionScore currentAttributionCharCount numCommits voteCount}}canVoteOnRels authorOnly forceAllowType3Audio}",
  "TagPageRevisionWithArbitalContentFragment": "fragment TagPageRevisionWithArbitalContentFragment on Tag{...TagPageWithRevisionFragment ...TagPageArbitalContentFragment}",
  "TagFullContributorsList": "fragment TagFullContributorsList on Tag{contributors{totalCount contributors{user{...UsersMinimumInfo}contributionScore currentAttributionCharCount numCommits voteCount}}}",
  "TagEditFragment": "fragment TagEditFragment on Tag{...TagDetailsFragment isPostType parentTagId parentTag{...TagBasicInfo}subforumIntroPostId tagFlagsIds postsDefaultSortOrder introSequenceId canVoteOnRels removalResistant authorOnly description{...RevisionEdit}subforumWelcomeText{...RevisionEdit}moderationGuidelines{...RevisionEdit}}",
  "TagRecentDiscussion": "fragment TagRecentDiscussion on Tag{...TagFragment lastVisitedAt recentComments(tagCommentsLimit:$tagCommentsLimit maxAgeHours:$maxAgeHours af:$af){...CommentsList}}",
  "SunshineTagFragment": "fragment SunshineTagFragment on Tag{...TagFragment user{...UsersMinimumInfo}}",
  "ExplorePageTagFragment": "fragment ExplorePageTagFragment on Tag{...TagFragment contributors(limit:$contributorsLimit){totalCount contributors{user{...UsersMinimumInfo}contributionScore currentAttributionCharCount numCommits voteCount}}legacyData}",
  "ConceptItemFragment": "fragment ConceptItemFragment on Tag{_id core name slug oldSlugs postCount baseScore description{_id wordCount}wikiOnly isArbitalImport coreTagId maxScore usersWhoLiked{userId displayName}}",
  "TagPageWithArbitalContentAndLensRevisionFragment": "fragment TagPageWithArbitalContentAndLensRevisionFragment on Tag{...TagPageFragment arbitalLinkedPages{...ArbitalLinkedPagesFragment}lenses(lensSlug:$lensSlug version:$version){...MultiDocumentWithContributorsRevision}}",
  "WithVoteTag": "fragment WithVoteTag on Tag{...TagBasicInfo extendedScore afExtendedScore}",
  "TypoSuggestionsDefaultFragment": "fragment TypoSuggestionsDefaultFragment on TypoSuggestion{_id createdAt documentId collectionName fieldName voteId reactor{...UsersMinimumInfo}authorId author{...UsersMinimumInfo}quote llmCanonicalQuote proposedReplacement narrowedQuote narrowedReplacement explanation llmVerdict status resolvedByUserId appliedRevisionId resolvedAt}",
  "UserMostValuablePostInfo": "fragment UserMostValuablePostInfo on UserMostValuablePost{_id userId postId deleted}",
  "UserRateLimitMutationFragment": "fragment UserRateLimitMutationFragment on UserRateLimit{_id schemaVersion createdAt legacyData userId type intervalUnit intervalLength actionsPerInterval endedAt}",
  "UserRateLimitDisplay": "fragment UserRateLimitDisplay on UserRateLimit{_id user{...UsersMinimumInfo}userId type actionsPerInterval intervalUnit intervalLength createdAt endedAt liftAtAverageKarma liftAverageKarmaCount}",
  "UsersMinimumInfo": "fragment UsersMinimumInfo on User{_id slug createdAt username displayName profileImageId karma afKarma deleted isAdmin htmlBioExcerpt:htmlBio(maxLength:1500)postCount commentCount sequenceCount afPostCount afCommentCount tagRevisionCount reviewedByUserId}",
  "UsersProfile": "fragment UsersProfile on User{...UsersMinimumInfo htmlBio coauthoredPostCount fullName previousDisplayName oldSlugs groups biography{...RevisionDisplay}organizerOfGroupIds website linkedinProfileURL facebookProfileURL blueskyProfileURL twitterProfileURL githubProfileURL afSequenceCount afSequenceDraftCount sequenceDraftCount moderationStyle moderationGuidelines{...RevisionDisplay}bannedUserIds location googleLocation mapLocation mapLocationSet mapMarkerText htmlMapMarkerText mongoLocation shortformFeedId petrovPressedButtonDate petrovOptOut sortDraftsBy email emails banned deleteContent noindex paymentEmail paymentInfo postingDisabled allCommentingDisabled commentingOnOtherUsersDisabled conversationsDisabled pinnedPostIds hideProfileTopPosts voteReceivedCount}",
  "UsersCurrent": "fragment UsersCurrent on User{...UsersMinimumInfo oldSlugs groups organizerOfGroupIds moderationStyle moderationGuidelines{...RevisionDisplay}bannedUserIds location googleLocation mapLocation mapLocationSet mapMarkerText mongoLocation shortformFeedId sortDraftsBy email emails banned deleteContent paymentEmail paymentInfo postingDisabled allCommentingDisabled commentingOnOtherUsersDisabled conversationsDisabled usernameUnset taggingDashboardCollapsed beta acceptedTos pageUrl isReviewed nullifyVotes hideIntercom hailboxOptIn hideNavigationSidebar hideCommunitySection hasContinueReading expandedFrontpageSections{community recommendations quickTakes quickTakesCommunity popularComments}currentFrontpageFilter frontpageSelectedTab frontpageFilterSettings ultraFeedSettings hideFrontpageFilterSettingsDesktop allPostsTimeframe allPostsSorting allPostsFilter allPostsShowLowKarma allPostsIncludeEvents allPostsOpenSettings draftsListSorting draftsListShowArchived draftsListShowShared lastNotificationsCheck hideCommentNotificationFilterSuggestion bannedUserIds bannedPersonalUserIds moderationStyle noKibitz markDownPostEditor hideElicitPredictions hideAFNonMemberInitialWarning commentSorting location googleLocation mongoLocation mapLocation mapLocationSet mapMarkerText htmlMapMarkerText nearbyEventsNotifications nearbyEventsNotificationsLocation nearbyEventsNotificationsRadius nearbyPeopleNotificationThreshold hideFrontpageMap emailSubscribedToCurated emailSubscribedToAiDigest unsubscribeFromAll whenConfirmationEmailSent hideSubscribePoke hideMeetupsPoke hideHomeRHS noCollapseCommentsFrontpage noCollapseCommentsPosts noSingleLineComments justifiedText showCommunityInRecentDiscussion karmaChangeNotifierSettings karmaChangeLastOpened shortformFeedId viewUnreviewedComments recommendationSettings theme hasAnyBookmarks hiddenPostsMetadata{postId}auto_subscribe_to_my_posts auto_subscribe_to_my_comments autoSubscribeAsOrganizer noExpandUnreadCommentsReview hideFrontpageBookAd abTestKey abTestOverrides sortDraftsBy reactPaletteStyle petrovPressedButtonDate petrovLaunchCodeDate petrovOptOut lastUsedTimezone acknowledgedNewUserGuidelines notificationSubforumUnread notificationRepliesToMyComments subforumPreferredLayout hideFrontpageBook2020Ad showDialoguesList showMyDialogues showMatches showRecommendedPartners hideActiveDialogueUsers hideSunshineSidebar postGlossariesPinned generateJargonForDrafts generateJargonForPublishedPosts claudeLinkedAt}",
  "UsersCurrentCommentRateLimit": "fragment UsersCurrentCommentRateLimit on User{_id rateLimitNextAbleToComment(postId:$postId)}",
  "UsersCurrentPostRateLimit": "fragment UsersCurrentPostRateLimit on User{_id rateLimitNextAbleToPost(eventForm:$eventForm)}",
  "UserKarmaChanges": "fragment UserKarmaChanges on User{_id karmaChanges{totalChange updateFrequency startDate endDate nextBatchDate posts{_id scoreChange postId title slug addedReacts{reactionType userId quote}collectionName}comments{_id scoreChange commentId description postId postTitle postSlug tagSlug tagName tagCommentType addedReacts{reactionType userId quote}collectionName}tagRevisions{_id scoreChange tagId tagSlug tagName addedReacts{reactionType userId quote}collectionName}}}",
  "SunshineUsersList": "fragment SunshineUsersList on User{...UsersMinimumInfo karma htmlBio website createdAt email emails mailgunValidation{email status validatedAt httpStatus error isValid risk reason didYouMean isDisposableAddress isRoleAddress sourceUserId}commentCount maxCommentCount postCount maxPostCount shortformFeedId voteCount smallUpvoteCount bigUpvoteCount smallDownvoteCount bigDownvoteCount banned reviewedByUserId reviewedAt signUpReCaptchaRating mapLocation mapMarkerText htmlMapMarkerText needsReview sunshineNotes sunshineFlagged postingDisabled allCommentingDisabled commentingOnOtherUsersDisabled conversationsDisabled votingDisabled snoozedUntilContentCount nullifyVotes deleteContent moderatorActions{...ModeratorActionDisplay}reviewGroup pendingPostCount pendingCommentCount oldestPendingContentAt usersContactedBeforeReview voteReceivedCount smallUpvoteReceivedCount bigUpvoteReceivedCount smallDownvoteReceivedCount bigDownvoteReceivedCount recentKarmaInfo lastNotificationsCheck lastRemovedFromReviewQueueAt rejectedContentCount userRateLimits{...UserRateLimitDisplay}}",
  "UserAltAccountsFragment": "fragment UserAltAccountsFragment on User{...SunshineUsersList associatedClientIds{clientId firstSeenReferrer firstSeenLandingPage userIds}IPs}",
  "UserClientIdsInfo": "fragment UserClientIdsInfo on User{_id slug associatedClientIds{clientId firstSeenReferrer firstSeenLandingPage userIds}altAccountsDetected}",
  "UsersMapEntry": "fragment UsersMapEntry on User{_id displayName username fullName slug mapLocationLatLng{lat lng}mapLocationSet htmlMapMarkerText}",
  "UsersEdit": "fragment UsersEdit on User{...UsersProfile ...UsersCurrent biography{...RevisionEdit}moderationGuidelines{...RevisionEdit}markDownPostEditor hideElicitPredictions hideAFNonMemberInitialWarning hideIntercom hailboxOptIn commentSorting currentFrontpageFilter noCollapseCommentsPosts noCollapseCommentsFrontpage noSingleLineComments justifiedText hideCommunitySection showCommunityInRecentDiscussion beta theme narrationVoiceId narrationNamePronunciation email whenConfirmationEmailSent emailSubscribedToCurated emailSubscribedToAiDigest unsubscribeFromAll moderatorAssistance collapseModerationGuidelines bannedUserIds bannedPersonalUserIds noKibitz nullifyVotes deleteContent banned associatedOAuthServices username displayName fullName mongoLocation googleLocation location mapLocation hideFromPeopleDirectory reviewedByUserId reviewForAlignmentForumUserId groups afApplicationText afSubmittedApplication karmaChangeLastOpened karmaChangeNotifierSettings notificationShortformContent notificationCommentsOnSubscribedPost notificationRepliesToMyComments commentNotificationFilter notificationRepliesToSubscribedComments notificationSubscribedUserPost notificationSubscribedUserComment notificationSubscribedTagPost notificationSubscribedSequencePost notificationPostsInGroups notificationPrivateMessage notificationSharedWithMe notificationAlignmentSubmissionApproved notificationEventInRadius notificationRSVPs notificationCommentsOnDraft notificationPostsNominatedReview notificationGroupAdministration notificationSubforumUnread notificationNewMention notificationTypoSuggestions notificationNewDialogueChecks notificationYourTurnMatchForm notificationDialogueMessages notificationPublishedDialogueMessages hideFrontpageMap hideTaggingProgressBar hideFrontpageBookAd hideFrontpageBook2020Ad deleted permanentDeletionRequestedAt twitterProfileURLAdmin}",
  "UsersWithReviewInfo": "fragment UsersWithReviewInfo on User{...UsersMinimumInfo reviewVoteCount email}",
  "UsersProfileEdit": "fragment UsersProfileEdit on User{_id slug displayName profileImageId biography{...RevisionEdit}organizerOfGroupIds organizerOfGroups{...localGroupsBase}programParticipation mapLocation website linkedinProfileURL facebookProfileURL blueskyProfileURL twitterProfileURL githubProfileURL}",
  "UsersCrosspostInfo": "fragment UsersCrosspostInfo on User{_id username slug fmCrosspostUserId}",
  "SuggestAlignmentUser": "fragment SuggestAlignmentUser on User{...UsersMinimumInfo afKarma afPostCount afCommentCount reviewForAlignmentForumUserId groups afApplicationText afSubmittedApplication}",
  "UsersMergeSearchResult": "fragment UsersMergeSearchResult on User{...UsersMinimumInfo email emails associatedOAuthServices}",
  "TagRelVotes": "fragment TagRelVotes on Vote{_id userId voteType power documentId votedAt isUnvote tagRel{...WithVoteTagRel}}",
  "TagVotingActivity": "fragment TagVotingActivity on Vote{...TagRelVotes tagRel{...TagRelFragment}}",
  "UserVotes": "fragment UserVotes on Vote{_id userId voteType power cancelled documentId votedAt isUnvote collectionName}",
  "UserVotesWithDocument": "fragment UserVotesWithDocument on Vote{...UserVotes comment{...CommentsListWithParentMetadata}post{...PostsListWithVotes}}",
  "FeedPostFragment": "fragment FeedPostFragment on FeedPost{_id postMetaInfo post{...UltraFeedPost}}",
  "FeedCommentThreadFragment": "fragment FeedCommentThreadFragment on FeedCommentThread{_id commentMetaInfos postSources postMetaInfo post{...UltraFeedPost}comments{...UltraFeedComment}}",
  "FeedSpotlightFragment": "fragment FeedSpotlightFragment on FeedSpotlightItem{_id spotlight{...SpotlightDisplay}post{...UltraFeedPost}spotlightMetaInfo{sources servedEventId rankingMetadata}}",
  "FeedSubscriptionSuggestionsFragment": "fragment FeedSubscriptionSuggestionsFragment on FeedSubscriptionSuggestions{_id suggestedUsers{...UsersMinimumInfo}}",
  "FeedMarkerFragment": "fragment FeedMarkerFragment on FeedMarker{_id markerType timestamp}"
};

/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = gql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function gql(source: string): unknown;

/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation RunPangramOnText($text: String!, $model: PangramModel) {\n    runPangramOnText(text: $text, model: $model) {\n      analyzedText\n      pangramApiVersion\n      pangramScore\n      pangramMaxScore\n      pangramPrediction\n      pangramWindowScores {\n        text\n        score\n        startIndex\n        endIndex\n      }\n    }\n  }\n"): Documents["\n  mutation RunPangramOnText($text: String!, $model: PangramModel) {\n    runPangramOnText(text: $text, model: $model) {\n      analyzedText\n      pangramApiVersion\n      pangramScore\n      pangramMaxScore\n      pangramPrediction\n      pangramWindowScores {\n        text\n        score\n        startIndex\n        endIndex\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query MarkdownCollectionByDocumentId($documentId: String!) {\n    collection(input: { selector: { documentId: $documentId } }) {\n      result {\n        _id\n        slug\n        title\n        firstPageLink\n        contents {\n          agentMarkdown\n          plaintextDescription\n        }\n        books {\n          _id\n          title\n          number\n          postIds\n          sequenceIds\n          sequences {\n            _id\n            title\n          }\n        }\n      }\n    }\n  }\n"): Documents["\n  query MarkdownCollectionByDocumentId($documentId: String!) {\n    collection(input: { selector: { documentId: $documentId } }) {\n      result {\n        _id\n        slug\n        title\n        firstPageLink\n        contents {\n          agentMarkdown\n          plaintextDescription\n        }\n        books {\n          _id\n          title\n          number\n          postIds\n          sequenceIds\n          sequences {\n            _id\n            title\n          }\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query MarkdownCollectionPostsByDocumentId($documentId: String!) {\n    collection(input: { selector: { documentId: $documentId } }) {\n      result {\n        _id\n        books {\n          _id\n          posts {\n            _id\n            slug\n          }\n          sequences {\n            _id\n            chapters {\n              _id\n              posts {\n                _id\n                slug\n              }\n            }\n          }\n        }\n      }\n    }\n  }\n"): Documents["\n  query MarkdownCollectionPostsByDocumentId($documentId: String!) {\n    collection(input: { selector: { documentId: $documentId } }) {\n      result {\n        _id\n        books {\n          _id\n          posts {\n            _id\n            slug\n          }\n          sequences {\n            _id\n            chapters {\n              _id\n              posts {\n                _id\n                slug\n              }\n            }\n          }\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query MarkdownCommunityPage(\n    $defaultLimit: Int,\n    $nearbyLimit: Int,\n    $lat: Float,\n    $lng: Float,\n    $hasCoordinates: Boolean!\n  ) {\n    upcomingInPerson: posts(selector: { events: { onlineEvent: false, globalEvent: false } }, limit: $defaultLimit) {\n      results {\n        _id\n        slug\n        title\n        location\n        startTime\n        endTime\n        onlineEvent\n        globalEvent\n        user { slug displayName }\n      }\n    }\n    globalEvents: posts(selector: { globalEvents: {} }, limit: $defaultLimit) {\n      results {\n        _id\n        slug\n        title\n        location\n        startTime\n        endTime\n        onlineEvent\n        globalEvent\n        user { slug displayName }\n      }\n    }\n    nearbyInPerson: posts(\n      selector: { nearbyEvents: { lat: $lat, lng: $lng, onlineEvent: false } },\n      limit: $nearbyLimit\n    ) @include(if: $hasCoordinates) {\n      results {\n        _id\n        slug\n        title\n        location\n        startTime\n        endTime\n        onlineEvent\n        globalEvent\n        user { slug displayName }\n      }\n    }\n  }\n"): Documents["\n  query MarkdownCommunityPage(\n    $defaultLimit: Int,\n    $nearbyLimit: Int,\n    $lat: Float,\n    $lng: Float,\n    $hasCoordinates: Boolean!\n  ) {\n    upcomingInPerson: posts(selector: { events: { onlineEvent: false, globalEvent: false } }, limit: $defaultLimit) {\n      results {\n        _id\n        slug\n        title\n        location\n        startTime\n        endTime\n        onlineEvent\n        globalEvent\n        user { slug displayName }\n      }\n    }\n    globalEvents: posts(selector: { globalEvents: {} }, limit: $defaultLimit) {\n      results {\n        _id\n        slug\n        title\n        location\n        startTime\n        endTime\n        onlineEvent\n        globalEvent\n        user { slug displayName }\n      }\n    }\n    nearbyInPerson: posts(\n      selector: { nearbyEvents: { lat: $lat, lng: $lng, onlineEvent: false } },\n      limit: $nearbyLimit\n    ) @include(if: $hasCoordinates) {\n      results {\n        _id\n        slug\n        title\n        location\n        startTime\n        endTime\n        onlineEvent\n        globalEvent\n        user { slug displayName }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query MarkdownFrontPage($recentLimit: Int, $latestLimit: Int) {\n    currentSpotlight {\n      _id\n      customTitle\n      customSubtitle\n      post {\n        _id\n        slug\n        title\n      }\n      sequence {\n        _id\n        title\n      }\n      tag {\n        _id\n        name\n        slug\n      }\n    }\n    curated: posts(selector: { curated: {} }, limit: 3) {\n      results {\n        ...MarkdownPostsList\n      }\n    }\n    recent: posts(selector: { magic: {} }, limit: $recentLimit) {\n      results {\n        ...MarkdownPostsList\n      }\n    }\n    latest: posts(selector: { new: {} }, limit: $latestLimit) {\n      results {\n        ...MarkdownPostsList\n      }\n    }\n  }\n"): Documents["\n  query MarkdownFrontPage($recentLimit: Int, $latestLimit: Int) {\n    currentSpotlight {\n      _id\n      customTitle\n      customSubtitle\n      post {\n        _id\n        slug\n        title\n      }\n      sequence {\n        _id\n        title\n      }\n      tag {\n        _id\n        name\n        slug\n      }\n    }\n    curated: posts(selector: { curated: {} }, limit: 3) {\n      results {\n        ...MarkdownPostsList\n      }\n    }\n    recent: posts(selector: { magic: {} }, limit: $recentLimit) {\n      results {\n        ...MarkdownPostsList\n      }\n    }\n    latest: posts(selector: { new: {} }, limit: $latestLimit) {\n      results {\n        ...MarkdownPostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostMarkdownCommentById($commentId: String!, $webLinks: Boolean!) {\n    comment(selector: {_id: $commentId}, allowNull: true) {\n      result {\n        ...CommentsMarkdownFragment\n        contents { markdown @include(if: $webLinks) }\n      }\n    }\n  }\n"): Documents["\n  query PostMarkdownCommentById($commentId: String!, $webLinks: Boolean!) {\n    comment(selector: {_id: $commentId}, allowNull: true) {\n      result {\n        ...CommentsMarkdownFragment\n        contents { markdown @include(if: $webLinks) }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostMarkdownCommentsPost($_id: String!) {\n    post(selector: {_id: $_id}) {\n      result {\n        _id\n        slug\n        title\n        commentCount\n      }\n    }\n  }\n"): Documents["\n  query PostMarkdownCommentsPost($_id: String!) {\n    post(selector: {_id: $_id}) {\n      result {\n        _id\n        slug\n        title\n        commentCount\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostMarkdownCommentsTop($_id: String!, $limit: Int) {\n    comments(selector: { postCommentsTop: { postId: $_id } }, limit: $limit) {\n      results {\n        ...CommentsMarkdownFragment\n      }\n    }\n  }\n"): Documents["\n  query PostMarkdownCommentsTop($_id: String!, $limit: Int) {\n    comments(selector: { postCommentsTop: { postId: $_id } }, limit: $limit) {\n      results {\n        ...CommentsMarkdownFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostMarkdownCommentsNew($_id: String!, $limit: Int) {\n    comments(selector: { postCommentsNew: { postId: $_id } }, limit: $limit) {\n      results {\n        ...CommentsMarkdownFragment\n      }\n    }\n  }\n"): Documents["\n  query PostMarkdownCommentsNew($_id: String!, $limit: Int) {\n    comments(selector: { postCommentsNew: { postId: $_id } }, limit: $limit) {\n      results {\n        ...CommentsMarkdownFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostMarkdownCommentsOld($_id: String!, $limit: Int) {\n    comments(selector: { postCommentsOld: { postId: $_id } }, limit: $limit) {\n      results {\n        ...CommentsMarkdownFragment\n      }\n    }\n  }\n"): Documents["\n  query PostMarkdownCommentsOld($_id: String!, $limit: Int) {\n    comments(selector: { postCommentsOld: { postId: $_id } }, limit: $limit) {\n      results {\n        ...CommentsMarkdownFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostMarkdownAnswersAndReplies($_id: String!, $sortBy: String, $limit: Int) {\n    comments(selector: { answersAndReplies: { postId: $_id, sortBy: $sortBy } }, limit: $limit) {\n      results {\n        ...CommentsMarkdownFragment\n      }\n    }\n  }\n"): Documents["\n  query PostMarkdownAnswersAndReplies($_id: String!, $sortBy: String, $limit: Int) {\n    comments(selector: { answersAndReplies: { postId: $_id, sortBy: $sortBy } }, limit: $limit) {\n      results {\n        ...CommentsMarkdownFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query MarkdownLatestPosts($selector: PostSelector, $limit: Int) {\n    posts(selector: $selector, limit: $limit) {\n      results {\n        ...MarkdownPostsList\n      }\n    }\n  }\n"): Documents["\n  query MarkdownLatestPosts($selector: PostSelector, $limit: Int) {\n    posts(selector: $selector, limit: $limit) {\n      results {\n        ...MarkdownPostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query MarkdownSequenceById($id: String!, $chapterLimit: Int) {\n    sequence(selector: { _id: $id }) {\n      result {\n        _id\n        title\n        createdAt\n        postsCount\n        user {\n          slug\n          displayName\n        }\n        contents {\n          agentMarkdown\n          plaintextDescription\n        }\n      }\n    }\n    chapters(selector: { SequenceChapters: { sequenceId: $id } }, limit: $chapterLimit) {\n      results {\n        _id\n        title\n        number\n        posts {\n          ...MarkdownPostsList\n        }\n      }\n    }\n  }\n"): Documents["\n  query MarkdownSequenceById($id: String!, $chapterLimit: Int) {\n    sequence(selector: { _id: $id }) {\n      result {\n        _id\n        title\n        createdAt\n        postsCount\n        user {\n          slug\n          displayName\n        }\n        contents {\n          agentMarkdown\n          plaintextDescription\n        }\n      }\n    }\n    chapters(selector: { SequenceChapters: { sequenceId: $id } }, limit: $chapterLimit) {\n      results {\n        _id\n        title\n        number\n        posts {\n          ...MarkdownPostsList\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query MarkdownTagBySlug($slug: String!) {\n    tags(selector: { tagBySlug: { slug: $slug } }, limit: 1) {\n      results {\n        _id\n        name\n        slug\n        subtitle\n        wikiOnly\n        parentTag {\n          _id\n          name\n          slug\n        }\n        subTags {\n          _id\n          name\n          slug\n        }\n        description {\n          _id\n          agentMarkdown\n        }\n      }\n    }\n  }\n"): Documents["\n  query MarkdownTagBySlug($slug: String!) {\n    tags(selector: { tagBySlug: { slug: $slug } }, limit: 1) {\n      results {\n        _id\n        name\n        slug\n        subtitle\n        wikiOnly\n        parentTag {\n          _id\n          name\n          slug\n        }\n        subTags {\n          _id\n          name\n          slug\n        }\n        description {\n          _id\n          agentMarkdown\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query MarkdownTagPosts($tagId: String!, $limit: Int, $offset: Int) {\n    posts(\n      selector: { tagRelevance: { tagId: $tagId } }\n      limit: $limit\n      offset: $offset\n      enableTotal: true\n    ) {\n      results {\n        ...MarkdownPostsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query MarkdownTagPosts($tagId: String!, $limit: Int, $offset: Int) {\n    posts(\n      selector: { tagRelevance: { tagId: $tagId } }\n      limit: $limit\n      offset: $offset\n      enableTotal: true\n    ) {\n      results {\n        ...MarkdownPostsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query MarkdownUserProfile($slug: String!) {\n    users(selector: { usersProfile: { slug: $slug } }, limit: 1) {\n      results {\n        _id\n        slug\n        displayName\n        username\n        bio\n        karma\n        afKarma\n        postCount\n        commentCount\n        createdAt\n      }\n    }\n  }\n"): Documents["\n  query MarkdownUserProfile($slug: String!) {\n    users(selector: { usersProfile: { slug: $slug } }, limit: 1) {\n      results {\n        _id\n        slug\n        displayName\n        username\n        bio\n        karma\n        afKarma\n        postCount\n        commentCount\n        createdAt\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query MarkdownUserProfilePosts($userId: String!, $postsLimit: Int) {\n    topPosts: posts(\n      selector: { userPosts: { userId: $userId, sortedBy: \"top\", excludeEvents: true } }\n      limit: 3\n    ) {\n      results {\n        ...MarkdownPostsList\n      }\n    }\n    recentPosts: posts(\n      selector: { userPosts: { userId: $userId, sortedBy: \"new\", excludeEvents: true } }\n      limit: $postsLimit\n    ) {\n      results {\n        ...MarkdownPostsList\n      }\n    }\n  }\n"): Documents["\n  query MarkdownUserProfilePosts($userId: String!, $postsLimit: Int) {\n    topPosts: posts(\n      selector: { userPosts: { userId: $userId, sortedBy: \"top\", excludeEvents: true } }\n      limit: 3\n    ) {\n      results {\n        ...MarkdownPostsList\n      }\n    }\n    recentPosts: posts(\n      selector: { userPosts: { userId: $userId, sortedBy: \"new\", excludeEvents: true } }\n      limit: $postsLimit\n    ) {\n      results {\n        ...MarkdownPostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query MarkdownUserProfileRecentComments($userId: String!, $commentsLimit: Int) {\n    comments(selector: { profileComments: { userId: $userId, sortBy: \"new\" } }, limit: $commentsLimit) {\n      results {\n        _id\n        postedAt\n        baseScore\n        voteCount\n        parentCommentId\n        user { slug displayName }\n        post {\n          _id\n          slug\n          title\n        }\n        contents {\n          agentMarkdown\n          plaintextMainText\n        }\n      }\n    }\n  }\n"): Documents["\n  query MarkdownUserProfileRecentComments($userId: String!, $commentsLimit: Int) {\n    comments(selector: { profileComments: { userId: $userId, sortBy: \"new\" } }, limit: $commentsLimit) {\n      results {\n        _id\n        postedAt\n        baseScore\n        voteCount\n        parentCommentId\n        user { slug displayName }\n        post {\n          _id\n          slug\n          title\n        }\n        contents {\n          agentMarkdown\n          plaintextMainText\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query HocuspocusAuthQueryServer($collectionName: String, $documentId: String, $linkSharingKey: String) {\n    HocuspocusAuth(collectionName: $collectionName, documentId: $documentId, linkSharingKey: $linkSharingKey) {\n      token\n    }\n  }\n"): Documents["\n  query HocuspocusAuthQueryServer($collectionName: String, $documentId: String, $linkSharingKey: String) {\n    HocuspocusAuth(collectionName: $collectionName, documentId: $documentId, linkSharingKey: $linkSharingKey) {\n      token\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query McpPostMetadata($_id: String!) {\n    post(selector: { _id: $_id }) {\n      result {\n        _id\n        title\n        draft\n      }\n    }\n  }\n"): Documents["\n  query McpPostMetadata($_id: String!) {\n    post(selector: { _id: $_id }) {\n      result {\n        _id\n        title\n        draft\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query LocalgroupMetadata($groupId: String) {\n    localgroup(selector: { _id: $groupId }) {\n      result {\n        _id\n        name\n        bannerImageId\n        contents {\n          plaintextDescription\n        }\n      }\n    }\n  }\n"): Documents["\n  query LocalgroupMetadata($groupId: String) {\n    localgroup(selector: { _id: $groupId }) {\n      result {\n        _id\n        name\n        bannerImageId\n        contents {\n          plaintextDescription\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiModeratorCommentsQuery($commentIds: [String!]!) {\n    comments(selector: { default: { commentIds: $commentIds } }) {\n      results {\n        ...ShortformComments\n      }\n    }\n  }\n"): Documents["\n  query multiModeratorCommentsQuery($commentIds: [String!]!) {\n    comments(selector: { default: { commentIds: $commentIds } }) {\n      results {\n        ...ShortformComments\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query RejectionAppealPageQuery($postId: String, $commentId: String) {\n    rejectionReview(postId: $postId, commentId: $commentId) {\n      post {\n        _id\n        slug\n        title\n        rejectedReason\n      }\n      comment {\n        _id\n        rejectedReason\n        post {\n          _id\n          slug\n          title\n        }\n      }\n      appeal {\n        ...RejectionAppealsUserInfo\n      }\n      reasonIds\n      unavailableReason\n    }\n  }\n"): Documents["\n  query RejectionAppealPageQuery($postId: String, $commentId: String) {\n    rejectionReview(postId: $postId, commentId: $commentId) {\n      post {\n        _id\n        slug\n        title\n        rejectedReason\n      }\n      comment {\n        _id\n        rejectedReason\n        post {\n          _id\n          slug\n          title\n        }\n      }\n      appeal {\n        ...RejectionAppealsUserInfo\n      }\n      reasonIds\n      unavailableReason\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createRejectionAppealRejectionAppealPage($data: CreateRejectionAppealDataInput!) {\n    createRejectionAppeal(data: $data) {\n      data {\n        ...RejectionAppealsUserInfo\n      }\n    }\n  }\n"): Documents["\n  mutation createRejectionAppealRejectionAppealPage($data: CreateRejectionAppealDataInput!) {\n    createRejectionAppeal(data: $data) {\n      data {\n        ...RejectionAppealsUserInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ProfilePostDiamondDataQuery($userId: String!, $limit: Int!) {\n    ProfileDiamondPosts(userId: $userId, limit: $limit) {\n      results {\n        _id\n        slug\n        date\n        karma\n        isReviewWinner\n        isCurated\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query ProfilePostDiamondDataQuery($userId: String!, $limit: Int!) {\n    ProfileDiamondPosts(userId: $userId, limit: $limit) {\n      results {\n        _id\n        slug\n        date\n        karma\n        isReviewWinner\n        isCurated\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ProfileCommentDiamondDataQuery($userId: String!, $limit: Int!) {\n    ProfileDiamondComments(userId: $userId, limit: $limit) {\n      results {\n        id\n        date\n        karma\n        postId\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query ProfileCommentDiamondDataQuery($userId: String!, $limit: Int!) {\n    ProfileDiamondComments(userId: $userId, limit: $limit) {\n      results {\n        id\n        date\n        karma\n        postId\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ProfileUserQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersProfile\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query ProfileUserQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersProfile\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ProfilePostsQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UserProfilePost\n      }\n      totalCount\n    }\n  }\n  fragment UserProfilePost on Post {\n    ...PostsMinimumInfo\n    baseScore postedAt hideAuthor\n    user { _id displayName }\n    coauthors { _id displayName }\n    contentsExcerpt { _id plaintextDescription }\n  }\n"): Documents["\n  query ProfilePostsQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UserProfilePost\n      }\n      totalCount\n    }\n  }\n  fragment UserProfilePost on Post {\n    ...PostsMinimumInfo\n    baseScore postedAt hideAuthor\n    user { _id displayName }\n    coauthors { _id displayName }\n    contentsExcerpt { _id plaintextDescription }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ProfilePageCommentsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query ProfilePageCommentsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ProfilePageQuickTakesTab($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...FrontpageShortformComments\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query ProfilePageQuickTakesTab($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...FrontpageShortformComments\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ProfileSequencesQuery($selector: SequenceSelector, $limit: Int, $enableTotal: Boolean) {\n    sequences(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SequenceContinueReadingFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query ProfileSequencesQuery($selector: SequenceSelector, $limit: Int, $enableTotal: Boolean) {\n    sequences(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SequenceContinueReadingFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ProfilePageWikiEditsQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionTagFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query ProfilePageWikiEditsQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionTagFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ProfileTopPostsQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ProfileTopPost\n      }\n      totalCount\n    }\n  }\n  fragment ProfileTopPost on Post {\n    ...PostsMinimumInfo\n    baseScore\n    postedAt\n    socialPreviewData { imageUrl }\n    contentsExcerpt { _id plaintextDescription }\n  }\n"): Documents["\n  query ProfileTopPostsQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ProfileTopPost\n      }\n      totalCount\n    }\n  }\n  fragment ProfileTopPost on Post {\n    ...PostsMinimumInfo\n    baseScore\n    postedAt\n    socialPreviewData { imageUrl }\n    contentsExcerpt { _id plaintextDescription }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query AdminMetadataQuery {\n      AdminMetadata\n    }\n  "): Documents["\n    query AdminMetadataQuery {\n      AdminMetadata\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query SearchSynonyms {\n      SearchSynonyms\n    }\n  "): Documents["\n    query SearchSynonyms {\n      SearchSynonyms\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "mutation UpdateSearchSynonyms($synonyms: [String!]!) {\n      UpdateSearchSynonyms(synonyms: $synonyms)\n    }"): Documents["mutation UpdateSearchSynonyms($synonyms: [String!]!) {\n      UpdateSearchSynonyms(synonyms: $synonyms)\n    }"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateCurationNoticeCurationNoticesForm($selector: SelectorInput!, $data: UpdateCurationNoticeDataInput!) {\n    updateCurationNotice(selector: $selector, data: $data) {\n      data {\n        ...CurationNoticesFragment\n      }\n    }\n  }\n"): Documents["\n  mutation updateCurationNoticeCurationNoticesForm($selector: SelectorInput!, $data: UpdateCurationNoticeDataInput!) {\n    updateCurationNotice(selector: $selector, data: $data) {\n      data {\n        ...CurationNoticesFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createCurationNoticeCurationNoticesForm($data: CreateCurationNoticeDataInput!) {\n    createCurationNotice(data: $data) {\n      data {\n        ...CurationNoticesFragment\n      }\n    }\n  }\n"): Documents["\n  mutation createCurationNoticeCurationNoticesForm($data: CreateCurationNoticeDataInput!) {\n    createCurationNotice(data: $data) {\n      data {\n        ...CurationNoticesFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updatePostCurationNoticesItem1($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  mutation updatePostCurationNoticesItem1($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateCurationNoticeCurationNoticesItem($selector: SelectorInput!, $data: UpdateCurationNoticeDataInput!) {\n    updateCurationNotice(selector: $selector, data: $data) {\n      data {\n        ...CurationNoticesFragment\n      }\n    }\n  }\n"): Documents["\n  mutation updateCurationNoticeCurationNoticesItem($selector: SelectorInput!, $data: UpdateCurationNoticeDataInput!) {\n    updateCurationNotice(selector: $selector, data: $data) {\n      data {\n        ...CurationNoticesFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createCommentCurationNoticesItem($data: CreateCommentDataInput!) {\n    createComment(data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n"): Documents["\n  mutation createCommentCurationNoticesItem($data: CreateCommentDataInput!) {\n    createComment(data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCurationNoticeCurationPageQuery($selector: CurationNoticeSelector, $limit: Int, $enableTotal: Boolean) {\n    curationNotices(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CurationNoticesFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCurationNoticeCurationPageQuery($selector: CurationNoticeSelector, $limit: Int, $enableTotal: Boolean) {\n    curationNotices(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CurationNoticesFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query AdminEmailPreviewAudience($input: AdminEmailPreviewAudienceInput!) {\n    adminEmailPreviewAudience(input: $input) {\n      totalCount\n      sample {\n        userId\n        email\n      }\n    }\n  }\n"): Documents["\n  query AdminEmailPreviewAudience($input: AdminEmailPreviewAudienceInput!) {\n    adminEmailPreviewAudience(input: $input) {\n      totalCount\n      sample {\n        userId\n        email\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation AdminSendTestEmail($input: AdminSendTestEmailInput!) {\n    adminSendTestEmail(input: $input) {\n      ok\n      status\n      email\n      unsubscribeUrl\n    }\n  }\n"): Documents["\n  mutation AdminSendTestEmail($input: AdminSendTestEmailInput!) {\n    adminSendTestEmail(input: $input) {\n      ok\n      status\n      email\n      unsubscribeUrl\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation AdminSendBulkEmail($input: AdminSendBulkEmailInput!) {\n    adminSendBulkEmail(input: $input) {\n      ok\n      runId\n      processed\n      batches\n      errors {\n        batch\n        status\n      }\n      lastAfterUserId\n    }\n  }\n"): Documents["\n  mutation AdminSendBulkEmail($input: AdminSendBulkEmailInput!) {\n    adminSendBulkEmail(input: $input) {\n      ok\n      runId\n      processed\n      batches\n      errors {\n        batch\n        status\n      }\n      lastAfterUserId\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query randomUser($userIsAuthor: String!) {\n      GetRandomUser(userIsAuthor: $userIsAuthor) {\n        ...UsersMinimumInfo\n      }\n    }\n  "): Documents["\n    query randomUser($userIsAuthor: String!) {\n      GetRandomUser(userIsAuthor: $userIsAuthor) {\n        ...UsersMinimumInfo\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query AdminHomePageDesigns {\n    adminHomePageDesigns {\n      _id\n      publicId\n      title\n      html\n      verified\n      autoReviewPassed\n      autoReviewMessage\n      createdAt\n      source\n      modelName\n      commentId\n      ownerDisplayName\n      ownerSlug\n    }\n  }\n"): Documents["\n  query AdminHomePageDesigns {\n    adminHomePageDesigns {\n      _id\n      publicId\n      title\n      html\n      verified\n      autoReviewPassed\n      autoReviewMessage\n      createdAt\n      source\n      modelName\n      commentId\n      ownerDisplayName\n      ownerSlug\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation SetHomePageDesignVerified($designId: String!, $verified: Boolean, $autoReviewPassed: Boolean) {\n    setHomePageDesignVerified(designId: $designId, verified: $verified, autoReviewPassed: $autoReviewPassed) {\n      _id\n      verified\n      autoReviewPassed\n      autoReviewMessage\n    }\n  }\n"): Documents["\n  mutation SetHomePageDesignVerified($designId: String!, $verified: Boolean, $autoReviewPassed: Boolean) {\n    setHomePageDesignVerified(designId: $designId, verified: $verified, autoReviewPassed: $autoReviewPassed) {\n      _id\n      verified\n      autoReviewPassed\n      autoReviewMessage\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation UpdateCommentDeleted($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        _id\n        deleted\n      }\n    }\n  }\n"): Documents["\n  mutation UpdateCommentDeleted($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        _id\n        deleted\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query MigrationsDashboardQuery {\n      MigrationsDashboard {\n        migrations {\n          name\n          dateWritten\n          runs { name started finished succeeded }\n          lastRun\n        }\n      }\n    }\n  "): Documents["\n    query MigrationsDashboardQuery {\n      MigrationsDashboard {\n        migrations {\n          name\n          dateWritten\n          runs { name started finished succeeded }\n          lastRun\n        }\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query AiDigestIssueContent($postIds: [String!], $commentIds: [String!]) {\n    posts(\n      selector: { default: { exactPostIds: $postIds } }\n      limit: 20\n      enableTotal: false\n    ) {\n      results {\n        ...AiDigestEmailPost\n      }\n    }\n    comments(\n      selector: { default: { commentIds: $commentIds } }\n      limit: 40\n      enableTotal: false\n    ) {\n      results {\n        ...AiDigestEmailComment\n      }\n    }\n  }\n"): Documents["\n  query AiDigestIssueContent($postIds: [String!], $commentIds: [String!]) {\n    posts(\n      selector: { default: { exactPostIds: $postIds } }\n      limit: 20\n      enableTotal: false\n    ) {\n      results {\n        ...AiDigestEmailPost\n      }\n    }\n    comments(\n      selector: { default: { commentIds: $commentIds } }\n      limit: 40\n      enableTotal: false\n    ) {\n      results {\n        ...AiDigestEmailComment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ContentForYouOverview($userId: String!, $limit: Int) {\n    user(selector: { _id: $userId }) {\n      result {\n        _id\n        aiDigestPersonalInstructions\n      }\n    }\n    aiDigestIssues(\n      selector: { recipientIssues: { recipientId: $userId } }\n      limit: $limit\n      enableTotal: false\n    ) {\n      results {\n        ...AiDigestIssuesList\n      }\n    }\n  }\n"): Documents["\n  query ContentForYouOverview($userId: String!, $limit: Int) {\n    user(selector: { _id: $userId }) {\n      result {\n        _id\n        aiDigestPersonalInstructions\n      }\n    }\n    aiDigestIssues(\n      selector: { recipientIssues: { recipientId: $userId } }\n      limit: $limit\n      enableTotal: false\n    ) {\n      results {\n        ...AiDigestIssuesList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ContentForYouIssueQuery($issueId: String!) {\n    aiDigestIssue(selector: { _id: $issueId }) {\n      result {\n        ...AiDigestIssuesContent\n      }\n    }\n  }\n"): Documents["\n  query ContentForYouIssueQuery($issueId: String!) {\n    aiDigestIssue(selector: { _id: $issueId }) {\n      result {\n        ...AiDigestIssuesContent\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation UpdateContentForYouInstructions(\n    $selector: SelectorInput!\n    $data: UpdateUserDataInput!\n  ) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        _id\n        aiDigestPersonalInstructions\n      }\n    }\n  }\n"): Documents["\n  mutation UpdateContentForYouInstructions(\n    $selector: SelectorInput!\n    $data: UpdateUserDataInput!\n  ) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        _id\n        aiDigestPersonalInstructions\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation GenerateContentForYouIssueMutation($countsTowardHistory: Boolean) {\n    GenerateAiDigestIssues(countsTowardHistory: $countsTowardHistory)\n  }\n"): Documents["\n  mutation GenerateContentForYouIssueMutation($countsTowardHistory: Boolean) {\n    GenerateAiDigestIssues(countsTowardHistory: $countsTowardHistory)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation ClearContentForYouRecommendationHistoryMutation($days: Int!) {\n    ClearAiDigestRecommendationHistory(days: $days)\n  }\n"): Documents["\n  mutation ClearContentForYouRecommendationHistoryMutation($days: Int!) {\n    ClearAiDigestRecommendationHistory(days: $days)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentAFUnreviewedCommentCountQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SuggestAlignmentComment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentAFUnreviewedCommentCountQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SuggestAlignmentComment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation setPostSuggestedForAlignment($postId: String!, $suggested: Boolean!) {\n    setPostSuggestedForAlignment(postId: $postId, suggested: $suggested) {\n      ...SuggestAlignmentPost\n    }\n  }\n"): Documents["\n  mutation setPostSuggestedForAlignment($postId: String!, $suggested: Boolean!) {\n    setPostSuggestedForAlignment(postId: $postId, suggested: $suggested) {\n      ...SuggestAlignmentPost\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation setCommentSuggestedForAlignment($commentId: String!, $suggested: Boolean!) {\n    setCommentSuggestedForAlignment(commentId: $commentId, suggested: $suggested) {\n      ...SuggestAlignmentComment\n    }\n  }\n"): Documents["\n  mutation setCommentSuggestedForAlignment($commentId: String!, $suggested: Boolean!) {\n    setCommentSuggestedForAlignment(commentId: $commentId, suggested: $suggested) {\n      ...SuggestAlignmentComment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation alignmentPost($postId: String, $af: Boolean) {\n      alignmentPost(postId: $postId, af: $af) {\n        ...PostsList\n      }\n    }\n  "): Documents["\n    mutation alignmentPost($postId: String, $af: Boolean) {\n      alignmentPost(postId: $postId, af: $af) {\n        ...PostsList\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiUserAuthorAnalyticsPageQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersMinimumInfo\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiUserAuthorAnalyticsPageQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersMinimumInfo\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsAnalyticsPage($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsPage\n      }\n    }\n  }\n"): Documents["\n  query PostsAnalyticsPage($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsPage\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiBookmarkBookmarkedCommentsListQuery($selector: BookmarkSelector, $limit: Int, $enableTotal: Boolean) {\n    bookmarks(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...BookmarksWithCommentFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiBookmarkBookmarkedCommentsListQuery($selector: BookmarkSelector, $limit: Int, $enableTotal: Boolean) {\n    bookmarks(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...BookmarksWithCommentFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiBookmarkBookmarksFeedQuery($selector: BookmarkSelector, $limit: Int, $enableTotal: Boolean) {\n    bookmarks(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...BookmarksFeedItemFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiBookmarkBookmarksFeedQuery($selector: BookmarkSelector, $limit: Int, $enableTotal: Boolean) {\n    bookmarks(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...BookmarksFeedItemFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiBookmarkBookmarksListQuery($selector: BookmarkSelector, $limit: Int, $enableTotal: Boolean) {\n    bookmarks(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...BookmarksWithDocumentFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiBookmarkBookmarksListQuery($selector: BookmarkSelector, $limit: Int, $enableTotal: Boolean) {\n    bookmarks(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...BookmarksWithDocumentFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n      query getReadHistory($limit: Int, $filter: PostReviewFilter, $sort: PostReviewSort) {\n        UserReadHistory(limit: $limit, filter: $filter, sort: $sort) {\n          posts {\n            ...PostsListWithVotes\n            lastVisitedAt\n          }\n        }\n      }\n    "): Documents["\n      query getReadHistory($limit: Int, $filter: PostReviewFilter, $sort: PostReviewSort) {\n        UserReadHistory(limit: $limit, filter: $filter, sort: $sort) {\n          posts {\n            ...PostsListWithVotes\n            lastVisitedAt\n          }\n        }\n      }\n    "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiVoteVoteHistoryTabQuery($selector: VoteSelector, $limit: Int, $enableTotal: Boolean) {\n    votes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UserVotesWithDocument\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiVoteVoteHistoryTabQuery($selector: VoteSelector, $limit: Int, $enableTotal: Boolean) {\n    votes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UserVotesWithDocument\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUserBookFrontpageWidget($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n"): Documents["\n  mutation updateUserBookFrontpageWidget($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query CommentEmbeddingsSearchQuery($query: String!, $scoreBias: Float) {\n    CommentEmbeddingSearch(query: $query, scoreBias: $scoreBias) {\n      ...CommentsListWithParentMetadata\n    }\n  }\n"): Documents["\n  query CommentEmbeddingsSearchQuery($query: String!, $scoreBias: Float) {\n    CommentEmbeddingSearch(query: $query, scoreBias: $scoreBias) {\n      ...CommentsListWithParentMetadata\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query CommentEmbeddingsSimilaritySearchQuery($commentId: String!, $scoreBias: Float) {\n    CommentEmbeddingSimilaritySearch(commentId: $commentId, scoreBias: $scoreBias) {\n      ...CommentsListWithParentMetadata\n    }\n  }\n"): Documents["\n  query CommentEmbeddingsSimilaritySearchQuery($commentId: String!, $scoreBias: Float) {\n    CommentEmbeddingSimilaritySearch(commentId: $commentId, scoreBias: $scoreBias) {\n      ...CommentsListWithParentMetadata\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query CommentById($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentsList\n      }\n    }\n  }\n"): Documents["\n  query CommentById($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateCommentCommentForm($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsListWithFeedExcerpt\n      }\n    }\n  }\n"): Documents["\n  mutation updateCommentCommentForm($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsListWithFeedExcerpt\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createCommentCommentForm($data: CreateCommentDataInput!) {\n    createComment(data: $data) {\n      data {\n        ...CommentsListWithFeedExcerpt\n      }\n    }\n  }\n"): Documents["\n  mutation createCommentCommentForm($data: CreateCommentDataInput!) {\n    createComment(data: $data) {\n      data {\n        ...CommentsListWithFeedExcerpt\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query CommentPermalink($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentWithRepliesFragment\n      }\n    }\n  }\n"): Documents["\n  query CommentPermalink($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentWithRepliesFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query CommentPoolCommentsWithAncestors($commentIds: [String!]!) {\n    CommentsWithAncestors(commentIds: $commentIds) {\n      ...CommentsListWithParentMetadata\n    }\n  }\n"): Documents["\n  query CommentPoolCommentsWithAncestors($commentIds: [String!]!) {\n    CommentsWithAncestors(commentIds: $commentIds) {\n      ...CommentsListWithParentMetadata\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query LinkedDraftCommentQuery($documentId: String!) {\n    comment(selector: { _id: $documentId }) {\n      result {\n        ...DraftComments\n      }\n    }\n  }\n"): Documents["\n  query LinkedDraftCommentQuery($documentId: String!) {\n    comment(selector: { _id: $documentId }) {\n      result {\n        ...DraftComments\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query CommentEdit($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentEdit\n      }\n    }\n  }\n"): Documents["\n  query CommentEdit($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query CommentDeletedMetadata($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...DeletedCommentsMetaData\n      }\n    }\n  }\n"): Documents["\n  query CommentDeletedMetadata($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...DeletedCommentsMetaData\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query CommentsNewForm($documentId: String, $postId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersCurrentCommentRateLimit\n      }\n    }\n  }\n"): Documents["\n  query CommentsNewForm($documentId: String, $postId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersCurrentCommentRateLimit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiLWEventLastVisitListQuery($selector: LWEventSelector, $limit: Int, $enableTotal: Boolean) {\n    lWEvents(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...lastEventFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiLWEventLastVisitListQuery($selector: LWEventSelector, $limit: Int, $enableTotal: Boolean) {\n    lWEvents(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...lastEventFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsModerationGuidelines($documentId: String) {\n    PostsModerationGuidelines: post(selector: { documentId: $documentId }) {\n      result {\n        ...PostsModerationGuidelines\n      }\n      __typename\n    }\n  }\n"): Documents["\n  query PostsModerationGuidelines($documentId: String) {\n    PostsModerationGuidelines: post(selector: { documentId: $documentId }) {\n      result {\n        ...PostsModerationGuidelines\n      }\n      __typename\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query TagModerationGuidelines($documentId: String) {\n    TagModerationGuidelines: tag(selector: { documentId: $documentId }) {\n      result {\n        ...TagFragment\n      }\n      __typename\n    }\n  }\n"): Documents["\n  query TagModerationGuidelines($documentId: String) {\n    TagModerationGuidelines: tag(selector: { documentId: $documentId }) {\n      result {\n        ...TagFragment\n      }\n      __typename\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updatePostModerationGuidelinesEditForm($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsPage\n      }\n    }\n  }\n"): Documents["\n  mutation updatePostModerationGuidelinesEditForm($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsPage\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateTagModerationGuidelinesEditForm($selector: SelectorInput!, $data: UpdateTagDataInput!) {\n    updateTag(selector: $selector, data: $data) {\n      data {\n        ...TagWithFlagsFragment\n      }\n    }\n  }\n"): Documents["\n  mutation updateTagModerationGuidelinesEditForm($selector: SelectorInput!, $data: UpdateTagDataInput!) {\n    updateTag(selector: $selector, data: $data) {\n      data {\n        ...TagWithFlagsFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsEditQuery($documentId: String!, $version: String) {\n    post(selector:  { documentId: $documentId }) {\n      result {\n        ...PostsEditQueryFragment\n      }\n    }\n  }\n"): Documents["\n  query PostsEditQuery($documentId: String!, $version: String) {\n    post(selector:  { documentId: $documentId }) {\n      result {\n        ...PostsEditQueryFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query TagEditQuery($documentId: String!) {\n    tag(selector: { documentId: $documentId }) {\n      result {\n        ...TagEditFragment\n      }\n    }\n  }\n"): Documents["\n  query TagEditQuery($documentId: String!) {\n    tag(selector: { documentId: $documentId }) {\n      result {\n        ...TagEditFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentModeratorCommentsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentModeratorCommentsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query NewUserGuidelinesDialog($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentsList\n      }\n    }\n  }\n"): Documents["\n  query NewUserGuidelinesDialog($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query PopularComments($limit: Int) {\n      PopularComments(limit: $limit) {\n        results {\n          ...CommentsListWithParentMetadata\n        }\n      }\n    }\n  "): Documents["\n    query PopularComments($limit: Int) {\n      PopularComments(limit: $limit) {\n        results {\n          ...CommentsListWithParentMetadata\n        }\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SideCommentSingle($commentId: String!) {\n    comment(input: { selector: { _id: $commentId } }) {\n      result {\n        ...CommentWithRepliesFragment\n      }\n    }\n  }\n"): Documents["\n  query SideCommentSingle($commentId: String!) {\n    comment(input: { selector: { _id: $commentId } }) {\n      result {\n        ...CommentWithRepliesFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentUserCommentsRepliesQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentUserCommentsRepliesQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiUserUserCommentsRepliesQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersProfile\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiUserUserCommentsRepliesQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersProfile\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query DraftCommentsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...DraftComments\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query DraftCommentsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...DraftComments\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentRecentCommentsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentRecentCommentsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query CommentPoolReplies($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n    }\n  }\n"): Documents["\n  query CommentPoolReplies($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentuseCommentQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentuseCommentQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query MyHomePageDesignSummaries {\n    myHomePageDesignSummaries {\n      publicId\n      title\n      createdAt\n    }\n  }\n"): Documents["\n  query MyHomePageDesignSummaries {\n    myHomePageDesignSummaries {\n      publicId\n      title\n      createdAt\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query HomePageDesignByPublicIdFull($publicId: String!) {\n    homePageDesignByPublicId(publicId: $publicId) {\n      _id\n      publicId\n      html\n      title\n      source\n      conversationHistory\n    }\n  }\n"): Documents["\n  query HomePageDesignByPublicIdFull($publicId: String!) {\n    homePageDesignByPublicId(publicId: $publicId) {\n      _id\n      publicId\n      html\n      title\n      source\n      conversationHistory\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query MarketplaceHomePageDesigns {\n    marketplaceHomePageDesigns {\n      publicId\n      title\n      html\n      verified\n      commentId\n      commentBaseScore\n    }\n  }\n"): Documents["\n  query MarketplaceHomePageDesigns {\n    marketplaceHomePageDesigns {\n      publicId\n      title\n      html\n      verified\n      commentId\n      commentBaseScore\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation PublishHomePageDesign($input: PublishHomePageDesignInput!) {\n    publishHomePageDesign(input: $input) {\n      data {\n        _id\n        publicId\n        commentId\n      }\n    }\n  }\n"): Documents["\n  mutation PublishHomePageDesign($input: PublishHomePageDesignInput!) {\n    publishHomePageDesign(input: $input) {\n      data {\n        _id\n        publicId\n        commentId\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query HomePageDesignByPublicId($publicId: String!) {\n    homePageDesignByPublicId(publicId: $publicId) {\n      _id\n      publicId\n      html\n      title\n    }\n  }\n"): Documents["\n  query HomePageDesignByPublicId($publicId: String!) {\n    homePageDesignByPublicId(publicId: $publicId) {\n      _id\n      publicId\n      html\n      title\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query MyHomePageDesigns($limit: Int) {\n    myHomePageDesigns(limit: $limit) {\n      _id\n      publicId\n      html\n      title\n    }\n  }\n"): Documents["\n  query MyHomePageDesigns($limit: Int) {\n    myHomePageDesigns(limit: $limit) {\n      _id\n      publicId\n      html\n      title\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query HomeDesignKarmaChanges($documentId: String) {\n    user(selector: { documentId: $documentId }) {\n      result {\n        _id\n        karmaChanges {\n          totalChange\n          updateFrequency\n          startDate\n          endDate\n          nextBatchDate\n          posts {\n            _id\n            scoreChange\n            postId\n            title\n            slug\n            collectionName\n          }\n          comments {\n            _id\n            scoreChange\n            commentId\n            description\n            postId\n            postTitle\n            postSlug\n            tagSlug\n            tagName\n            tagCommentType\n            collectionName\n          }\n          tagRevisions {\n            _id\n            scoreChange\n            tagId\n            tagSlug\n            tagName\n            collectionName\n          }\n        }\n      }\n    }\n  }\n"): Documents["\n  query HomeDesignKarmaChanges($documentId: String) {\n    user(selector: { documentId: $documentId }) {\n      result {\n        _id\n        karmaChanges {\n          totalChange\n          updateFrequency\n          startDate\n          endDate\n          nextBatchDate\n          posts {\n            _id\n            scoreChange\n            postId\n            title\n            slug\n            collectionName\n          }\n          comments {\n            _id\n            scoreChange\n            commentId\n            description\n            postId\n            postTitle\n            postSlug\n            tagSlug\n            tagName\n            tagCommentType\n            collectionName\n          }\n          tagRevisions {\n            _id\n            scoreChange\n            tagId\n            tagSlug\n            tagName\n            collectionName\n          }\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query HomeDesignReadStatuses($postIds: [String!]) {\n    posts(selector: { default: { exactPostIds: $postIds } }, limit: 50) {\n      results {\n        _id\n        isRead\n      }\n    }\n  }\n"): Documents["\n  query HomeDesignReadStatuses($postIds: [String!]) {\n    posts(selector: { default: { exactPostIds: $postIds } }, limit: 50) {\n      results {\n        _id\n        isRead\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query HomeDesignPostVoteStatuses($postIds: [String!]) {\n    posts(selector: { default: { exactPostIds: $postIds } }, limit: 50) {\n      results {\n        _id\n        currentUserVote\n      }\n    }\n  }\n"): Documents["\n  query HomeDesignPostVoteStatuses($postIds: [String!]) {\n    posts(selector: { default: { exactPostIds: $postIds } }, limit: 50) {\n      results {\n        _id\n        currentUserVote\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query HomeDesignCommentVoteStatuses($commentIds: [String!]) {\n    comments(selector: { default: { commentIds: $commentIds } }, limit: 50) {\n      results {\n        _id\n        currentUserVote\n      }\n    }\n  }\n"): Documents["\n  query HomeDesignCommentVoteStatuses($commentIds: [String!]) {\n    comments(selector: { default: { commentIds: $commentIds } }, limit: 50) {\n      results {\n        _id\n        currentUserVote\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation HomeDesignPerformVotePost($documentId: String, $voteType: String) {\n    performVotePost(documentId: $documentId, voteType: $voteType) {\n      document {\n        ...WithVotePost\n      }\n      showVotingPatternWarning\n    }\n  }\n"): Documents["\n  mutation HomeDesignPerformVotePost($documentId: String, $voteType: String) {\n    performVotePost(documentId: $documentId, voteType: $voteType) {\n      document {\n        ...WithVotePost\n      }\n      showVotingPatternWarning\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation HomeDesignPerformVoteComment($documentId: String, $voteType: String) {\n    performVoteComment(documentId: $documentId, voteType: $voteType) {\n      document {\n        ...WithVoteComment\n      }\n      showVotingPatternWarning\n    }\n  }\n"): Documents["\n  mutation HomeDesignPerformVoteComment($documentId: String, $voteType: String) {\n    performVoteComment(documentId: $documentId, voteType: $voteType) {\n      document {\n        ...WithVoteComment\n      }\n      showVotingPatternWarning\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostExcerpt($documentId: String, $hash: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...HighlightWithHash\n      }\n    }\n  }\n"): Documents["\n  query PostExcerpt($documentId: String, $hash: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...HighlightWithHash\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query AllTagsActivityFeed($limit: Int, $cutoff: Date, $offset: Int) {\n    AllTagsActivityFeed(limit: $limit, cutoff: $cutoff, offset: $offset) {\n      __typename\n      cutoff\n      endOffset\n      results {\n        type\n        tagCreated {\n          ...TagCreationHistoryFragment\n        }\n        tagRevision {\n          ...RevisionTagFragment\n        }\n        tagDiscussionComment {\n          ...CommentsListWithParentMetadata\n        }\n      }\n    }\n  }\n"): Documents["\n  query AllTagsActivityFeed($limit: Int, $cutoff: Date, $offset: Int) {\n    AllTagsActivityFeed(limit: $limit, cutoff: $cutoff, offset: $offset) {\n      __typename\n      cutoff\n      endOffset\n      results {\n        type\n        tagCreated {\n          ...TagCreationHistoryFragment\n        }\n        tagRevision {\n          ...RevisionTagFragment\n        }\n        tagDiscussionComment {\n          ...CommentsListWithParentMetadata\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query TagHistoryFeed($limit: Int, $cutoff: Date, $offset: Int, $tagId: String!, $options: JSON) {\n    TagHistoryFeed(limit: $limit, cutoff: $cutoff, offset: $offset, tagId: $tagId, options: $options) {\n      __typename\n      cutoff\n      endOffset\n      results {\n        type\n        tagCreated {\n          ...TagHistoryFragment\n        }\n        tagRevision {\n          ...RevisionHistoryEntry\n        }\n        lensRevision {\n          ...RevisionHistoryEntry\n        }\n        summaryRevision {\n          ...RevisionHistorySummaryEdit\n        }\n        tagApplied {\n          ...TagRelHistoryFragment\n        }\n        tagDiscussionComment {\n          ...CommentsList\n        }\n        wikiMetadataChanged {\n          ...FieldChangeFragment\n        }\n        lensOrSummaryMetadataChanged {\n          ...FieldChangeFragment\n        }\n      }\n    }\n  }\n"): Documents["\n  query TagHistoryFeed($limit: Int, $cutoff: Date, $offset: Int, $tagId: String!, $options: JSON) {\n    TagHistoryFeed(limit: $limit, cutoff: $cutoff, offset: $offset, tagId: $tagId, options: $options) {\n      __typename\n      cutoff\n      endOffset\n      results {\n        type\n        tagCreated {\n          ...TagHistoryFragment\n        }\n        tagRevision {\n          ...RevisionHistoryEntry\n        }\n        lensRevision {\n          ...RevisionHistoryEntry\n        }\n        summaryRevision {\n          ...RevisionHistorySummaryEdit\n        }\n        tagApplied {\n          ...TagRelHistoryFragment\n        }\n        tagDiscussionComment {\n          ...CommentsList\n        }\n        wikiMetadataChanged {\n          ...FieldChangeFragment\n        }\n        lensOrSummaryMetadataChanged {\n          ...FieldChangeFragment\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query RecentDiscussionFeed($limit: Int, $cutoff: Date, $offset: Int, $af: Boolean, $commentsLimit: Int, $maxAgeHours: Int, $tagCommentsLimit: Int) {\n    RecentDiscussionFeed(limit: $limit, cutoff: $cutoff, offset: $offset, af: $af) {\n      __typename\n      cutoff\n      endOffset\n      results {\n        type\n        postCommented {\n          ...PostsRecentDiscussion\n        }\n        shortformCommented {\n          ...ShortformRecentDiscussion\n        }\n        tagDiscussed {\n          ...TagRecentDiscussion\n        }\n        tagRevised {\n          ...RecentDiscussionRevisionTagFragment\n        }\n      }\n    }\n  }\n"): Documents["\n  query RecentDiscussionFeed($limit: Int, $cutoff: Date, $offset: Int, $af: Boolean, $commentsLimit: Int, $maxAgeHours: Int, $tagCommentsLimit: Int) {\n    RecentDiscussionFeed(limit: $limit, cutoff: $cutoff, offset: $offset, af: $af) {\n      __typename\n      cutoff\n      endOffset\n      results {\n        type\n        postCommented {\n          ...PostsRecentDiscussion\n        }\n        shortformCommented {\n          ...ShortformRecentDiscussion\n        }\n        tagDiscussed {\n          ...TagRecentDiscussion\n        }\n        tagRevised {\n          ...RecentDiscussionRevisionTagFragment\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UltraFeed($limit: Int, $cutoff: Date, $offset: Int, $sessionId: String, $settings: JSON, $filterSettings: JSON) {\n    UltraFeed(limit: $limit, cutoff: $cutoff, offset: $offset, sessionId: $sessionId, settings: $settings, filterSettings: $filterSettings) {\n      __typename\n      cutoff\n      endOffset\n      results {\n        type\n        feedCommentThread {\n          ...FeedCommentThreadFragment\n        }\n        feedPost {\n          ...FeedPostFragment\n        }\n        feedSpotlight {\n          ...FeedSpotlightFragment\n        }\n        feedSubscriptionSuggestions {\n          ...FeedSubscriptionSuggestionsFragment\n        }\n        feedMarker {\n          ...FeedMarkerFragment\n        }\n      }\n    }\n  }\n"): Documents["\n  query UltraFeed($limit: Int, $cutoff: Date, $offset: Int, $sessionId: String, $settings: JSON, $filterSettings: JSON) {\n    UltraFeed(limit: $limit, cutoff: $cutoff, offset: $offset, sessionId: $sessionId, settings: $settings, filterSettings: $filterSettings) {\n      __typename\n      cutoff\n      endOffset\n      results {\n        type\n        feedCommentThread {\n          ...FeedCommentThreadFragment\n        }\n        feedPost {\n          ...FeedPostFragment\n        }\n        feedSpotlight {\n          ...FeedSpotlightFragment\n        }\n        feedSubscriptionSuggestions {\n          ...FeedSubscriptionSuggestionsFragment\n        }\n        feedMarker {\n          ...FeedMarkerFragment\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UltraFeedSubscriptions($limit: Int, $cutoff: Date, $offset: Int, $settings: JSON) {\n    UltraFeedSubscriptions(limit: $limit, cutoff: $cutoff, offset: $offset, settings: $settings) {\n      __typename\n      cutoff\n      endOffset\n      results {\n        type\n        feedCommentThread {\n          ...FeedCommentThreadFragment\n        }\n        feedPost {\n          ...FeedPostFragment\n        }\n        feedSubscriptionSuggestions {\n          ...FeedSubscriptionSuggestionsFragment\n        }\n        feedMarker {\n          ...FeedMarkerFragment\n        }\n      }\n    }\n  }\n"): Documents["\n  query UltraFeedSubscriptions($limit: Int, $cutoff: Date, $offset: Int, $settings: JSON) {\n    UltraFeedSubscriptions(limit: $limit, cutoff: $cutoff, offset: $offset, settings: $settings) {\n      __typename\n      cutoff\n      endOffset\n      results {\n        type\n        feedCommentThread {\n          ...FeedCommentThreadFragment\n        }\n        feedPost {\n          ...FeedPostFragment\n        }\n        feedSubscriptionSuggestions {\n          ...FeedSubscriptionSuggestionsFragment\n        }\n        feedMarker {\n          ...FeedMarkerFragment\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UserContentFeed($userId: String!, $limit: Int, $cutoff: Date, $offset: Int, $sortBy: String, $filter: String) {\n    UserContentFeed(userId: $userId, limit: $limit, cutoff: $cutoff, offset: $offset, sortBy: $sortBy, filter: $filter) {\n      __typename\n      cutoff\n      endOffset\n      results {\n        type\n        userPost {\n          ...PostsListWithVotes\n        }\n        profileComment {\n          ...CommentsList\n          post {\n            ...PostsListWithVotes\n          }\n        }\n        shortformComment {\n          ...CommentsList\n          post {\n            ...PostsListWithVotes\n          }\n        }\n        wikiEdit {\n          ...RevisionTagFragment\n        }\n      }\n    }\n  }\n"): Documents["\n  query UserContentFeed($userId: String!, $limit: Int, $cutoff: Date, $offset: Int, $sortBy: String, $filter: String) {\n    UserContentFeed(userId: $userId, limit: $limit, cutoff: $cutoff, offset: $offset, sortBy: $sortBy, filter: $filter) {\n      __typename\n      cutoff\n      endOffset\n      results {\n        type\n        userPost {\n          ...PostsListWithVotes\n        }\n        profileComment {\n          ...CommentsList\n          post {\n            ...PostsListWithVotes\n          }\n        }\n        shortformComment {\n          ...CommentsList\n          post {\n            ...PostsListWithVotes\n          }\n        }\n        wikiEdit {\n          ...RevisionTagFragment\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ElicitBlockData($questionId: String) {\n    ElicitBlockData(questionId: $questionId) {\n      _id\n      title\n      notes\n      resolvesBy\n      resolution\n      predictions {\n        _id,\n        predictionId,\n        prediction,\n        createdAt,\n        notes,\n        sourceUrl,\n        sourceId,\n        binaryQuestionId\n        creator {\n          _id,\n          displayName,\n          sourceUserId\n          lwUser {\n            ...UsersMinimumInfo\n          }\n        }\n      }\n    }\n  }\n"): Documents["\n  query ElicitBlockData($questionId: String) {\n    ElicitBlockData(questionId: $questionId) {\n      _id\n      title\n      notes\n      resolvesBy\n      resolution\n      predictions {\n        _id,\n        predictionId,\n        prediction,\n        createdAt,\n        notes,\n        sourceUrl,\n        sourceId,\n        binaryQuestionId\n        creator {\n          _id,\n          displayName,\n          sourceUserId\n          lwUser {\n            ...UsersMinimumInfo\n          }\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation ElicitPrediction($questionId:String, $prediction: Int) {\n    MakeElicitPrediction(questionId:$questionId, prediction: $prediction) {\n      _id\n      title\n      notes\n      resolvesBy\n      resolution\n      predictions {\n        _id,\n        predictionId,\n        prediction,\n        createdAt,\n        notes,\n        sourceUrl,\n        sourceId,\n        binaryQuestionId\n        creator {\n          _id,\n          displayName,\n          sourceUserId\n          lwUser {\n            ...UsersMinimumInfo\n          }\n        }\n      }\n    }\n  }\n"): Documents["\n  mutation ElicitPrediction($questionId:String, $prediction: Int) {\n    MakeElicitPrediction(questionId:$questionId, prediction: $prediction) {\n      _id\n      title\n      notes\n      resolvesBy\n      resolution\n      predictions {\n        _id,\n        predictionId,\n        prediction,\n        createdAt,\n        notes,\n        sourceUrl,\n        sourceId,\n        binaryQuestionId\n        creator {\n          _id,\n          displayName,\n          sourceUserId\n          lwUser {\n            ...UsersMinimumInfo\n          }\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query IframeWidgetSrcdocQuery($widgetId: String!) {\n    iframeWidgetSrcdoc(selector: {_id: $widgetId}) {\n      result {\n        _id\n        html\n      }\n    }\n  }\n"): Documents["\n  query IframeWidgetSrcdocQuery($widgetId: String!) {\n    iframeWidgetSrcdoc(selector: {_id: $widgetId}) {\n      result {\n        _id\n        html\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query RecentlyActiveDialogues($limit: Int) {\n      RecentlyActiveDialogues(limit: $limit) {\n        results {\n          ...PostsListWithVotes\n        }\n      }\n    }\n  "): Documents["\n    query RecentlyActiveDialogues($limit: Int) {\n      RecentlyActiveDialogues(limit: $limit) {\n        results {\n          ...PostsListWithVotes\n        }\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query MyDialogues($limit: Int) {\n      MyDialogues(limit: $limit) {\n        results {\n          ...PostsListWithVotes\n        }\n      }\n    }\n  "): Documents["\n    query MyDialogues($limit: Int) {\n      MyDialogues(limit: $limit) {\n        results {\n          ...PostsListWithVotes\n        }\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query DialoguesPage($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsListWithVotes\n      }\n    }\n  }\n"): Documents["\n  query DialoguesPage($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsListWithVotes\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updatePostBanUserFromPostDropdownItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsPage\n      }\n    }\n  }\n"): Documents["\n  mutation updatePostBanUserFromPostDropdownItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsPage\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query CommentActions($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsDetails\n      }\n    }\n  }\n"): Documents["\n  query CommentActions($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsDetails\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateCommentEditQuickTakeTagsDialog($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n"): Documents["\n  mutation updateCommentEditQuickTakeTagsDialog($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation lockThread($commentId: String!, $until: String) {\n      lockThread(commentId: $commentId, until: $until)\n    }\n  "): Documents["\n    mutation lockThread($commentId: String!, $until: String) {\n      lockThread(commentId: $commentId, until: $until)\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation unlockThread($commentId: String!) {\n      unlockThread(commentId: $commentId)\n    }\n  "): Documents["\n    mutation unlockThread($commentId: String!) {\n      unlockThread(commentId: $commentId)\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation alignmentComment($commentId: String!, $af: Boolean!) {\n    alignmentComment(commentId: $commentId, af: $af) {\n      ...CommentsList\n    }\n  }\n"): Documents["\n  mutation alignmentComment($commentId: String!, $af: Boolean!) {\n    alignmentComment(commentId: $commentId, af: $af) {\n      ...CommentsList\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateCommentMoveToAnswersDropdownItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n"): Documents["\n  mutation updateCommentMoveToAnswersDropdownItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateCommentPinToProfileDropdownItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n"): Documents["\n  mutation updateCommentPinToProfileDropdownItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateCommentRetractCommentDropdownItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n"): Documents["\n  mutation updateCommentRetractCommentDropdownItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateCommentShortformFrontpageDropdownItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n"): Documents["\n  mutation updateCommentShortformFrontpageDropdownItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateCommentToggleIsModeratorCommentDropdownItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n"): Documents["\n  mutation updateCommentToggleIsModeratorCommentDropdownItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation moderateComment($commentId: String, $deleted: Boolean, $deletedReason: String, $deletedPublic: Boolean) {\n      moderateComment(commentId: $commentId, deleted: $deleted, deletedReason: $deletedReason, deletedPublic: $deletedPublic) {\n        ...CommentsList\n      }\n    }\n  "): Documents["\n    mutation moderateComment($commentId: String, $deleted: Boolean, $deletedReason: String, $deletedPublic: Boolean) {\n      moderateComment(commentId: $commentId, deleted: $deleted, deletedReason: $deletedReason, deletedPublic: $deletedPublic) {\n        ...CommentsList\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUserApproveNewUserDropdownItem($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n"): Documents["\n  mutation updateUserApproveNewUserDropdownItem($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updatePostDeleteDraftDropdownItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  mutation updatePostDeleteDraftDropdownItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updatePostExcludeFromRecommendationsDropdownItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  mutation updatePostExcludeFromRecommendationsDropdownItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostLLMScoreQuery($postId: String!) {\n    post(selector: { _id: $postId }) {\n      result {\n        _id\n        contents {\n          _id\n          html\n        }\n        automatedContentEvaluations {\n          ...AutomatedContentEvaluationsFragment\n        }\n      }\n    }\n  }\n"): Documents["\n  query PostLLMScoreQuery($postId: String!) {\n    post(selector: { _id: $postId }) {\n      result {\n        _id\n        contents {\n          _id\n          html\n        }\n        automatedContentEvaluations {\n          ...AutomatedContentEvaluationsFragment\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query llmPolicyViolationTemplateQuery($selector: SelectorInput) {\n    moderationTemplate(selector: $selector) {\n      result {\n        ...ModerationTemplateFragment\n      }\n    }\n  }\n"): Documents["\n  query llmPolicyViolationTemplateQuery($selector: SelectorInput) {\n    moderationTemplate(selector: $selector) {\n      result {\n        ...ModerationTemplateFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation unlistLlmPost($postId: String!, $modCommentHtml: String!) {\n    unlistLlmPost(postId: $postId, modCommentHtml: $modCommentHtml)\n  }\n"): Documents["\n  mutation unlistLlmPost($postId: String!, $modCommentHtml: String!) {\n    unlistLlmPost(postId: $postId, modCommentHtml: $modCommentHtml)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation unapproveUserLlmPolicyViolation($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"): Documents["\n  mutation unapproveUserLlmPolicyViolation($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation markAsReadOrUnread($postId: String, $isRead: Boolean) {\n      markAsReadOrUnread(postId: $postId, isRead: $isRead)\n    }\n  "): Documents["\n    mutation markAsReadOrUnread($postId: String, $isRead: Boolean) {\n      markAsReadOrUnread(postId: $postId, isRead: $isRead)\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updatePostMoveToDraftDropdownItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  mutation updatePostMoveToDraftDropdownItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updatePostMoveToFrontpageDropdownItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  mutation updatePostMoveToFrontpageDropdownItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updatePostResyncRssDropdownItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsEdit\n      }\n    }\n  }\n"): Documents["\n  mutation updatePostResyncRssDropdownItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query getRssPostChanges($postId: String!) {\n      RssPostChanges(postId: $postId) {\n        isChanged\n        newHtml\n        htmlDiff\n      }\n    }\n  "): Documents["\n    query getRssPostChanges($postId: String!) {\n      RssPostChanges(postId: $postId) {\n        isChanged\n        newHtml\n        htmlDiff\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUserShortformDropdownItem($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n"): Documents["\n  mutation updateUserShortformDropdownItem($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation setPostSuggestedForCurationSuggestCuratedDropdownItem($postId: String!, $suggested: Boolean!) {\n    setPostSuggestedForCuration(postId: $postId, suggested: $suggested) {\n      ...PostsList\n    }\n  }\n"): Documents["\n  mutation setPostSuggestedForCurationSuggestCuratedDropdownItem($postId: String!, $suggested: Boolean!) {\n    setPostSuggestedForCuration(postId: $postId, suggested: $suggested) {\n      ...PostsList\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation setIsHidden($postId: String!, $isHidden: Boolean!) {\n      setIsHidden(postId: $postId, isHidden: $isHidden) {\n        ...UsersCurrent\n      }\n    }\n  "): Documents["\n    mutation setIsHidden($postId: String!, $isHidden: Boolean!) {\n      setIsHidden(postId: $postId, isHidden: $isHidden) {\n        ...UsersCurrent\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostCKPostEditorQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsMinimumInfo\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostCKPostEditorQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsMinimumInfo\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation sendNewDialogueMessageNotification($postId: String!, $dialogueHtml: String!) {\n      sendNewDialogueMessageNotification(postId: $postId, dialogueHtml: $dialogueHtml)\n    }\n  "): Documents["\n    mutation sendNewDialogueMessageNotification($postId: String!, $dialogueHtml: String!) {\n      sendNewDialogueMessageNotification(postId: $postId, dialogueHtml: $dialogueHtml)\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updatePostEditTitle($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsMinimumInfo\n      }\n    }\n  }\n"): Documents["\n  mutation updatePostEditTitle($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsMinimumInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiRevisionPostVersionHistoryQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionMetadataWithChangeMetrics\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiRevisionPostVersionHistoryQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionMetadataWithChangeMetrics\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostVersionHistory($documentId: String) {\n    revision(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...RevisionDisplay\n        ...RevisionMetadata\n      }\n    }\n  }\n"): Documents["\n  query PostVersionHistory($documentId: String) {\n    revision(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...RevisionDisplay\n        ...RevisionMetadata\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation revertPostToRevision($postId: String!, $revisionId: String!) {\n      revertPostToRevision(postId: $postId, revisionId: $revisionId) {\n        ...PostsEdit\n      }\n    }\n  "): Documents["\n    mutation revertPostToRevision($postId: String!, $revisionId: String!) {\n      revertPostToRevision(postId: $postId, revisionId: $revisionId) {\n        ...PostsEdit\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PresenceList($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"): Documents["\n  query PresenceList($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiRevisionTagVersionHistoryQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionMetadataWithChangeMetrics\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiRevisionTagVersionHistoryQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionMetadataWithChangeMetrics\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query TagVersionHistory($documentId: String) {\n    revision(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...RevisionDisplay\n      }\n    }\n  }\n"): Documents["\n  query TagVersionHistory($documentId: String) {\n    revision(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...RevisionDisplay\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation revertToRevision($tagId: String!, $revertToRevisionId: String!, $contributorsLimit: Int) {\n      revertTagToRevision(tagId: $tagId, revertToRevisionId: $revertToRevisionId) {\n        ...TagPageFragment\n      }\n    }\n  "): Documents["\n    mutation revertToRevision($tagId: String!, $revertToRevisionId: String!, $contributorsLimit: Int) {\n      revertTagToRevision(tagId: $tagId, revertToRevisionId: $revertToRevisionId) {\n        ...TagPageFragment\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createElicitQuestionCreateClaimDialog($data: CreateElicitQuestionDataInput!) {\n    createElicitQuestion(data: $data) {\n      data {\n        ...ElicitQuestionFragment\n      }\n    }\n  }\n"): Documents["\n  mutation createElicitQuestionCreateClaimDialog($data: CreateElicitQuestionDataInput!) {\n    createElicitQuestion(data: $data) {\n      data {\n        ...ElicitQuestionFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query LlmModelOptions {\n    LlmModelOptions\n  }\n"): Documents["\n  query LlmModelOptions {\n    LlmModelOptions\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query ConvertDocument($document: JSON, $targetFormat: String) {\n      convertDocument(document: $document, targetFormat: $targetFormat)\n    }\n  "): Documents["\n    query ConvertDocument($document: JSON, $targetFormat: String) {\n      convertDocument(document: $document, targetFormat: $targetFormat)\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query FMCrosspostControl($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersCrosspostInfo\n      }\n    }\n  }\n"): Documents["\n  query FMCrosspostControl($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersCrosspostInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation unlinkCrossposter {\n      unlinkCrossposter\n    }\n  "): Documents["\n    mutation unlinkCrossposter {\n      unlinkCrossposter\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ImageUpload($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"): Documents["\n  query ImageUpload($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPodcastEpisodePodcastEpisodeInputQuery($selector: PodcastEpisodeSelector, $limit: Int, $enableTotal: Boolean) {\n    podcastEpisodes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PodcastEpisodeFull\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPodcastEpisodePodcastEpisodeInputQuery($selector: PodcastEpisodeSelector, $limit: Int, $enableTotal: Boolean) {\n    podcastEpisodes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PodcastEpisodeFull\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPodcastPodcastEpisodeInputQuery($selector: PodcastSelector, $limit: Int, $enableTotal: Boolean) {\n    podcasts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PodcastSelect\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPodcastPodcastEpisodeInputQuery($selector: PodcastSelector, $limit: Int, $enableTotal: Boolean) {\n    podcasts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PodcastSelect\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createPodcastEpisodePodcastEpisodeInput($data: CreatePodcastEpisodeDataInput!) {\n    createPodcastEpisode(data: $data) {\n      data {\n        ...PodcastEpisodeCreateFragment\n      }\n    }\n  }\n"): Documents["\n  mutation createPodcastEpisodePodcastEpisodeInput($data: CreatePodcastEpisodeDataInput!) {\n    createPodcastEpisode(data: $data) {\n      data {\n        ...PodcastEpisodeCreateFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiLocalgroupSelectLocalgroupQuery($selector: LocalgroupSelector, $limit: Int, $enableTotal: Boolean) {\n    localgroups(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...localGroupsBase\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiLocalgroupSelectLocalgroupQuery($selector: LocalgroupSelector, $limit: Int, $enableTotal: Boolean) {\n    localgroups(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...localGroupsBase\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SequencesListEditorItem($documentId: String) {\n    sequence(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...SequencesPageFragment\n      }\n    }\n  }\n"): Documents["\n  query SequencesListEditorItem($documentId: String) {\n    sequence(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...SequencesPageFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SingleTagItem($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagBasicInfo\n      }\n    }\n  }\n"): Documents["\n  query SingleTagItem($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagBasicInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SingleUsersItem($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersProfile\n      }\n    }\n  }\n"): Documents["\n  query SingleUsersItem($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersProfile\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query TagSelect($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagBasicInfo\n      }\n    }\n  }\n"): Documents["\n  query TagSelect($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagBasicInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query MultiPostAnalyticsQuery($userId: String, $postIds: [String], $sortBy: String, $desc: Boolean, $limit: Int) {\n      MultiPostAnalytics(userId: $userId, postIds: $postIds, sortBy: $sortBy, desc: $desc, limit: $limit) {\n        posts {\n          _id\n          title\n          slug\n          postedAt\n          views\n          uniqueViews\n          reads\n          meanReadingTime\n          karma\n          comments\n        }\n        totalCount\n      }\n    }\n  "): Documents["\n    query MultiPostAnalyticsQuery($userId: String, $postIds: [String], $sortBy: String, $desc: Boolean, $limit: Int) {\n      MultiPostAnalytics(userId: $userId, postIds: $postIds, sortBy: $sortBy, desc: $desc, limit: $limit) {\n        posts {\n          _id\n          title\n          slug\n          postedAt\n          views\n          uniqueViews\n          reads\n          meanReadingTime\n          karma\n          comments\n        }\n        totalCount\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query AnalyticsSeriesQuery($userId: String, $postIds: [String], $startDate: Date, $endDate: Date) {\n      AnalyticsSeries(userId: $userId, postIds: $postIds, startDate: $startDate, endDate: $endDate) {\n        date\n        views\n        reads\n        karma\n        comments\n      }\n    }\n  "): Documents["\n    query AnalyticsSeriesQuery($userId: String, $postIds: [String], $startDate: Date, $endDate: Date) {\n      AnalyticsSeries(userId: $userId, postIds: $postIds, startDate: $startDate, endDate: $endDate) {\n        date\n        views\n        reads\n        karma\n        comments\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiBookmarkuseBookmarkQuery($selector: BookmarkSelector, $limit: Int, $enableTotal: Boolean) {\n    bookmarks(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...BookmarksMinimumInfoFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiBookmarkuseBookmarkQuery($selector: BookmarkSelector, $limit: Int, $enableTotal: Boolean) {\n    bookmarks(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...BookmarksMinimumInfoFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation SetIsBookmarkedMutation($input: SetIsBookmarkedInput!) {\n      setIsBookmarked(input: $input) {\n        data {\n          ...BookmarksMinimumInfoFragment\n        }\n      }\n    }\n  "): Documents["\n    mutation SetIsBookmarkedMutation($input: SetIsBookmarkedInput!) {\n      setIsBookmarked(input: $input) {\n        data {\n          ...BookmarksMinimumInfoFragment\n        }\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query reviewVotesForPostAndUser($postId: String!, $userId: String!) {\n    reviewVotes(selector: { reviewVotesForPostAndUser: { postId: $postId, userId: $userId } }, limit: 1) {\n      results {\n        _id\n        qualitativeScore\n        quadraticScore\n      }\n    }\n  }\n"): Documents["\n  query reviewVotesForPostAndUser($postId: String!, $userId: String!) {\n    reviewVotes(selector: { reviewVotesForPostAndUser: { postId: $postId, userId: $userId } }, limit: 1) {\n      results {\n        _id\n        qualitativeScore\n        quadraticScore\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n      mutation UserExpandFrontpageSection($section: String!, $expanded: Boolean!) {\n        UserExpandFrontpageSection(section: $section, expanded: $expanded)\n      }\n    "): Documents["\n      mutation UserExpandFrontpageSection($section: String!, $expanded: Boolean!) {\n        UserExpandFrontpageSection(section: $section, expanded: $expanded)\n      }\n    "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiTagfilterSettingsQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagBasicInfo\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiTagfilterSettingsQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagBasicInfo\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation initiateConversation($participantIds: [String!]!, $af: Boolean, $moderator: Boolean) {\n      initiateConversation(participantIds: $participantIds, af: $af, moderator: $moderator) {\n        ...ConversationsMinimumInfo\n      }\n    }\n  "): Documents["\n    mutation initiateConversation($participantIds: [String!]!, $af: Boolean, $moderator: Boolean) {\n      initiateConversation(participantIds: $participantIds, af: $af, moderator: $moderator) {\n        ...ConversationsMinimumInfo\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n      mutation markConversationRead($conversationId: String!) {\n        markConversationRead(conversationId: $conversationId)\n      }\n    "): Documents["\n      mutation markConversationRead($conversationId: String!) {\n        markConversationRead(conversationId: $conversationId)\n      }\n    "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentModerationSidebarQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshineCommentsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentModerationSidebarQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshineCommentsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiSubscriptionuseNotifyMeQuery($selector: SubscriptionSelector, $limit: Int, $enableTotal: Boolean) {\n    subscriptions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SubscriptionState\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiSubscriptionuseNotifyMeQuery($selector: SubscriptionSelector, $limit: Int, $enableTotal: Boolean) {\n    subscriptions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SubscriptionState\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createSubscriptionuseNotifyMe($data: CreateSubscriptionDataInput!) {\n    createSubscription(data: $data) {\n      data {\n        ...SubscriptionState\n      }\n    }\n  }\n"): Documents["\n  mutation createSubscriptionuseNotifyMe($data: CreateSubscriptionDataInput!) {\n    createSubscription(data: $data) {\n      data {\n        ...SubscriptionState\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query PostAnalyticsQuery($postId: String!) {\n      PostAnalytics(postId: $postId) {\n        allViews\n        uniqueClientViews\n        uniqueClientViews10Sec\n        medianReadingTime\n        uniqueClientViews5Min\n        uniqueClientViewsSeries {\n          date\n          uniqueClientViews\n        }\n      }\n    }\n  "): Documents["\n    query PostAnalyticsQuery($postId: String!) {\n      PostAnalytics(postId: $postId) {\n        allViews\n        uniqueClientViews\n        uniqueClientViews10Sec\n        medianReadingTime\n        uniqueClientViews5Min\n        uniqueClientViewsSeries {\n          date\n          uniqueClientViews\n        }\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsPreviewTooltipSingle($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  query PostsPreviewTooltipSingle($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostusePublishedPostsQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshinePostsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostusePublishedPostsQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshinePostsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation increasePostViewCountMutation($postId: String) {\n      increasePostViewCount(postId: $postId)\n    }\n  "): Documents["\n    mutation increasePostViewCountMutation($postId: String) {\n      increasePostViewCount(postId: $postId)\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation markPostCommentsRead($postId: String!) {\n      markPostCommentsRead(postId: $postId)\n    }\n  "): Documents["\n    mutation markPostCommentsRead($postId: String!) {\n      markPostCommentsRead(postId: $postId)\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation RefreshDbSettings {\n      RefreshDbSettings\n    }\n  "): Documents["\n    mutation RefreshDbSettings {\n      RefreshDbSettings\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiModerationTemplateRejectContentDialogQuery($selector: ModerationTemplateSelector, $limit: Int, $enableTotal: Boolean) {\n    moderationTemplates(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ModerationTemplateFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiModerationTemplateRejectContentDialogQuery($selector: ModerationTemplateSelector, $limit: Int, $enableTotal: Boolean) {\n    moderationTemplates(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ModerationTemplateFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation rejectPostMutation($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...SunshinePostsList\n      }\n    }\n  }\n"): Documents["\n  mutation rejectPostMutation($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...SunshinePostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation rejectCommentMutation($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsListWithParentMetadata\n      }\n    }\n  }\n"): Documents["\n  mutation rejectCommentMutation($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsListWithParentMetadata\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiMultiDocumentuseTagOrLensQuery($selector: MultiDocumentSelector, $limit: Int, $enableTotal: Boolean) {\n    multiDocuments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...MultiDocumentParentDocument\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiMultiDocumentuseTagOrLensQuery($selector: MultiDocumentSelector, $limit: Int, $enableTotal: Boolean) {\n    multiDocuments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...MultiDocumentParentDocument\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query UnreadNotificationCountQuery {\n      unreadNotificationCounts {\n        unreadNotifications\n        unreadPrivateMessages\n        faviconBadgeNumber\n        checkedAt\n      }\n    }\n  "): Documents["\n    query UnreadNotificationCountQuery {\n      unreadNotificationCounts {\n        unreadNotifications\n        unreadPrivateMessages\n        faviconBadgeNumber\n        checkedAt\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUseruseUpdateCurrentUser($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n"): Documents["\n  mutation updateUseruseUpdateCurrentUser($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUseruseUpdateGlossaryPinnedState($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n"): Documents["\n  mutation updateUseruseUpdateGlossaryPinnedState($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UserClientIdsInfoQuery($userId: String) {\n    user(selector: { _id: $userId }) {\n      result {\n        ...UserClientIdsInfo\n      }\n    }\n  }\n"): Documents["\n  query UserClientIdsInfoQuery($userId: String) {\n    user(selector: { _id: $userId }) {\n      result {\n        ...UserClientIdsInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiJargonTermGlossaryEditFormQuery($selector: JargonTermSelector, $limit: Int, $enableTotal: Boolean) {\n    jargonTerms(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...JargonTerms\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiJargonTermGlossaryEditFormQuery($selector: JargonTermSelector, $limit: Int, $enableTotal: Boolean) {\n    jargonTerms(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...JargonTerms\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateJargonTermGlossaryEditForm1($selector: SelectorInput!, $data: UpdateJargonTermDataInput!) {\n    updateJargonTerm(selector: $selector, data: $data) {\n      data {\n        ...JargonTerms\n      }\n    }\n  }\n"): Documents["\n  mutation updateJargonTermGlossaryEditForm1($selector: SelectorInput!, $data: UpdateJargonTermDataInput!) {\n    updateJargonTerm(selector: $selector, data: $data) {\n      data {\n        ...JargonTerms\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updatePostGlossaryEditForm($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsEdit\n      }\n    }\n  }\n"): Documents["\n  mutation updatePostGlossaryEditForm($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation getNewJargonTerms($postId: String!, $glossaryPrompt: String, $examplePost: String, $exampleTerm: String, $exampleAltTerm: String, $exampleDefinition: String) {\n      getNewJargonTerms(postId: $postId, glossaryPrompt: $glossaryPrompt, examplePost: $examplePost, exampleTerm: $exampleTerm, exampleAltTerm: $exampleAltTerm, exampleDefinition: $exampleDefinition) {\n        ...JargonTerms\n      }\n    }\n  "): Documents["\n    mutation getNewJargonTerms($postId: String!, $glossaryPrompt: String, $examplePost: String, $exampleTerm: String, $exampleAltTerm: String, $exampleDefinition: String) {\n      getNewJargonTerms(postId: $postId, glossaryPrompt: $glossaryPrompt, examplePost: $examplePost, exampleTerm: $exampleTerm, exampleAltTerm: $exampleAltTerm, exampleDefinition: $exampleDefinition) {\n        ...JargonTerms\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostGlossaryEditorPageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean, $version: String) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsEditQueryFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostGlossaryEditorPageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean, $version: String) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsEditQueryFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateJargonTermJargonEditorRow($selector: SelectorInput!, $data: UpdateJargonTermDataInput!) {\n    updateJargonTerm(selector: $selector, data: $data) {\n      data {\n        ...JargonTerms\n      }\n    }\n  }\n"): Documents["\n  mutation updateJargonTermJargonEditorRow($selector: SelectorInput!, $data: UpdateJargonTermDataInput!) {\n    updateJargonTerm(selector: $selector, data: $data) {\n      data {\n        ...JargonTerms\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateJargonTermJargonTermForm($selector: SelectorInput!, $data: UpdateJargonTermDataInput!) {\n    updateJargonTerm(selector: $selector, data: $data) {\n      data {\n        ...JargonTerms\n      }\n    }\n  }\n"): Documents["\n  mutation updateJargonTermJargonTermForm($selector: SelectorInput!, $data: UpdateJargonTermDataInput!) {\n    updateJargonTerm(selector: $selector, data: $data) {\n      data {\n        ...JargonTerms\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createJargonTermJargonTermForm($data: CreateJargonTermDataInput!) {\n    createJargonTerm(data: $data) {\n      data {\n        ...JargonTerms\n      }\n    }\n  }\n"): Documents["\n  mutation createJargonTermJargonTermForm($data: CreateJargonTermDataInput!) {\n    createJargonTerm(data: $data) {\n      data {\n        ...JargonTerms\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query getPostsWithApprovedJargon($limit: Int!) {\n      PostsWithApprovedJargon(limit: $limit) {\n        results {\n          post {\n            ...PostsListWithVotes\n          }\n          jargonTerms {\n            ...JargonTerms\n          }\n        }\n      }\n    }\n  "): Documents["\n    query getPostsWithApprovedJargon($limit: Int!) {\n      PostsWithApprovedJargon(limit: $limit) {\n        results {\n          post {\n            ...PostsListWithVotes\n          }\n          jargonTerms {\n            ...JargonTerms\n          }\n        }\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentAutocompleteModelSettingsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentAutocompleteModelSettingsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostAutocompleteModelSettingsQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostAutocompleteModelSettingsQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiLlmConversationLlmChatWrapperQuery($selector: LlmConversationSelector, $limit: Int, $enableTotal: Boolean) {\n    llmConversations(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...LlmConversationsFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiLlmConversationLlmChatWrapperQuery($selector: LlmConversationSelector, $limit: Int, $enableTotal: Boolean) {\n    llmConversations(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...LlmConversationsFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateLlmConversationLlmChatWrapper($selector: SelectorInput!, $data: UpdateLlmConversationDataInput!) {\n    updateLlmConversation(selector: $selector, data: $data) {\n      data {\n        ...LlmConversationsFragment\n      }\n    }\n  }\n"): Documents["\n  mutation updateLlmConversationLlmChatWrapper($selector: SelectorInput!, $data: UpdateLlmConversationDataInput!) {\n    updateLlmConversation(selector: $selector, data: $data) {\n      data {\n        ...LlmConversationsFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query LlmChatWrapper($documentId: String) {\n    llmConversation(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...LlmConversationsWithMessagesFragment\n      }\n    }\n  }\n"): Documents["\n  query LlmChatWrapper($documentId: String) {\n    llmConversation(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...LlmConversationsWithMessagesFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiLlmConversationLlmConversationsViewingPageQuery($selector: LlmConversationSelector, $limit: Int, $enableTotal: Boolean) {\n    llmConversations(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...LlmConversationsViewingPageFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiLlmConversationLlmConversationsViewingPageQuery($selector: LlmConversationSelector, $limit: Int, $enableTotal: Boolean) {\n    llmConversations(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...LlmConversationsViewingPageFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query LlmConversationsViewingPage($documentId: String) {\n    llmConversation(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...LlmConversationsWithMessagesFragment\n      }\n    }\n  }\n"): Documents["\n  query LlmConversationsViewingPage($documentId: String) {\n    llmConversation(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...LlmConversationsWithMessagesFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query LlmRunPageQuery($runId: String!) {\n    llmRun(selector: { _id: $runId }) {\n      result {\n        ...LlmRunPageFragment\n      }\n    }\n  }\n"): Documents["\n  query LlmRunPageQuery($runId: String!) {\n    llmRun(selector: { _id: $runId }) {\n      result {\n        ...LlmRunPageFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query LlmRunPageCommentQuery($documentId: String) {\n    comment(selector: { _id: $documentId }) {\n      result {\n        ...CommentsList\n        contents {\n          triggerText: plaintextMainText\n        }\n      }\n    }\n  }\n"): Documents["\n  query LlmRunPageCommentQuery($documentId: String) {\n    comment(selector: { _id: $documentId }) {\n      result {\n        ...CommentsList\n        contents {\n          triggerText: plaintextMainText\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUserLayout($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n"): Documents["\n  mutation updateUserLayout($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query HocuspocusAuthQuery($collectionName: String, $documentId: String, $linkSharingKey: String) {\n    HocuspocusAuth(collectionName: $collectionName, documentId: $documentId, linkSharingKey: $linkSharingKey) {\n      token\n    }\n  }\n"): Documents["\n  query HocuspocusAuthQuery($collectionName: String, $documentId: String, $linkSharingKey: String) {\n    HocuspocusAuth(collectionName: $collectionName, documentId: $documentId, linkSharingKey: $linkSharingKey) {\n      token\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query GetReviewResultsTableData($year: Int!) {\n    ReviewResultsTableData(year: $year) {\n      year\n      results {\n        rank\n        title\n        postUrl\n        authorName\n        coauthorNames\n        votes\n      }\n    }\n  }\n"): Documents["\n  query GetReviewResultsTableData($year: Int!) {\n    ReviewResultsTableData(year: $year) {\n      year\n      results {\n        rank\n        title\n        postUrl\n        authorName\n        coauthorNames\n        votes\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query CrossSiteLinkPreviewWithImageDimensionsQuery($url: String!, $forceRefetch: Boolean) {\n    crossSiteLinkPreview(url: $url, forceRefetch: $forceRefetch, includeDebug: false) {\n      title\n      imageUrl\n      imageWidth\n      imageHeight\n      html\n      error\n      status\n      fetchedAt\n      nextRefreshAt\n    }\n  }\n"): Documents["\n  query CrossSiteLinkPreviewWithImageDimensionsQuery($url: String!, $forceRefetch: Boolean) {\n    crossSiteLinkPreview(url: $url, forceRefetch: $forceRefetch, includeDebug: false) {\n      title\n      imageUrl\n      imageWidth\n      imageHeight\n      html\n      error\n      status\n      fetchedAt\n      nextRefreshAt\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query CrossSiteLinkPreviewDebugQuery($url: String!, $forceRefetch: Boolean) {\n    crossSiteLinkPreview(url: $url, forceRefetch: $forceRefetch, includeDebug: true) {\n      title\n      imageUrl\n      imageWidth\n      imageHeight\n      html\n      error\n      status\n      fetchedAt\n      nextRefreshAt\n      debugTitleSource\n      debugImageSource\n      debugHtmlSource\n    }\n  }\n"): Documents["\n  query CrossSiteLinkPreviewDebugQuery($url: String!, $forceRefetch: Boolean) {\n    crossSiteLinkPreview(url: $url, forceRefetch: $forceRefetch, includeDebug: true) {\n      title\n      imageUrl\n      imageWidth\n      imageHeight\n      html\n      error\n      status\n      fetchedAt\n      nextRefreshAt\n      debugTitleSource\n      debugImageSource\n      debugHtmlSource\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SequencePreview($documentId: String, $allowNull: Boolean) {\n    sequence(input: { selector: { documentId: $documentId }, allowNull: $allowNull }) {\n      result {\n        ...SequenceSummaryFragment\n      }\n    }\n  }\n"): Documents["\n  query SequencePreview($documentId: String, $allowNull: Boolean) {\n    sequence(input: { selector: { documentId: $documentId }, allowNull: $allowNull }) {\n      result {\n        ...SequenceSummaryFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostLinkPreviewComment($documentId: String, $allowNull: Boolean) {\n    comment(input: { selector: { documentId: $documentId }, allowNull: $allowNull }) {\n      result {\n        ...CommentsList\n      }\n    }\n  }\n"): Documents["\n  query PostLinkPreviewComment($documentId: String, $allowNull: Boolean) {\n    comment(input: { selector: { documentId: $documentId }, allowNull: $allowNull }) {\n      result {\n        ...CommentsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostLinkPreviewPost($documentId: String, $allowNull: Boolean) {\n    post(input: { selector: { documentId: $documentId }, allowNull: $allowNull }) {\n      result {\n        ...PostsListForLinkPreview\n      }\n    }\n  }\n"): Documents["\n  query PostLinkPreviewPost($documentId: String, $allowNull: Boolean) {\n    post(input: { selector: { documentId: $documentId }, allowNull: $allowNull }) {\n      result {\n        ...PostsListForLinkPreview\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query ArbitalPageRequest($arbitalSlug: String!) {\n      ArbitalPageData(pageAlias: $arbitalSlug) {\n        title\n        html\n      }\n    }\n  "): Documents["\n    query ArbitalPageRequest($arbitalSlug: String!) {\n      ArbitalPageData(pageAlias: $arbitalSlug) {\n        title\n        html\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UserLinkPreview($slug: String!) {\n    users(selector: { usersProfile: { slug: $slug } }, limit: 1, enableTotal: false) {\n      results {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"): Documents["\n  query UserLinkPreview($slug: String!) {\n    users(selector: { usersProfile: { slug: $slug } }, limit: 1, enableTotal: false) {\n      results {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiUserCommunityMapQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersMapEntry\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiUserCommunityMapQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersMapEntry\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiLocalgroupCommunityMapQuery($selector: LocalgroupSelector, $limit: Int, $enableTotal: Boolean) {\n    localgroups(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...localGroupsHomeFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiLocalgroupCommunityMapQuery($selector: LocalgroupSelector, $limit: Int, $enableTotal: Boolean) {\n    localgroups(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...localGroupsHomeFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostCommunityMapQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostCommunityMapQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateLocalgroupGroupFormDialog($selector: SelectorInput!, $data: UpdateLocalgroupDataInput!) {\n    updateLocalgroup(selector: $selector, data: $data) {\n      data {\n        ...localGroupsHomeFragment\n      }\n    }\n  }\n"): Documents["\n  mutation updateLocalgroupGroupFormDialog($selector: SelectorInput!, $data: UpdateLocalgroupDataInput!) {\n    updateLocalgroup(selector: $selector, data: $data) {\n      data {\n        ...localGroupsHomeFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createLocalgroupGroupFormDialog($data: CreateLocalgroupDataInput!) {\n    createLocalgroup(data: $data) {\n      data {\n        ...localGroupsHomeFragment\n      }\n    }\n  }\n"): Documents["\n  mutation createLocalgroupGroupFormDialog($data: CreateLocalgroupDataInput!) {\n    createLocalgroup(data: $data) {\n      data {\n        ...localGroupsHomeFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query GroupFormDialog($documentId: String) {\n    localgroup(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...localGroupsEdit\n      }\n    }\n  }\n"): Documents["\n  query GroupFormDialog($documentId: String) {\n    localgroup(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...localGroupsEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostLocalGroupPageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostLocalGroupPageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query LocalGroupPage($documentId: String) {\n    localgroup(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...localGroupsHomeFragment\n      }\n    }\n  }\n"): Documents["\n  query LocalGroupPage($documentId: String) {\n    localgroup(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...localGroupsHomeFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiSubscriptionLocalGroupSubscribersQuery($selector: SubscriptionSelector, $limit: Int, $enableTotal: Boolean) {\n    subscriptions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...MembersOfGroupFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiSubscriptionLocalGroupSubscribersQuery($selector: SubscriptionSelector, $limit: Int, $enableTotal: Boolean) {\n    subscriptions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...MembersOfGroupFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiLocalgroupLocalGroupsListQuery($selector: LocalgroupSelector, $limit: Int, $enableTotal: Boolean) {\n    localgroups(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...localGroupsHomeFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiLocalgroupLocalGroupsListQuery($selector: LocalgroupSelector, $limit: Int, $enableTotal: Boolean) {\n    localgroups(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...localGroupsHomeFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SetPersonalMapLocationDialog($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersEdit\n      }\n    }\n  }\n"): Documents["\n  query SetPersonalMapLocationDialog($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostTabNavigationEventsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SidebarEvent\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostTabNavigationEventsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SidebarEvent\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiMessageConversationContentsQuery($selector: MessageSelector, $limit: Int, $enableTotal: Boolean) {\n    messages(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...messageListFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiMessageConversationContentsQuery($selector: MessageSelector, $limit: Int, $enableTotal: Boolean) {\n    messages(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...messageListFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateConversationInboxNavigation($selector: SelectorInput!, $data: UpdateConversationDataInput!) {\n    updateConversation(selector: $selector, data: $data) {\n      data {\n        ...ConversationsList\n      }\n    }\n  }\n"): Documents["\n  mutation updateConversationInboxNavigation($selector: SelectorInput!, $data: UpdateConversationDataInput!) {\n    updateConversation(selector: $selector, data: $data) {\n      data {\n        ...ConversationsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiMessageConversationPreviewQuery($selector: MessageSelector, $limit: Int, $enableTotal: Boolean) {\n    messages(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...messageListFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiMessageConversationPreviewQuery($selector: MessageSelector, $limit: Int, $enableTotal: Boolean) {\n    messages(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...messageListFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query singleMessageConversationPreviewQuery($documentId: String) {\n    message(selector: { documentId: $documentId }) {\n      result {\n        ...messageListFragment\n      }\n    }\n  }\n"): Documents["\n  query singleMessageConversationPreviewQuery($documentId: String) {\n    message(selector: { documentId: $documentId }) {\n      result {\n        ...messageListFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ConversationPreview($documentId: String) {\n    conversation(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...ConversationsList\n      }\n    }\n  }\n"): Documents["\n  query ConversationPreview($documentId: String) {\n    conversation(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...ConversationsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateConversationConversationTitleEditForm($selector: SelectorInput!, $data: UpdateConversationDataInput!) {\n    updateConversation(selector: $selector, data: $data) {\n      data {\n        ...ConversationsList\n      }\n    }\n  }\n"): Documents["\n  mutation updateConversationConversationTitleEditForm($selector: SelectorInput!, $data: UpdateConversationDataInput!) {\n    updateConversation(selector: $selector, data: $data) {\n      data {\n        ...ConversationsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiConversationFriendlyInboxQuery($selector: ConversationSelector, $limit: Int, $enableTotal: Boolean) {\n    conversations(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ConversationsListWithReadStatus\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiConversationFriendlyInboxQuery($selector: ConversationSelector, $limit: Int, $enableTotal: Boolean) {\n    conversations(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ConversationsListWithReadStatus\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query FriendlyInbox($documentId: String) {\n    conversation(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...ConversationsListWithReadStatus\n      }\n    }\n  }\n"): Documents["\n  query FriendlyInbox($documentId: String) {\n    conversation(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...ConversationsListWithReadStatus\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query MessageUserGetUserBySlug($slug: String!) {\n    GetUserBySlug(slug: $slug) {\n      ...UsersMinimumInfo\n    }\n  }\n"): Documents["\n  query MessageUserGetUserBySlug($slug: String!) {\n    GetUserBySlug(slug: $slug) {\n      ...UsersMinimumInfo\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createMessageMessagesNewForm($data: CreateMessageDataInput!) {\n    createMessage(data: $data) {\n      data {\n        ...messageListFragment\n      }\n    }\n  }\n"): Documents["\n  mutation createMessageMessagesNewForm($data: CreateMessageDataInput!) {\n    createMessage(data: $data) {\n      data {\n        ...messageListFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query MessagesNewForm($documentId: String) {\n    moderationTemplate(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...ModerationTemplateFragment\n      }\n    }\n  }\n"): Documents["\n  query MessagesNewForm($documentId: String) {\n    moderationTemplate(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...ModerationTemplateFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateModerationTemplateModerationTemplateForm($selector: SelectorInput!, $data: UpdateModerationTemplateDataInput!) {\n    updateModerationTemplate(selector: $selector, data: $data) {\n      data {\n        ...ModerationTemplateFragment\n      }\n    }\n  }\n"): Documents["\n  mutation updateModerationTemplateModerationTemplateForm($selector: SelectorInput!, $data: UpdateModerationTemplateDataInput!) {\n    updateModerationTemplate(selector: $selector, data: $data) {\n      data {\n        ...ModerationTemplateFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createModerationTemplateModerationTemplateForm($data: CreateModerationTemplateDataInput!) {\n    createModerationTemplate(data: $data) {\n      data {\n        ...ModerationTemplateFragment\n      }\n    }\n  }\n"): Documents["\n  mutation createModerationTemplateModerationTemplateForm($data: CreateModerationTemplateDataInput!) {\n    createModerationTemplate(data: $data) {\n      data {\n        ...ModerationTemplateFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiModerationTemplateModerationTemplatesPageQuery($selector: ModerationTemplateSelector, $limit: Int, $enableTotal: Boolean) {\n    moderationTemplates(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ModerationTemplateFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiModerationTemplateModerationTemplatesPageQuery($selector: ModerationTemplateSelector, $limit: Int, $enableTotal: Boolean) {\n    moderationTemplates(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ModerationTemplateFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation PreviewNarrationNamePronunciationMutation($userId: String!, $pronunciation: String!) {\n    previewNarrationNamePronunciation(userId: $userId, pronunciation: $pronunciation)\n  }\n"): Documents["\n  mutation PreviewNarrationNamePronunciationMutation($userId: String!, $pronunciation: String!) {\n    previewNarrationNamePronunciation(userId: $userId, pronunciation: $pronunciation)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query NarrationOptionsQuery {\n    narrationOptions {\n      voices {\n        voiceId\n        name\n        description\n        previewUrl\n      }\n      adminOptions {\n        voices {\n          voiceId\n          name\n          description\n          previewUrl\n        }\n        models {\n          modelId\n          name\n        }\n      }\n    }\n  }\n"): Documents["\n  query NarrationOptionsQuery {\n    narrationOptions {\n      voices {\n        voiceId\n        name\n        description\n        previewUrl\n      }\n      adminOptions {\n        voices {\n          voiceId\n          name\n          description\n          previewUrl\n        }\n        models {\n          modelId\n          name\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query NarrationSelectableVoicesQuery {\n    narrationSelectableVoices {\n      voiceId\n      name\n      description\n      previewUrl\n    }\n  }\n"): Documents["\n  query NarrationSelectableVoicesQuery {\n    narrationSelectableVoices {\n      voiceId\n      name\n      description\n      previewUrl\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation PrepareNarrationMutation($postId: String!) {\n    prepareNarration(postId: $postId) {\n      ...NarrationScriptFragment\n    }\n  }\n"): Documents["\n  mutation PrepareNarrationMutation($postId: String!) {\n    prepareNarration(postId: $postId) {\n      ...NarrationScriptFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation PrepareCommentNarrationMutation($commentId: String!) {\n    prepareCommentNarration(commentId: $commentId) {\n      ...NarrationScriptFragment\n    }\n  }\n"): Documents["\n  mutation PrepareCommentNarrationMutation($commentId: String!) {\n    prepareCommentNarration(commentId: $commentId) {\n      ...NarrationScriptFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation GenerateNarrationSegmentAudioMutation($narrationSegmentId: String!, $voice: NarrationVoiceChoiceInput!) {\n    generateNarrationSegmentAudio(narrationSegmentId: $narrationSegmentId, voice: $voice) {\n      ...NarrationSegmentAudioFragment\n    }\n  }\n"): Documents["\n  mutation GenerateNarrationSegmentAudioMutation($narrationSegmentId: String!, $voice: NarrationVoiceChoiceInput!) {\n    generateNarrationSegmentAudio(narrationSegmentId: $narrationSegmentId, voice: $voice) {\n      ...NarrationSegmentAudioFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation AlignNarrationRecordingMutation($narrationScriptId: String!) {\n    alignNarrationRecording(narrationScriptId: $narrationScriptId) {\n      ...NarrationRecordingAlignmentFragment\n    }\n  }\n"): Documents["\n  mutation AlignNarrationRecordingMutation($narrationScriptId: String!) {\n    alignNarrationRecording(narrationScriptId: $narrationScriptId) {\n      ...NarrationRecordingAlignmentFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query NarrationSegmentAudiosQuery($narrationScriptId: String!, $voice: NarrationVoiceChoiceInput!) {\n    narrationSegmentAudios(narrationScriptId: $narrationScriptId, voice: $voice) {\n      ...NarrationSegmentAudioFragment\n    }\n  }\n"): Documents["\n  query NarrationSegmentAudiosQuery($narrationScriptId: String!, $voice: NarrationVoiceChoiceInput!) {\n    narrationSegmentAudios(narrationScriptId: $narrationScriptId, voice: $voice) {\n      ...NarrationSegmentAudioFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query CommentOnYourDraftNotificationHover($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsMinimumInfo\n      }\n    }\n  }\n"): Documents["\n  query CommentOnYourDraftNotificationHover($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsMinimumInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation GenerateAiDigestEmailSamplesMutation(\n    $userSlug: String!\n    $count: Int\n    $countsTowardHistory: Boolean\n  ) {\n    GenerateAiDigestIssues(\n      userSlug: $userSlug\n      count: $count\n      countsTowardHistory: $countsTowardHistory\n    )\n  }\n"): Documents["\n  mutation GenerateAiDigestEmailSamplesMutation(\n    $userSlug: String!\n    $count: Int\n    $countsTowardHistory: Boolean\n  ) {\n    GenerateAiDigestIssues(\n      userSlug: $userSlug\n      count: $count\n      countsTowardHistory: $countsTowardHistory\n    )\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query DigestPreviewReaderQuery($userSlug: String!) {\n    users(selector: { usersProfile: { slug: $userSlug } }, limit: 1, enableTotal: false) {\n      results {\n        _id\n      }\n    }\n  }\n"): Documents["\n  query DigestPreviewReaderQuery($userSlug: String!) {\n    users(selector: { usersProfile: { slug: $userSlug } }, limit: 1, enableTotal: false) {\n      results {\n        _id\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query AiDigestEmailSamplesQuery($recipientId: String!, $limit: Int) {\n    aiDigestIssues(\n      selector: { recipientIssues: { recipientId: $recipientId } }\n      limit: $limit\n      enableTotal: false\n    ) {\n      results {\n        ...AiDigestIssuesList\n      }\n    }\n  }\n"): Documents["\n  query AiDigestEmailSamplesQuery($recipientId: String!, $limit: Int) {\n    aiDigestIssues(\n      selector: { recipientIssues: { recipientId: $recipientId } }\n      limit: $limit\n      enableTotal: false\n    ) {\n      results {\n        ...AiDigestIssuesList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation ClearAiDigestEmailSampleHistoryMutation($userSlug: String!, $days: Int!) {\n    ClearAiDigestRecommendationHistory(userSlug: $userSlug, days: $days)\n  }\n"): Documents["\n  mutation ClearAiDigestEmailSampleHistoryMutation($userSlug: String!, $days: Int!) {\n    ClearAiDigestRecommendationHistory(userSlug: $userSlug, days: $days)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query AiDigestEmailSamplePreviewQuery($issueId: String!) {\n    AiDigestEmailSamplePreview(issueId: $issueId) {\n      email {\n        to\n        subject\n        html\n        text\n      }\n      durationMs\n      calls {\n        purpose\n        modelId\n        promptVersion\n        systemPrompt\n        prompt\n        inputTokenCount\n        outputTokenCount\n        uncachedInputTokenCount\n        cacheReadInputTokenCount\n        cacheWriteInputTokenCount\n        costUsd\n        toolCalls {\n          toolName\n          input\n        }\n      }\n    }\n  }\n"): Documents["\n  query AiDigestEmailSamplePreviewQuery($issueId: String!) {\n    AiDigestEmailSamplePreview(issueId: $issueId) {\n      email {\n        to\n        subject\n        html\n        text\n      }\n      durationMs\n      calls {\n        purpose\n        modelId\n        promptVersion\n        systemPrompt\n        prompt\n        inputTokenCount\n        outputTokenCount\n        uncachedInputTokenCount\n        cacheReadInputTokenCount\n        cacheWriteInputTokenCount\n        costUsd\n        toolCalls {\n          toolName\n          input\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n      query EmailPreviewQuery($notificationIds: [String], $postId: String) {\n        EmailPreview(notificationIds: $notificationIds, postId: $postId) { to subject html text }\n      }\n  "): Documents["\n      query EmailPreviewQuery($notificationIds: [String], $postId: String) {\n        EmailPreview(notificationIds: $notificationIds, postId: $postId) { to subject html text }\n      }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation SendEmailPreviewToSelf($input: AdminSendTestEmailInput!) {\n    adminSendTestEmail(input: $input) {\n      ok\n      status\n      email\n    }\n  }\n"): Documents["\n  mutation SendEmailPreviewToSelf($input: AdminSendTestEmailInput!) {\n    adminSendTestEmail(input: $input) {\n      ok\n      status\n      email\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiNotificationNotificationsListQuery($selector: NotificationSelector, $limit: Int, $enableTotal: Boolean) {\n    notifications(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...NotificationsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiNotificationNotificationsListQuery($selector: NotificationSelector, $limit: Int, $enableTotal: Boolean) {\n    notifications(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...NotificationsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query NotificationsMenuButton($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UserKarmaChanges\n      }\n    }\n  }\n"): Documents["\n  query NotificationsMenuButton($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UserKarmaChanges\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query TagRelNotificationItem($documentId: String) {\n    tagRel(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagRelFragment\n      }\n    }\n  }\n"): Documents["\n  query TagRelNotificationItem($documentId: String) {\n    tagRel(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagRelFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query TypoSuggestionHoverQuery($suggestionId: String) {\n    typoSuggestion(selector: { _id: $suggestionId }) {\n      result {\n        ...TypoSuggestionsDefaultFragment\n      }\n    }\n  }\n"): Documents["\n  query TypoSuggestionHoverQuery($suggestionId: String) {\n    typoSuggestion(selector: { _id: $suggestionId }) {\n      result {\n        ...TypoSuggestionsDefaultFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation acceptTypoSuggestionFromHover($suggestionId: String!, $mode: TypoAcceptMode!) {\n    acceptTypoSuggestion(suggestionId: $suggestionId, mode: $mode) {\n      ...TypoSuggestionsDefaultFragment\n    }\n  }\n"): Documents["\n  mutation acceptTypoSuggestionFromHover($suggestionId: String!, $mode: TypoAcceptMode!) {\n    acceptTypoSuggestion(suggestionId: $suggestionId, mode: $mode) {\n      ...TypoSuggestionsDefaultFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation rejectTypoSuggestionFromHover($suggestionId: String!) {\n    rejectTypoSuggestion(suggestionId: $suggestionId) {\n      ...TypoSuggestionsDefaultFragment\n    }\n  }\n"): Documents["\n  mutation rejectTypoSuggestionFromHover($suggestionId: String!) {\n    rejectTypoSuggestion(suggestionId: $suggestionId) {\n      ...TypoSuggestionsDefaultFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiUserAdminPaymentsPageQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersProfile\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiUserAdminPaymentsPageQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersProfile\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUserEditPaymentInfoPage($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersEdit\n      }\n    }\n  }\n"): Documents["\n  mutation updateUserEditPaymentInfoPage($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query AddToCalendarButton($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsPlaintextDescription\n      }\n    }\n  }\n"): Documents["\n  query AddToCalendarButton($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsPlaintextDescription\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation getClaudeAccessLink {\n    getClaudeAccessLink\n  }\n"): Documents["\n  mutation getClaudeAccessLink {\n    getClaudeAccessLink\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostCurrentOpenThreadPageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsMinimumInfo\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostCurrentOpenThreadPageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsMinimumInfo\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostDraftsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostDraftsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updatePostDraftsList($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  mutation updatePostDraftsList($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query latestGoogleDocMetadataSidebar($postId: String!) {\n    latestGoogleDocMetadata(postId: $postId)\n  }\n"): Documents["\n  query latestGoogleDocMetadataSidebar($postId: String!) {\n    latestGoogleDocMetadata(postId: $postId)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation ImportGoogleDocSidebar($fileUrl: String!, $postId: String) {\n    ImportGoogleDoc(fileUrl: $fileUrl, postId: $postId) {\n      ...PostsBase\n    }\n  }\n"): Documents["\n  mutation ImportGoogleDocSidebar($fileUrl: String!, $postId: String) {\n    ImportGoogleDoc(fileUrl: $fileUrl, postId: $postId) {\n      ...PostsBase\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation ConvertDocumentEditorType($documentId: String!, $collectionName: ConvertibleCollectionName!, $fieldName: String!, $document: JSON!, $targetFormat: String!) {\n    convertDocumentEditorType(documentId: $documentId, collectionName: $collectionName, fieldName: $fieldName, document: $document, targetFormat: $targetFormat)\n  }\n"): Documents["\n  mutation ConvertDocumentEditorType($documentId: String!, $collectionName: ConvertibleCollectionName!, $fieldName: String!, $document: JSON!, $targetFormat: String!) {\n    convertDocumentEditorType(documentId: $documentId, collectionName: $collectionName, fieldName: $fieldName, document: $document, targetFormat: $targetFormat)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updatePostExternalPostImporter($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  mutation updatePostExternalPostImporter($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createCommentExternalPostImporter($data: CreateCommentDataInput!) {\n    createComment(data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n"): Documents["\n  mutation createCommentExternalPostImporter($data: CreateCommentDataInput!) {\n    createComment(data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation importUrlAsDraftPost($url: String!) {\n      importUrlAsDraftPost(url: $url) {\n        alreadyExists\n        post {\n          _id\n          slug\n          title\n          content\n          url\n          postedAt\n          createdAt\n          modifiedAt\n          userId\n          draft\n          coauthorUserIds\n        }\n      }\n    }\n  "): Documents["\n    mutation importUrlAsDraftPost($url: String!) {\n      importUrlAsDraftPost(url: $url) {\n        alreadyExists\n        post {\n          _id\n          slug\n          title\n          content\n          url\n          postedAt\n          createdAt\n          modifiedAt\n          userId\n          draft\n          coauthorUserIds\n        }\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query FeedPostsHighlight($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsExpandedHighlight\n      }\n    }\n  }\n"): Documents["\n  query FeedPostsHighlight($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsExpandedHighlight\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query getRecombeeLatestPosts($limit: Int, $settings: JSON) {\n    RecombeeLatestPosts(limit: $limit, settings: $settings) {\n      results {\n        post {\n          ...PostsListWithVotes\n        }\n        scenario\n        recommId\n        generatedAt\n        curated\n        stickied\n      }\n    }\n  }\n"): Documents["\n  query getRecombeeLatestPosts($limit: Int, $settings: JSON) {\n    RecombeeLatestPosts(limit: $limit, settings: $settings) {\n      results {\n        post {\n          ...PostsListWithVotes\n        }\n        scenario\n        recommId\n        generatedAt\n        curated\n        stickied\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query getRecombeeHybridPosts($limit: Int, $settings: JSON) {\n    RecombeeHybridPosts(limit: $limit, settings: $settings) {\n      results {\n        post {\n          ...PostsListWithVotes\n        }\n        scenario\n        recommId\n        generatedAt\n        curated\n        stickied\n      }\n    }\n  }\n"): Documents["\n  query getRecombeeHybridPosts($limit: Int, $settings: JSON) {\n    RecombeeHybridPosts(limit: $limit, settings: $settings) {\n      results {\n        post {\n          ...PostsListWithVotes\n        }\n        scenario\n        recommId\n        generatedAt\n        curated\n        stickied\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query getClassicFrontpagePosts($limit: Int, $settings: JSON) {\n    ClassicFrontpagePosts(limit: $limit, settings: $settings) {\n      results {\n        post {\n          ...PostsListWithVotes\n        }\n        scenario\n        recommId\n        generatedAt\n        curated\n        stickied\n      }\n    }\n  }\n"): Documents["\n  query getClassicFrontpagePosts($limit: Int, $settings: JSON) {\n    ClassicFrontpagePosts(limit: $limit, settings: $settings) {\n      results {\n        post {\n          ...PostsListWithVotes\n        }\n        scenario\n        recommId\n        generatedAt\n        curated\n        stickied\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostLWPostsByVoteQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostLWPostsByVoteQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createPostNewDialogueDialog($data: CreatePostDataInput!) {\n    createPost(data: $data) {\n      data {\n        ...PostsEdit\n      }\n    }\n  }\n"): Documents["\n  mutation createPostNewDialogueDialog($data: CreatePostDataInput!) {\n    createPost(data: $data) {\n      data {\n        ...PostsEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updatePostPostForm($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsEditMutationFragment\n      }\n      crosspostUpdateWarning\n    }\n  }\n"): Documents["\n  mutation updatePostPostForm($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsEditMutationFragment\n      }\n      crosspostUpdateWarning\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createPostPostForm($data: CreatePostDataInput!) {\n    createPost(data: $data) {\n      data {\n        ...PostsEditMutationFragment\n      }\n    }\n  }\n"): Documents["\n  mutation createPostPostForm($data: CreatePostDataInput!) {\n    createPost(data: $data) {\n      data {\n        ...PostsEditMutationFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiUserMostValuablePostPostMostValuableCheckboxQuery($selector: UserMostValuablePostSelector, $limit: Int, $enableTotal: Boolean) {\n    userMostValuablePosts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UserMostValuablePostInfo\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiUserMostValuablePostPostMostValuableCheckboxQuery($selector: UserMostValuablePostSelector, $limit: Int, $enableTotal: Boolean) {\n    userMostValuablePosts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UserMostValuablePostInfo\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUserMostValuablePostPostMostValuableCheckbox($selector: SelectorInput!, $data: UpdateUserMostValuablePostDataInput!) {\n    updateUserMostValuablePost(selector: $selector, data: $data) {\n      data {\n        ...UserMostValuablePostInfo\n      }\n    }\n  }\n"): Documents["\n  mutation updateUserMostValuablePostPostMostValuableCheckbox($selector: SelectorInput!, $data: UpdateUserMostValuablePostDataInput!) {\n    updateUserMostValuablePost(selector: $selector, data: $data) {\n      data {\n        ...UserMostValuablePostInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createUserMostValuablePostPostMostValuableCheckbox($data: CreateUserMostValuablePostDataInput!) {\n    createUserMostValuablePost(data: $data) {\n      data {\n        ...UserMostValuablePostInfo\n      }\n    }\n  }\n"): Documents["\n  mutation createUserMostValuablePostPostMostValuableCheckbox($data: CreateUserMostValuablePostDataInput!) {\n    createUserMostValuablePost(data: $data) {\n      data {\n        ...UserMostValuablePostInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostPostsByVoteQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostPostsByVoteQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiVotePostsByVoteWrapperQuery($selector: VoteSelector, $limit: Int, $enableTotal: Boolean) {\n    votes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UserVotes\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiVotePostsByVoteWrapperQuery($selector: VoteSelector, $limit: Int, $enableTotal: Boolean) {\n    votes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UserVotes\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiRevisionPostsCompareRevisionsQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionHistoryEntry\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiRevisionPostsCompareRevisionsQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionHistoryEntry\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsCompareRevisions($documentId: String, $sequenceId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsWithNavigation\n      }\n    }\n  }\n"): Documents["\n  query PostsCompareRevisions($documentId: String, $sequenceId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsWithNavigation\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentPostsDialogItemNewCommentsListQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentPostsDialogItemNewCommentsListQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsEditFormUser($documentId: String, $eventForm: Boolean) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersCurrentPostRateLimit\n        hasApprovedContent\n      }\n    }\n  }\n"): Documents["\n  query PostsEditFormUser($documentId: String, $eventForm: Boolean) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersCurrentPostRateLimit\n        hasApprovedContent\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query LinkSharingEditQuery($postId: String!, $linkSharingKey: String!, $version: String) {\n    getLinkSharedPost(postId: $postId, linkSharingKey: $linkSharingKey) {\n      ...PostsEditQueryFragment\n    }\n  }\n"): Documents["\n  query LinkSharingEditQuery($postId: String!, $linkSharingKey: String!, $version: String) {\n    getLinkSharedPost(postId: $postId, linkSharingKey: $linkSharingKey) {\n      ...PostsEditQueryFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsGroupDetails($documentId: String) {\n    localgroup(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...localGroupsHomeFragment\n      }\n    }\n  }\n"): Documents["\n  query PostsGroupDetails($documentId: String) {\n    localgroup(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...localGroupsHomeFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsHighlight($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsExpandedHighlight\n      }\n    }\n  }\n"): Documents["\n  query PostsHighlight($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsExpandedHighlight\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentPostsItemNewCommentsListQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentPostsItemNewCommentsListQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query LatestDialogueMessages($dialogueId: String!, $unreadCount: Int!) {\n      latestDialogueMessages(dialogueId: $dialogueId, numMessages: $unreadCount)\n    }\n  "): Documents["\n    query LatestDialogueMessages($dialogueId: String!, $unreadCount: Int!) {\n      latestDialogueMessages(dialogueId: $dialogueId, numMessages: $unreadCount)\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsItemWrapper($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  query PostsItemWrapper($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query FrontpagePostScoreBreakdown($postId: String!, $filterSettings: JSON!, $scoringOverrides: JSON) {\n    FrontpagePostScoreBreakdown(postId: $postId, filterSettings: $filterSettings, scoringOverrides: $scoringOverrides) {\n      filteredScore\n      additiveTerms {\n        label\n        value\n      }\n      multiplicativeTerms {\n        label\n        value\n      }\n      ageHours\n      ageOffsetHours\n      decayExponent\n      decayDivisor\n      activityFactor\n    }\n  }\n"): Documents["\n  query FrontpagePostScoreBreakdown($postId: String!, $filterSettings: JSON!, $scoringOverrides: JSON) {\n    FrontpagePostScoreBreakdown(postId: $postId, filterSettings: $filterSettings, scoringOverrides: $scoringOverrides) {\n      filteredScore\n      additiveTerms {\n        label\n        value\n      }\n      multiplicativeTerms {\n        label\n        value\n      }\n      ageHours\n      ageOffsetHours\n      decayExponent\n      decayDivisor\n      activityFactor\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createPostPostsNewForm($data: CreatePostDataInput!) {\n    createPost(data: $data) {\n      data {\n        ...PostsEdit\n      }\n    }\n  }\n"): Documents["\n  mutation createPostPostsNewForm($data: CreatePostDataInput!) {\n    createPost(data: $data) {\n      data {\n        ...PostsEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsNewForm4($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersEdit\n      }\n    }\n  }\n"): Documents["\n  query PostsNewForm4($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsNewForm3($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsEditMutationFragment\n      }\n    }\n  }\n"): Documents["\n  query PostsNewForm3($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsEditMutationFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsNewForm2($documentId: String) {\n    localgroup(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...localGroupsIsOnline\n      }\n    }\n  }\n"): Documents["\n  query PostsNewForm2($documentId: String) {\n    localgroup(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...localGroupsIsOnline\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsNewForm1($documentId: String, $version: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsEditQueryFragment\n      }\n    }\n  }\n"): Documents["\n  query PostsNewForm1($documentId: String, $version: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsEditQueryFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsNewForm($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsPage\n      }\n    }\n  }\n"): Documents["\n  query PostsNewForm($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsPage\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiReviewWinnerBestOfLessWrongAnnouncementQuery($selector: ReviewWinnerSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewWinners(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ReviewWinnerAnnouncement\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiReviewWinnerBestOfLessWrongAnnouncementQuery($selector: ReviewWinnerSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewWinners(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ReviewWinnerAnnouncement\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createSplashArtCoordinateImageCropPreview($data: CreateSplashArtCoordinateDataInput!) {\n    createSplashArtCoordinate(data: $data) {\n      data {\n        ...SplashArtCoordinates\n      }\n    }\n  }\n"): Documents["\n  mutation createSplashArtCoordinateImageCropPreview($data: CreateSplashArtCoordinateDataInput!) {\n    createSplashArtCoordinate(data: $data) {\n      data {\n        ...SplashArtCoordinates\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createSplashArtCoordinatePostWithArtGrid($data: CreateSplashArtCoordinateDataInput!) {\n    createSplashArtCoordinate(data: $data) {\n      data {\n        ...SplashArtCoordinatesEdit\n      }\n    }\n  }\n"): Documents["\n  mutation createSplashArtCoordinatePostWithArtGrid($data: CreateSplashArtCoordinateDataInput!) {\n    createSplashArtCoordinate(data: $data) {\n      data {\n        ...SplashArtCoordinatesEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation upscaleReviewWinnerArtPostWithArtGrid($reviewWinnerArtId: String!) {\n    upscaleReviewWinnerArt(reviewWinnerArtId: $reviewWinnerArtId) {\n      ...ReviewWinnerArtImages\n    }\n  }\n"): Documents["\n  mutation upscaleReviewWinnerArtPostWithArtGrid($reviewWinnerArtId: String!) {\n    upscaleReviewWinnerArt(reviewWinnerArtId: $reviewWinnerArtId) {\n      ...ReviewWinnerArtImages\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation flipSplashArtImage($reviewWinnerArtId: String!) {\n      flipSplashArtImage(reviewWinnerArtId: $reviewWinnerArtId)\n    }\n  "): Documents["\n    mutation flipSplashArtImage($reviewWinnerArtId: String!) {\n      flipSplashArtImage(reviewWinnerArtId: $reviewWinnerArtId)\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiReviewWinnerArtSplashImageEditingOptionsQuery($selector: ReviewWinnerArtSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewWinnerArts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ReviewWinnerArtImages\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiReviewWinnerArtSplashImageEditingOptionsQuery($selector: ReviewWinnerArtSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewWinnerArts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ReviewWinnerArtImages\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsPageWrapper1($documentId: String, $sequenceId: String, $version: String) {\n    post(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...PostsWithNavigationAndRevision\n      }\n    }\n  }\n"): Documents["\n  query PostsPageWrapper1($documentId: String, $sequenceId: String, $version: String) {\n    post(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...PostsWithNavigationAndRevision\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsRevisionsList($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsRevisionsList\n      }\n    }\n  }\n"): Documents["\n  query PostsRevisionsList($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsRevisionsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation RegisterRSVP($postId: String, $name: String, $email: String, $private: Boolean, $response: String) {\n        RSVPToEvent(postId: $postId, name: $name, email: $email, private: $private, response: $response) {\n        ...PostsDetails\n        }\n    }\n  "): Documents["\n    mutation RegisterRSVP($postId: String, $name: String, $email: String, $private: Boolean, $response: String) {\n        RSVPToEvent(postId: $postId, name: $name, email: $email, private: $private, response: $response) {\n        ...PostsDetails\n        }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation CancelRSVPToEvent($postId: String, $name: String, $userId: String) {\n    CancelRSVPToEvent(postId: $postId, name: $name, userId: $userId) {\n      ...PostsDetails\n    }\n  }\n"): Documents["\n  mutation CancelRSVPToEvent($postId: String, $name: String, $userId: String) {\n    CancelRSVPToEvent(postId: $postId, name: $name, userId: $userId) {\n      ...PostsDetails\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation RestoreRSVPToEvent($postId: String!, $rsvp: RSVPInput!) {\n    RestoreRSVPToEvent(postId: $postId, rsvp: $rsvp) {\n      ...PostsDetails\n    }\n  }\n"): Documents["\n  mutation RestoreRSVPToEvent($postId: String!, $rsvp: RSVPInput!) {\n    RestoreRSVPToEvent(postId: $postId, rsvp: $rsvp) {\n      ...PostsDetails\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostPreload on Post {\n    ...PostsListWithVotes\n  }\n"): Documents["\n  fragment PostPreload on Post {\n    ...PostsListWithVotes\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SequencePreload on Sequence {\n    ...SequencesPageFragment\n  }\n"): Documents["\n  fragment SequencePreload on Sequence {\n    ...SequencesPageFragment\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query LWPostsPreviewTooltip1($documentId: String, $dialogueMessageId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostWithDialogueMessage\n      }\n    }\n  }\n"): Documents["\n  query LWPostsPreviewTooltip1($documentId: String, $dialogueMessageId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostWithDialogueMessage\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query LWPostsPreviewTooltip($documentId: String, $hash: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...HighlightWithHash\n      }\n    }\n  }\n"): Documents["\n  query LWPostsPreviewTooltip($documentId: String, $hash: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...HighlightWithHash\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsPreviewTooltipSingle4($documentId: String) {\n    tagRel(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagRelFragment\n      }\n    }\n  }\n"): Documents["\n  query PostsPreviewTooltipSingle4($documentId: String) {\n    tagRel(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagRelFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsPreviewTooltipSingle3($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentsList\n      }\n    }\n  }\n"): Documents["\n  query PostsPreviewTooltipSingle3($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsSingleWithoutSlug($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...PostsMinimumInfo\n      }\n    }\n  }\n"): Documents["\n  query PostsSingleWithoutSlug($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...PostsMinimumInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostPostsTimeBlockQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostPostsTimeBlockQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createCommentDialogueSubmit($data: CreateCommentDataInput!) {\n    createComment(data: $data) {\n      data {\n        ...CommentEdit\n      }\n    }\n  }\n"): Documents["\n  mutation createCommentDialogueSubmit($data: CreateCommentDataInput!) {\n    createComment(data: $data) {\n      data {\n        ...CommentEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsEditFormPost($documentId: String, $version: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsEditQueryFragment\n      }\n    }\n  }\n"): Documents["\n  query PostsEditFormPost($documentId: String, $version: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsEditQueryFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentPostsPageQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentPostsPageQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query postCommentsThreadQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query postCommentsThreadQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsPageWrapper($documentId: String, $sequenceId: String) {\n    post(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...PostsWithNavigation\n      }\n    }\n  }\n"): Documents["\n  query PostsPageWrapper($documentId: String, $sequenceId: String) {\n    post(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...PostsWithNavigation\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostPingbacksListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostPingbacksListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentReviewPillContainerQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentWithRepliesFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentReviewPillContainerQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentWithRepliesFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostusePostQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostusePostQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query postsListWithVotes($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query postsListWithVotes($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query postsListTagWithVotes($selector: PostSelector, $limit: Int, $enableTotal: Boolean, $tagId: String) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListTagWithVotes\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query postsListTagWithVotes($selector: PostSelector, $limit: Int, $enableTotal: Boolean, $tagId: String) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListTagWithVotes\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query RapidPostingConfirmationRecentPosts($userId: String!) {\n    posts(selector: { userPosts: { userId: $userId, sortedBy: \"new\", authorIsUnreviewed: null } }, limit: 3) {\n      results {\n        _id\n        postedAt\n        shortform\n        isEvent\n      }\n    }\n  }\n"): Documents["\n  query RapidPostingConfirmationRecentPosts($userId: String!) {\n    posts(selector: { userPosts: { userId: $userId, sortedBy: \"new\", authorIsUnreviewed: null } }, limit: 3) {\n      results {\n        _id\n        postedAt\n        shortform\n        isEvent\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentQuickTakesSectionQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...FrontpageShortformComments\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentQuickTakesSectionQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...FrontpageShortformComments\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostRecentDiscussionThreadsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean, $commentsLimit: Int, $maxAgeHours: Int, $af: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsRecentDiscussion\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostRecentDiscussionThreadsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean, $commentsLimit: Int, $maxAgeHours: Int, $af: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsRecentDiscussion\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query CuratedAndPopularThisWeek($limit: Int, $af: Boolean) {\n      CuratedAndPopularThisWeek(limit: $limit, af: $af) {\n        results {\n          ...PostsListWithVotes\n        }\n      }\n    }\n  "): Documents["\n    query CuratedAndPopularThisWeek($limit: Int, $af: Boolean) {\n      CuratedAndPopularThisWeek(limit: $limit, af: $af) {\n        results {\n          ...PostsListWithVotes\n        }\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostRecommendationsSamplePageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostRecommendationsSamplePageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsListWithVotes\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n      mutation observeRecommendation($postId: String!) {\n        observeRecommendation(postId: $postId)\n      }\n    "): Documents["\n      mutation observeRecommendation($postId: String!) {\n        observeRecommendation(postId: $postId)\n      }\n    "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n      mutation clickRecommendation($postId: String!) {\n        clickRecommendation(postId: $postId)\n      }\n    "): Documents["\n      mutation clickRecommendation($postId: String!) {\n        clickRecommendation(postId: $postId)\n      }\n    "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query ContinueReadingQuery {\n      ContinueReading {\n        sequence {\n          ...SequenceContinueReadingFragment\n        }\n        collection {\n          ...CollectionContinueReadingFragment\n        }\n        nextPost {\n          ...PostsListWithVotes\n        }\n        numRead\n        numTotal\n        lastReadTime\n      }\n    }\n  "): Documents["\n    query ContinueReadingQuery {\n      ContinueReading {\n        sequence {\n          ...SequenceContinueReadingFragment\n        }\n        collection {\n          ...CollectionContinueReadingFragment\n        }\n        nextPost {\n          ...PostsListWithVotes\n        }\n        numRead\n        numTotal\n        lastReadTime\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation dismissRecommendation($postId: String) {\n      dismissRecommendation(postId: $postId)\n    }\n  "): Documents["\n    mutation dismissRecommendation($postId: String) {\n      dismissRecommendation(postId: $postId)\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n      query RecommendationsQuery($count: Int, $algorithm: JSON) {\n        Recommendations(count: $count, algorithm: $algorithm) {\n          ...PostsListWithVotesAndSequence\n        }\n      }\n    "): Documents["\n      query RecommendationsQuery($count: Int, $algorithm: JSON) {\n        Recommendations(count: $count, algorithm: $algorithm) {\n          ...PostsListWithVotesAndSequence\n        }\n      }\n    "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation SaveResearchEnvironment($conversationId: String!, $withConversation: Boolean!) {\n    saveResearchEnvironment(conversationId: $conversationId, withConversation: $withConversation) {\n      data { _id label sourceEventId createdAt }\n    }\n  }\n"): Documents["\n  mutation SaveResearchEnvironment($conversationId: String!, $withConversation: Boolean!) {\n    saveResearchEnvironment(conversationId: $conversationId, withConversation: $withConversation) {\n      data { _id label sourceEventId createdAt }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation MintDevPreviewUrl($conversationId: String!) {\n    mintDevPreviewUrl(conversationId: $conversationId) {\n      url\n    }\n  }\n"): Documents["\n  mutation MintDevPreviewUrl($conversationId: String!) {\n    mintDevPreviewUrl(conversationId: $conversationId) {\n      url\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ResearchSandboxRunning($conversationId: String!) {\n    researchSandboxRunning(conversationId: $conversationId)\n  }\n"): Documents["\n  query ResearchSandboxRunning($conversationId: String!) {\n    researchSandboxRunning(conversationId: $conversationId)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ConversationChatViewInfo($conversationId: String!) {\n    researchConversation(selector: { _id: $conversationId }) {\n      result {\n        _id\n        title\n      }\n    }\n  }\n"): Documents["\n  query ConversationChatViewInfo($conversationId: String!) {\n    researchConversation(selector: { _id: $conversationId }) {\n      result {\n        _id\n        title\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation ContinueResearchConversationFromChatView($conversationId: String!, $promptHtml: String!, $activeDocumentId: String!) {\n    continueResearchConversation(conversationId: $conversationId, promptHtml: $promptHtml, activeDocumentId: $activeDocumentId) {\n      conversationId\n    }\n  }\n"): Documents["\n  mutation ContinueResearchConversationFromChatView($conversationId: String!, $promptHtml: String!, $activeDocumentId: String!) {\n    continueResearchConversation(conversationId: $conversationId, promptHtml: $promptHtml, activeDocumentId: $activeDocumentId) {\n      conversationId\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation CancelResearchConversationFromChatView($conversationId: String!) {\n    cancelResearchConversation(conversationId: $conversationId) {\n      conversationId\n    }\n  }\n"): Documents["\n  mutation CancelResearchConversationFromChatView($conversationId: String!) {\n    cancelResearchConversation(conversationId: $conversationId) {\n      conversationId\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ResearchDocumentQuery($documentId: String!) {\n    researchDocument(selector: { _id: $documentId }) {\n      result {\n        _id\n        title\n        contents {\n          html\n          originalContents {\n            type\n            data\n          }\n        }\n      }\n    }\n  }\n"): Documents["\n  query ResearchDocumentQuery($documentId: String!) {\n    researchDocument(selector: { _id: $documentId }) {\n      result {\n        _id\n        title\n        contents {\n          html\n          originalContents {\n            type\n            data\n          }\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation FireDocumentConversation(\n    $conversationId: String!\n    $projectId: String!\n    $activeDocumentId: String!\n    $promptHtml: String!\n    $baseEnvironmentId: String\n    $runtime: String\n  ) {\n    fireResearchConversation(\n      input: {\n        conversationId: $conversationId\n        projectId: $projectId\n        kind: document\n        activeDocumentId: $activeDocumentId\n        promptHtml: $promptHtml\n        baseEnvironmentId: $baseEnvironmentId\n        runtime: $runtime\n      }\n    ) {\n      conversationId\n    }\n  }\n"): Documents["\n  mutation FireDocumentConversation(\n    $conversationId: String!\n    $projectId: String!\n    $activeDocumentId: String!\n    $promptHtml: String!\n    $baseEnvironmentId: String\n    $runtime: String\n  ) {\n    fireResearchConversation(\n      input: {\n        conversationId: $conversationId\n        projectId: $projectId\n        kind: document\n        activeDocumentId: $activeDocumentId\n        promptHtml: $promptHtml\n        baseEnvironmentId: $baseEnvironmentId\n        runtime: $runtime\n      }\n    ) {\n      conversationId\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ProjectCommentsDocumentsQuery($projectId: String!) {\n    researchDocuments(selector: { byProject: { projectId: $projectId } }, limit: 200) {\n      results { _id title }\n    }\n  }\n"): Documents["\n  query ProjectCommentsDocumentsQuery($projectId: String!) {\n    researchDocuments(selector: { byProject: { projectId: $projectId } }, limit: 200) {\n      results { _id title }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation CreateResearchDocumentSidebar($projectId: String!, $title: String) {\n    createResearchDocument(data: { projectId: $projectId, title: $title }) {\n      data {\n        _id\n        title\n        createdAt\n      }\n    }\n  }\n"): Documents["\n  mutation CreateResearchDocumentSidebar($projectId: String!, $title: String) {\n    createResearchDocument(data: { projectId: $projectId, title: $title }) {\n      data {\n        _id\n        title\n        createdAt\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation RenameResearchDocumentSidebar($id: String!, $title: String) {\n    updateResearchDocument(selector: { _id: $id }, data: { title: $title }) {\n      data {\n        _id\n        title\n      }\n    }\n  }\n"): Documents["\n  mutation RenameResearchDocumentSidebar($id: String!, $title: String) {\n    updateResearchDocument(selector: { _id: $id }, data: { title: $title }) {\n      data {\n        _id\n        title\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation RenameResearchConversationSidebar($id: String!, $title: String) {\n    updateResearchConversation(selector: { _id: $id }, data: { title: $title }) {\n      data {\n        _id\n        title\n      }\n    }\n  }\n"): Documents["\n  mutation RenameResearchConversationSidebar($id: String!, $title: String) {\n    updateResearchConversation(selector: { _id: $id }, data: { title: $title }) {\n      data {\n        _id\n        title\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation SetResearchDocumentIcon($id: String!, $icon: String) {\n    updateResearchDocument(selector: { _id: $id }, data: { icon: $icon }) {\n      data {\n        _id\n        icon\n      }\n    }\n  }\n"): Documents["\n  mutation SetResearchDocumentIcon($id: String!, $icon: String) {\n    updateResearchDocument(selector: { _id: $id }, data: { icon: $icon }) {\n      data {\n        _id\n        icon\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation SetResearchConversationIcon($id: String!, $icon: String) {\n    updateResearchConversation(selector: { _id: $id }, data: { icon: $icon }) {\n      data {\n        _id\n        icon\n      }\n    }\n  }\n"): Documents["\n  mutation SetResearchConversationIcon($id: String!, $icon: String) {\n    updateResearchConversation(selector: { _id: $id }, data: { icon: $icon }) {\n      data {\n        _id\n        icon\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation ReorderResearchDocuments($projectId: String!, $orderedIds: [String!]!) {\n    reorderResearchDocuments(projectId: $projectId, orderedIds: $orderedIds) {\n      success\n    }\n  }\n"): Documents["\n  mutation ReorderResearchDocuments($projectId: String!, $orderedIds: [String!]!) {\n    reorderResearchDocuments(projectId: $projectId, orderedIds: $orderedIds) {\n      success\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation RenameResearchEnvironmentSidebar($id: String!, $label: String!) {\n    updateResearchEnvironment(selector: { _id: $id }, data: { label: $label }) {\n      data {\n        _id\n        label\n      }\n    }\n  }\n"): Documents["\n  mutation RenameResearchEnvironmentSidebar($id: String!, $label: String!) {\n    updateResearchEnvironment(selector: { _id: $id }, data: { label: $label }) {\n      data {\n        _id\n        label\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation ArchiveResearchDocument($id: String!, $archived: Boolean!) {\n    updateResearchDocument(selector: { _id: $id }, data: { archived: $archived }) {\n      data {\n        _id\n        archived\n      }\n    }\n  }\n"): Documents["\n  mutation ArchiveResearchDocument($id: String!, $archived: Boolean!) {\n    updateResearchDocument(selector: { _id: $id }, data: { archived: $archived }) {\n      data {\n        _id\n        archived\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation ArchiveResearchConversation($id: String!, $archived: Boolean!) {\n    updateResearchConversation(selector: { _id: $id }, data: { archived: $archived }) {\n      data {\n        _id\n        archived\n      }\n    }\n  }\n"): Documents["\n  mutation ArchiveResearchConversation($id: String!, $archived: Boolean!) {\n    updateResearchConversation(selector: { _id: $id }, data: { archived: $archived }) {\n      data {\n        _id\n        archived\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation ArchiveResearchEnvironment($id: String!, $archived: Boolean!) {\n    updateResearchEnvironment(selector: { _id: $id }, data: { archived: $archived }) {\n      data {\n        _id\n        archived\n      }\n    }\n  }\n"): Documents["\n  mutation ArchiveResearchEnvironment($id: String!, $archived: Boolean!) {\n    updateResearchEnvironment(selector: { _id: $id }, data: { archived: $archived }) {\n      data {\n        _id\n        archived\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ResearchConversationSidebarStatuses($projectId: String!) {\n    researchConversationSidebarStatuses(projectId: $projectId) {\n      conversationId\n      turnActive\n      lastActivityAt\n      lastReadAt\n    }\n  }\n"): Documents["\n  query ResearchConversationSidebarStatuses($projectId: String!) {\n    researchConversationSidebarStatuses(projectId: $projectId) {\n      conversationId\n      turnActive\n      lastActivityAt\n      lastReadAt\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ResearchProjectListQuery {\n    researchProjects(selector: { default: {} }, limit: 100) {\n      results {\n        _id\n        title\n        description\n        createdAt\n      }\n    }\n  }\n"): Documents["\n  query ResearchProjectListQuery {\n    researchProjects(selector: { default: {} }, limit: 100) {\n      results {\n        _id\n        title\n        description\n        createdAt\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ResearchClaudeTokenStatusQuery($userId: String!) {\n    user(selector: { _id: $userId }) {\n      result {\n        _id\n        hasClaudeCodeOAuthToken\n      }\n    }\n  }\n"): Documents["\n  query ResearchClaudeTokenStatusQuery($userId: String!) {\n    user(selector: { _id: $userId }) {\n      result {\n        _id\n        hasClaudeCodeOAuthToken\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation CreateResearchProject($title: String!, $description: String) {\n    createResearchProject(data: { title: $title, description: $description }) {\n      data {\n        _id\n        title\n        description\n        createdAt\n      }\n    }\n  }\n"): Documents["\n  mutation CreateResearchProject($title: String!, $description: String) {\n    createResearchProject(data: { title: $title, description: $description }) {\n      data {\n        _id\n        title\n        description\n        createdAt\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation ResearchSetClaudeCodeOAuthToken($token: String!) {\n    setClaudeCodeOAuthToken(token: $token) {\n      success\n    }\n  }\n"): Documents["\n  mutation ResearchSetClaudeCodeOAuthToken($token: String!) {\n    setClaudeCodeOAuthToken(token: $token) {\n      success\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation AnswerResearchConversationQuestion($conversationId: String!, $toolUseId: String!, $answersJson: String!) {\n    answerResearchConversationQuestion(conversationId: $conversationId, toolUseId: $toolUseId, answersJson: $answersJson) {\n      ok\n      expired\n    }\n  }\n"): Documents["\n  mutation AnswerResearchConversationQuestion($conversationId: String!, $toolUseId: String!, $answersJson: String!) {\n    answerResearchConversationQuestion(conversationId: $conversationId, toolUseId: $toolUseId, answersJson: $answersJson) {\n      ok\n      expired\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ResearchWorkspaceFirstDocument($projectId: String!) {\n    researchDocuments(selector: { byProject: { projectId: $projectId } }, limit: 1) {\n      results { _id }\n    }\n  }\n"): Documents["\n  query ResearchWorkspaceFirstDocument($projectId: String!) {\n    researchDocuments(selector: { byProject: { projectId: $projectId } }, limit: 1) {\n      results { _id }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation EnsureResearchScratchDocument($projectId: String!) {\n    ensureResearchScratchDocument(projectId: $projectId) {\n      documentId\n    }\n  }\n"): Documents["\n  mutation EnsureResearchScratchDocument($projectId: String!) {\n    ensureResearchScratchDocument(projectId: $projectId) {\n      documentId\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ResearchSandboxDirectory($conversationId: String!, $path: String) {\n    researchSandboxDirectory(conversationId: $conversationId, path: $path) {\n      path\n      running\n      entries {\n        name\n        kind\n        size\n      }\n    }\n  }\n"): Documents["\n  query ResearchSandboxDirectory($conversationId: String!, $path: String) {\n    researchSandboxDirectory(conversationId: $conversationId, path: $path) {\n      path\n      running\n      entries {\n        name\n        kind\n        size\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ResearchSandboxFile($conversationId: String!, $path: String!) {\n    researchSandboxFile(conversationId: $conversationId, path: $path) {\n      path\n      running\n      content\n      truncated\n      binary\n      size\n    }\n  }\n"): Documents["\n  query ResearchSandboxFile($conversationId: String!, $path: String!) {\n    researchSandboxFile(conversationId: $conversationId, path: $path) {\n      path\n      running\n      content\n      truncated\n      binary\n      size\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ResearchSandboxStats($conversationId: String!) {\n    researchSandboxStats(conversationId: $conversationId) {\n      running\n      cpuPct\n      memUsed\n      memTotal\n      diskUsed\n      diskTotal\n      hibernatingSince\n    }\n  }\n"): Documents["\n  query ResearchSandboxStats($conversationId: String!) {\n    researchSandboxStats(conversationId: $conversationId) {\n      running\n      cpuPct\n      memUsed\n      memTotal\n      diskUsed\n      diskTotal\n      hibernatingSince\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation RestartResearchSandbox($conversationId: String!) {\n    restartResearchSandbox(conversationId: $conversationId) {\n      running\n    }\n  }\n"): Documents["\n  mutation RestartResearchSandbox($conversationId: String!) {\n    restartResearchSandbox(conversationId: $conversationId) {\n      running\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ResearchConversationTranscript($conversationId: String!, $before: Int, $limit: Int) {\n    researchConversationTranscript(conversationId: $conversationId, before: $before, limit: $limit) {\n      _id\n      conversationId\n      seq\n      claudeMessageUuid\n      kind\n      payload\n      createdAt\n    }\n  }\n"): Documents["\n  query ResearchConversationTranscript($conversationId: String!, $before: Int, $limit: Int) {\n    researchConversationTranscript(conversationId: $conversationId, before: $before, limit: $limit) {\n      _id\n      conversationId\n      seq\n      claudeMessageUuid\n      kind\n      payload\n      createdAt\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation MarkResearchConversationRead($conversationId: String!) {\n    markResearchConversationRead(conversationId: $conversationId) {\n      ok\n    }\n  }\n"): Documents["\n  mutation MarkResearchConversationRead($conversationId: String!) {\n    markResearchConversationRead(conversationId: $conversationId) {\n      ok\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ResearchConversationBlockInfo($conversationId: String!) {\n    researchConversation(selector: { _id: $conversationId }) {\n      result {\n        _id\n        title\n        presentationHtml\n        userTurnCount\n      }\n    }\n  }\n"): Documents["\n  query ResearchConversationBlockInfo($conversationId: String!) {\n    researchConversation(selector: { _id: $conversationId }) {\n      result {\n        _id\n        title\n        presentationHtml\n        userTurnCount\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation ContinueResearchConversationFromBlock($conversationId: String!, $promptHtml: String!, $activeDocumentId: String!) {\n    continueResearchConversation(conversationId: $conversationId, promptHtml: $promptHtml, activeDocumentId: $activeDocumentId) {\n      conversationId\n    }\n  }\n"): Documents["\n  mutation ContinueResearchConversationFromBlock($conversationId: String!, $promptHtml: String!, $activeDocumentId: String!) {\n    continueResearchConversation(conversationId: $conversationId, promptHtml: $promptHtml, activeDocumentId: $activeDocumentId) {\n      conversationId\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation CancelResearchConversationFromBlock($conversationId: String!) {\n    cancelResearchConversation(conversationId: $conversationId) {\n      conversationId\n    }\n  }\n"): Documents["\n  mutation CancelResearchConversationFromBlock($conversationId: String!) {\n    cancelResearchConversation(conversationId: $conversationId) {\n      conversationId\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query MentionTypeaheadProjectResourcesQuery($projectId: String!) {\n    researchDocuments(selector: { byProject: { projectId: $projectId } }, limit: 200) {\n      results { _id title createdAt }\n    }\n    researchConversations(selector: { byProject: { projectId: $projectId } }, limit: 200) {\n      results { _id title lastActivityAt }\n    }\n  }\n"): Documents["\n  query MentionTypeaheadProjectResourcesQuery($projectId: String!) {\n    researchDocuments(selector: { byProject: { projectId: $projectId } }, limit: 200) {\n      results { _id title createdAt }\n    }\n    researchConversations(selector: { byProject: { projectId: $projectId } }, limit: 200) {\n      results { _id title lastActivityAt }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ProjectSidebarQuery($projectId: String!) {\n    researchProject(selector: { _id: $projectId }) {\n      result {\n        _id\n        title\n      }\n    }\n    researchDocuments(selector: { byProject: { projectId: $projectId } }, limit: 200) {\n      results {\n        _id\n        title\n        icon\n        sortOrder\n        createdAt\n      }\n    }\n    archivedDocuments: researchDocuments(selector: { byProjectArchived: { projectId: $projectId } }, limit: 200) {\n      results {\n        _id\n        title\n        icon\n        createdAt\n      }\n    }\n    researchConversations(selector: { byProject: { projectId: $projectId } }, limit: 200) {\n      results {\n        _id\n        title\n        icon\n        lastActivityAt\n        entrypointKind\n        entrypointDocumentId\n      }\n    }\n    archivedConversations: researchConversations(selector: { byProjectArchived: { projectId: $projectId } }, limit: 200) {\n      results {\n        _id\n        title\n        icon\n        lastActivityAt\n        entrypointKind\n        entrypointDocumentId\n      }\n    }\n  }\n"): Documents["\n  query ProjectSidebarQuery($projectId: String!) {\n    researchProject(selector: { _id: $projectId }) {\n      result {\n        _id\n        title\n      }\n    }\n    researchDocuments(selector: { byProject: { projectId: $projectId } }, limit: 200) {\n      results {\n        _id\n        title\n        icon\n        sortOrder\n        createdAt\n      }\n    }\n    archivedDocuments: researchDocuments(selector: { byProjectArchived: { projectId: $projectId } }, limit: 200) {\n      results {\n        _id\n        title\n        icon\n        createdAt\n      }\n    }\n    researchConversations(selector: { byProject: { projectId: $projectId } }, limit: 200) {\n      results {\n        _id\n        title\n        icon\n        lastActivityAt\n        entrypointKind\n        entrypointDocumentId\n      }\n    }\n    archivedConversations: researchConversations(selector: { byProjectArchived: { projectId: $projectId } }, limit: 200) {\n      results {\n        _id\n        title\n        icon\n        lastActivityAt\n        entrypointKind\n        entrypointDocumentId\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ResearchEnvironmentsByProjectQuery($projectId: String!) {\n    researchEnvironments(selector: { byProject: { projectId: $projectId } }, limit: 200) {\n      results {\n        _id\n        label\n        sourceEventId\n        createdAt\n      }\n    }\n    archivedEnvironments: researchEnvironments(selector: { byProjectArchived: { projectId: $projectId } }, limit: 200) {\n      results {\n        _id\n        label\n        sourceEventId\n        createdAt\n      }\n    }\n  }\n"): Documents["\n  query ResearchEnvironmentsByProjectQuery($projectId: String!) {\n    researchEnvironments(selector: { byProject: { projectId: $projectId } }, limit: 200) {\n      results {\n        _id\n        label\n        sourceEventId\n        createdAt\n      }\n    }\n    archivedEnvironments: researchEnvironments(selector: { byProjectArchived: { projectId: $projectId } }, limit: 200) {\n      results {\n        _id\n        label\n        sourceEventId\n        createdAt\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiReviewWinnerArtBestOfLessWrongAdminQuery($selector: ReviewWinnerArtSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewWinnerArts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ReviewWinnerArtImages\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiReviewWinnerArtBestOfLessWrongAdminQuery($selector: ReviewWinnerArtSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewWinnerArts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ReviewWinnerArtImages\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query BestOfLessWrongAdmin {\n      GetAllReviewWinners {\n        ...PostsTopItemInfo\n      }\n    }\n  "): Documents["\n    query BestOfLessWrongAdmin {\n      GetAllReviewWinners {\n        ...PostsTopItemInfo\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query FrontpageBestOfLWWidget($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsListWithVotes\n      }\n    }\n  }\n"): Documents["\n  query FrontpageBestOfLWWidget($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsListWithVotes\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation GenerateCoverImagesForPost($postId: String!, $prompt: String) {\n      generateCoverImagesForPost(postId: $postId, prompt: $prompt) { \n        _id\n      }\n    }\n  "): Documents["\n    mutation GenerateCoverImagesForPost($postId: String!, $prompt: String) {\n      generateCoverImagesForPost(postId: $postId, prompt: $prompt) { \n        _id\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentLatestReviewQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentLatestReviewQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostNominatedNotification($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  query PostNominatedNotification($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n      query getPostsUserCommentedOn($limit: Int, $filter: PostReviewFilter, $sort: PostReviewSort) {\n        PostsUserCommentedOn(limit: $limit, filter: $filter, sort: $sort) {\n          posts {\n            ...PostsListWithVotes\n          }\n        }\n      }\n    "): Documents["\n      query getPostsUserCommentedOn($limit: Int, $filter: PostReviewFilter, $sort: PostReviewSort) {\n        PostsUserCommentedOn(limit: $limit, filter: $filter, sort: $sort) {\n          posts {\n            ...PostsListWithVotes\n          }\n        }\n      }\n    "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ReviewPredictionPosts($year: Int!, $limit: Int) {\n    reviewPredictionPosts(year: $year, limit: $limit) {\n      ...PostsListWithVotes\n      annualReviewMarketProbability\n      annualReviewMarketUrl\n    }\n  }\n"): Documents["\n  query ReviewPredictionPosts($year: Int!, $limit: Int) {\n    reviewPredictionPosts(year: $year, limit: $limit) {\n      ...PostsListWithVotes\n      annualReviewMarketProbability\n      annualReviewMarketUrl\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostQuickReviewPageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsReviewVotingList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostQuickReviewPageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsReviewVotingList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostQuickReviewPage2022Query($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsReviewVotingList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostQuickReviewPage2022Query($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsReviewVotingList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiReviewVoteReviewAdminDashboardQuery($selector: ReviewVoteSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewVotes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...reviewAdminDashboard\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiReviewVoteReviewAdminDashboardQuery($selector: ReviewVoteSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewVotes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...reviewAdminDashboard\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentReviewPostCommentsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentWithRepliesFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentReviewPostCommentsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentWithRepliesFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentReviewProgressNominationsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentReviewProgressNominationsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentReviewProgressReviewsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentReviewProgressReviewsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiReviewVoteReviewProgressVotingQuery($selector: ReviewVoteSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewVotes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...reviewVoteFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiReviewVoteReviewProgressVotingQuery($selector: ReviewVoteSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewVotes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...reviewVoteFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiReviewVoteReviewVotingCanvasQuery($selector: ReviewVoteSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewVotes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...reviewVoteFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiReviewVoteReviewVotingCanvasQuery($selector: ReviewVoteSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewVotes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...reviewVoteFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query GivingSeasonHeartsQuery($electionName: String!) {\n      GivingSeasonHearts(electionName: $electionName) {\n        userId\n        displayName\n        x\n        y\n        theta\n      }\n    }\n  "): Documents["\n    query GivingSeasonHeartsQuery($electionName: String!) {\n      GivingSeasonHearts(electionName: $electionName) {\n        userId\n        displayName\n        x\n        y\n        theta\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n      mutation AddGivingSeasonHeart(\n        $electionName: String!,\n        $x: Float!,\n        $y: Float!,\n        $theta: Float!\n      ) {\n        AddGivingSeasonHeart(\n          electionName: $electionName,\n          x: $x,\n          y: $y,\n          theta: $theta\n        ) {\n          userId\n          displayName\n          x\n          y\n          theta\n        }\n      }\n    "): Documents["\n      mutation AddGivingSeasonHeart(\n        $electionName: String!,\n        $x: Float!,\n        $y: Float!,\n        $theta: Float!\n      ) {\n        AddGivingSeasonHeart(\n          electionName: $electionName,\n          x: $x,\n          y: $y,\n          theta: $theta\n        ) {\n          userId\n          displayName\n          x\n          y\n          theta\n        }\n      }\n    "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n      mutation RemoveGivingSeasonHeart($electionName: String!) {\n        RemoveGivingSeasonHeart(electionName: $electionName) {\n          userId\n          displayName\n          x\n          y\n          theta\n        }\n      }\n    "): Documents["\n      mutation RemoveGivingSeasonHeart($electionName: String!) {\n        RemoveGivingSeasonHeart(electionName: $electionName) {\n          userId\n          displayName\n          x\n          y\n          theta\n        }\n      }\n    "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ReviewVotingExpandedPost($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  query ReviewVotingExpandedPost($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostReviewVotingPageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsReviewVotingList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostReviewVotingPageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsReviewVotingList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation submitReviewVote($postId: String, $qualitativeScore: Int, $quadraticChange: Int, $newQuadraticScore: Int, $comment: String, $year: String, $dummy: Boolean) {\n      submitReviewVote(postId: $postId, qualitativeScore: $qualitativeScore, quadraticChange: $quadraticChange, comment: $comment, newQuadraticScore: $newQuadraticScore, year: $year, dummy: $dummy) {\n        ...PostsReviewVotingList\n      }\n    }\n  "): Documents["\n    mutation submitReviewVote($postId: String, $qualitativeScore: Int, $quadraticChange: Int, $newQuadraticScore: Int, $comment: String, $year: String, $dummy: Boolean) {\n      submitReviewVote(postId: $postId, qualitativeScore: $qualitativeScore, quadraticChange: $quadraticChange, comment: $comment, newQuadraticScore: $newQuadraticScore, year: $year, dummy: $dummy) {\n        ...PostsReviewVotingList\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUserReviews2019($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n"): Documents["\n  mutation updateUserReviews2019($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentReviewsListQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentReviewsListQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query RotatingReviewWinnerSpotlightDisplay($documentId: String) {\n    spotlight(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...SpotlightDisplay\n      }\n    }\n  }\n"): Documents["\n  query RotatingReviewWinnerSpotlightDisplay($documentId: String) {\n    spotlight(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...SpotlightDisplay\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query RotatingReviewWinnerSpotlight {\n    GetAllReviewWinners {\n      reviewWinner {\n        _id\n        category\n      }\n      spotlight {\n        _id\n      }\n    }\n  }\n"): Documents["\n  query RotatingReviewWinnerSpotlight {\n    GetAllReviewWinners {\n      reviewWinner {\n        _id\n        category\n      }\n      spotlight {\n        _id\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentSingleLineReviewsListQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentSingleLineReviewsListQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiUserUserReviewsQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersProfile\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiUserUserReviewsQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersProfile\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createSplashArtCoordinateCoordinateEditor($data: CreateSplashArtCoordinateDataInput!) {\n    createSplashArtCoordinate(data: $data) {\n      data {\n        ...SplashArtCoordinatesEdit\n      }\n    }\n  }\n"): Documents["\n  mutation createSplashArtCoordinateCoordinateEditor($data: CreateSplashArtCoordinateDataInput!) {\n    createSplashArtCoordinate(data: $data) {\n      data {\n        ...SplashArtCoordinatesEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateRevisionCompareRevisions($selector: SelectorInput!, $data: UpdateRevisionDataInput!) {\n    updateRevision(selector: $selector, data: $data) {\n      data {\n        ...RevisionEdit\n      }\n    }\n  }\n"): Documents["\n  mutation updateRevisionCompareRevisions($selector: SelectorInput!, $data: UpdateRevisionDataInput!) {\n    updateRevision(selector: $selector, data: $data) {\n      data {\n        ...RevisionEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query RevisionsDiff($collectionName: String!, $fieldName: String!, $id: String!, $beforeRev: String, $afterRev: String!, $trim: Boolean) {\n      RevisionsDiff(collectionName: $collectionName, fieldName: $fieldName, id: $id, beforeRev: $beforeRev, afterRev: $afterRev, trim: $trim)\n    }\n  "): Documents["\n    query RevisionsDiff($collectionName: String!, $fieldName: String!, $id: String!, $beforeRev: String, $afterRev: String!, $trim: Boolean) {\n      RevisionsDiff(collectionName: $collectionName, fieldName: $fieldName, id: $id, beforeRev: $beforeRev, afterRev: $afterRev, trim: $trim)\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiRevisionPostsRevisionSelectQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionMetadataWithChangeMetrics\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiRevisionPostsRevisionSelectQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionMetadataWithChangeMetrics\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsRevisionSelect($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsDetails\n      }\n    }\n  }\n"): Documents["\n  query PostsRevisionSelect($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsDetails\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiRevisionTagPageRevisionSelectQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionHistoryEntry\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiRevisionTagPageRevisionSelectQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionHistoryEntry\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiRSSFeedNewFeedButtonQuery($selector: RSSFeedSelector, $limit: Int, $enableTotal: Boolean) {\n    rSSFeeds(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RSSFeedMinimumInfo\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiRSSFeedNewFeedButtonQuery($selector: RSSFeedSelector, $limit: Int, $enableTotal: Boolean) {\n    rSSFeeds(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RSSFeedMinimumInfo\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createRSSFeedNewFeedButton($data: CreateRSSFeedDataInput!) {\n    createRSSFeed(data: $data) {\n      data {\n        ...newRSSFeedFragment\n      }\n    }\n  }\n"): Documents["\n  mutation createRSSFeedNewFeedButton($data: CreateRSSFeedDataInput!) {\n    createRSSFeed(data: $data) {\n      data {\n        ...newRSSFeedFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query HomepageCommunityMap($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  query HomepageCommunityMap($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation launchPetrovMissile($launchCode: String) {\n      PetrovDayLaunchMissile(launchCode: $launchCode) {\n        launchCode\n      }\n    }\n  "): Documents["\n    mutation launchPetrovMissile($launchCode: String) {\n      PetrovDayLaunchMissile(launchCode: $launchCode) {\n        launchCode\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query petrovDayLaunchResolvers {\n      PetrovDayCheckIfIncoming {\n        launched\n        createdAt\n      }\n    }\n  "): Documents["\n    query petrovDayLaunchResolvers {\n      PetrovDayCheckIfIncoming {\n        launched\n        createdAt\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query reviewLibraryWrittenReviewCountQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        _id\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query reviewLibraryWrittenReviewCountQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        _id\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query reviewLibraryReviewVoteCountQuery($selector: ReviewVoteSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewVotes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        _id\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query reviewLibraryReviewVoteCountQuery($selector: ReviewVoteSelector, $limit: Int, $enableTotal: Boolean) {\n    reviewVotes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        _id\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query meetupMonthQuery {\n    HomepageCommunityEvents(limit: 500) {\n      events {\n        _id\n        lat\n        lng\n        types\n      }\n    }\n  }\n"): Documents["\n  query meetupMonthQuery {\n    HomepageCommunityEvents(limit: 500) {\n      events {\n        _id\n        lat\n        lng\n        types\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPetrovDayActionOptIntoPetrovButtonQuery($selector: PetrovDayActionSelector, $limit: Int, $enableTotal: Boolean) {\n    petrovDayActions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PetrovDayActionInfo\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPetrovDayActionOptIntoPetrovButtonQuery($selector: PetrovDayActionSelector, $limit: Int, $enableTotal: Boolean) {\n    petrovDayActions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PetrovDayActionInfo\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createPetrovDayActionOptIntoPetrovButton($data: CreatePetrovDayActionDataInput!) {\n    createPetrovDayAction(data: $data) {\n      data {\n        ...PetrovDayActionInfo\n      }\n    }\n  }\n"): Documents["\n  mutation createPetrovDayActionOptIntoPetrovButton($data: CreatePetrovDayActionDataInput!) {\n    createPetrovDayAction(data: $data) {\n      data {\n        ...PetrovDayActionInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPetrovDayActionPetrovAdminConsoleQuery($selector: PetrovDayActionSelector, $limit: Int, $enableTotal: Boolean) {\n    petrovDayActions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PetrovDayActionInfo\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPetrovDayActionPetrovAdminConsoleQuery($selector: PetrovDayActionSelector, $limit: Int, $enableTotal: Boolean) {\n    petrovDayActions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PetrovDayActionInfo\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPetrovDayActionPetrovGameWrapperQuery($selector: PetrovDayActionSelector, $limit: Int, $enableTotal: Boolean) {\n    petrovDayActions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PetrovDayActionInfo\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPetrovDayActionPetrovGameWrapperQuery($selector: PetrovDayActionSelector, $limit: Int, $enableTotal: Boolean) {\n    petrovDayActions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PetrovDayActionInfo\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query petrov2024checkIfNuked {\n      petrov2024checkIfNuked\n    }\n  "): Documents["\n    query petrov2024checkIfNuked {\n      petrov2024checkIfNuked\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPetrovDayActionPetrovLaunchConsoleQuery($selector: PetrovDayActionSelector, $limit: Int, $enableTotal: Boolean) {\n    petrovDayActions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PetrovDayActionInfo\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPetrovDayActionPetrovLaunchConsoleQuery($selector: PetrovDayActionSelector, $limit: Int, $enableTotal: Boolean) {\n    petrovDayActions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PetrovDayActionInfo\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createPetrovDayActionPetrovLaunchConsole($data: CreatePetrovDayActionDataInput!) {\n    createPetrovDayAction(data: $data) {\n      data {\n        ...PetrovDayActionInfo\n      }\n    }\n  }\n"): Documents["\n  mutation createPetrovDayActionPetrovLaunchConsole($data: CreatePetrovDayActionDataInput!) {\n    createPetrovDayAction(data: $data) {\n      data {\n        ...PetrovDayActionInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPetrovDayActionPetrovWarningConsoleQuery($selector: PetrovDayActionSelector, $limit: Int, $enableTotal: Boolean) {\n    petrovDayActions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PetrovDayActionInfo\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPetrovDayActionPetrovWarningConsoleQuery($selector: PetrovDayActionSelector, $limit: Int, $enableTotal: Boolean) {\n    petrovDayActions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PetrovDayActionInfo\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createPetrovDayActionPetrovWarningConsole($data: CreatePetrovDayActionDataInput!) {\n    createPetrovDayAction(data: $data) {\n      data {\n        ...PetrovDayActionInfo\n      }\n    }\n  }\n"): Documents["\n  mutation createPetrovDayActionPetrovWarningConsole($data: CreatePetrovDayActionDataInput!) {\n    createPetrovDayAction(data: $data) {\n      data {\n        ...PetrovDayActionInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query petrovDay2024Resolvers {\n      PetrovDay2024CheckNumberOfIncoming {\n        count\n      }\n    }\n  "): Documents["\n    query petrovDay2024Resolvers {\n      PetrovDay2024CheckNumberOfIncoming {\n        count\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query HomepageCommunityEventPostsQuery($eventType: String!) {\n    HomepageCommunityEventPosts(eventType: $eventType) {\n      posts {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  query HomepageCommunityEventPostsQuery($eventType: String!) {\n    HomepageCommunityEventPosts(eventType: $eventType) {\n      posts {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SequenceAddPostRecentPosts($draftsSelector: PostSelector, $publishedSelector: PostSelector) {\n    drafts: posts(selector: $draftsSelector, limit: 5, enableTotal: false) {\n      results {\n        ...PostsList\n      }\n    }\n    published: posts(selector: $publishedSelector, limit: 10, enableTotal: false) {\n      results {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  query SequenceAddPostRecentPosts($draftsSelector: PostSelector, $publishedSelector: PostSelector) {\n    drafts: posts(selector: $draftsSelector, limit: 5, enableTotal: false) {\n      results {\n        ...PostsList\n      }\n    }\n    published: posts(selector: $publishedSelector, limit: 10, enableTotal: false) {\n      results {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SequenceEditChapters($selector: ChapterSelector, $limit: Int) {\n    chapters(selector: $selector, limit: $limit, enableTotal: false) {\n      results {\n        ...ChaptersEdit\n      }\n    }\n  }\n"): Documents["\n  query SequenceEditChapters($selector: ChapterSelector, $limit: Int) {\n    chapters(selector: $selector, limit: $limit, enableTotal: false) {\n      results {\n        ...ChaptersEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SequenceEditPostRow($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  query SequenceEditPostRow($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateSequenceSequenceEditor($selector: SelectorInput!, $data: UpdateSequenceDataInput!) {\n    updateSequence(selector: $selector, data: $data) {\n      data {\n        ...SequencesEdit\n      }\n    }\n  }\n"): Documents["\n  mutation updateSequenceSequenceEditor($selector: SelectorInput!, $data: UpdateSequenceDataInput!) {\n    updateSequence(selector: $selector, data: $data) {\n      data {\n        ...SequencesEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateChapterSequenceEditor($selector: SelectorInput!, $data: UpdateChapterDataInput!) {\n    updateChapter(selector: $selector, data: $data) {\n      data {\n        ...ChaptersEdit\n      }\n    }\n  }\n"): Documents["\n  mutation updateChapterSequenceEditor($selector: SelectorInput!, $data: UpdateChapterDataInput!) {\n    updateChapter(selector: $selector, data: $data) {\n      data {\n        ...ChaptersEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createChapterSequenceEditor($data: CreateChapterDataInput!) {\n    createChapter(data: $data) {\n      data {\n        ...ChaptersEdit\n      }\n    }\n  }\n"): Documents["\n  mutation createChapterSequenceEditor($data: CreateChapterDataInput!) {\n    createChapter(data: $data) {\n      data {\n        ...ChaptersEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation deleteChapterSequenceEditor($chapterId: String!) {\n    deleteChapter(chapterId: $chapterId)\n  }\n"): Documents["\n  mutation deleteChapterSequenceEditor($chapterId: String!) {\n    deleteChapter(chapterId: $chapterId)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation moveSequencePostSequenceEditor($postId: String!, $fromChapterId: String!, $toChapterId: String!, $toIndex: Int!) {\n    moveSequencePost(postId: $postId, fromChapterId: $fromChapterId, toChapterId: $toChapterId, toIndex: $toIndex)\n  }\n"): Documents["\n  mutation moveSequencePostSequenceEditor($postId: String!, $fromChapterId: String!, $toChapterId: String!, $toIndex: Int!) {\n    moveSequencePost(postId: $postId, fromChapterId: $fromChapterId, toChapterId: $toChapterId, toIndex: $toIndex)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateBookBooksForm($selector: SelectorInput!, $data: UpdateBookDataInput!) {\n    updateBook(selector: $selector, data: $data) {\n      data {\n        ...BookPageFragment\n      }\n    }\n  }\n"): Documents["\n  mutation updateBookBooksForm($selector: SelectorInput!, $data: UpdateBookDataInput!) {\n    updateBook(selector: $selector, data: $data) {\n      data {\n        ...BookPageFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createBookBooksForm($data: CreateBookDataInput!) {\n    createBook(data: $data) {\n      data {\n        ...BookPageFragment\n      }\n    }\n  }\n"): Documents["\n  mutation createBookBooksForm($data: CreateBookDataInput!) {\n    createBook(data: $data) {\n      data {\n        ...BookPageFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query BooksItem($documentId: String) {\n    book(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...BookEdit\n      }\n    }\n  }\n"): Documents["\n  query BooksItem($documentId: String) {\n    book(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...BookEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query GetBookWordCount($bookId: String!) {\n    getBookWordCount(bookId: $bookId)\n  }\n"): Documents["\n  query GetBookWordCount($bookId: String!) {\n    getBookWordCount(bookId: $bookId)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiChapterChaptersListQuery($selector: ChapterSelector, $limit: Int, $enableTotal: Boolean) {\n    chapters(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ChaptersFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiChapterChaptersListQuery($selector: ChapterSelector, $limit: Int, $enableTotal: Boolean) {\n    chapters(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ChaptersFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateCollectionCollectionsEditForm($selector: SelectorInput!, $data: UpdateCollectionDataInput!) {\n    updateCollection(selector: $selector, data: $data) {\n      data {\n        ...CollectionsPageFragment\n      }\n    }\n  }\n"): Documents["\n  mutation updateCollectionCollectionsEditForm($selector: SelectorInput!, $data: UpdateCollectionDataInput!) {\n    updateCollection(selector: $selector, data: $data) {\n      data {\n        ...CollectionsPageFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query CollectionsEdit($documentId: String) {\n    collection(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CollectionsEditFragment\n      }\n    }\n  }\n"): Documents["\n  query CollectionsEdit($documentId: String) {\n    collection(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CollectionsEditFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query GetSequenceStats($sequenceId: String!) {\n    getSequenceStats(sequenceId: $sequenceId) {\n      totalWordCount\n      totalReadTime\n    }\n  }\n"): Documents["\n  query GetSequenceStats($sequenceId: String!) {\n    getSequenceStats(sequenceId: $sequenceId) {\n      totalWordCount\n      totalReadTime\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiSequenceSequencesGridWrapperQuery($selector: SequenceSelector, $limit: Int, $enableTotal: Boolean) {\n    sequences(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SequencesPageFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiSequenceSequencesGridWrapperQuery($selector: SequenceSelector, $limit: Int, $enableTotal: Boolean) {\n    sequences(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SequencesPageFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createSequenceSequencesNewForm($data: CreateSequenceDataInput!) {\n    createSequence(data: $data) {\n      data {\n        _id\n      }\n    }\n  }\n"): Documents["\n  mutation createSequenceSequencesNewForm($data: CreateSequenceDataInput!) {\n    createSequence(data: $data) {\n      data {\n        _id\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SequencesPage($documentId: String) {\n    sequence(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...SequencesPageFragment\n      }\n    }\n  }\n"): Documents["\n  query SequencesPage($documentId: String) {\n    sequence(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...SequencesPageFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SequencesEdit($documentId: String) {\n    sequence(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...SequencesEdit\n      }\n    }\n  }\n"): Documents["\n  query SequencesEdit($documentId: String) {\n    sequence(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...SequencesEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiChapterSequencesSummaryQuery($selector: ChapterSelector, $limit: Int, $enableTotal: Boolean) {\n    chapters(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ChaptersFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiChapterSequencesSummaryQuery($selector: ChapterSelector, $limit: Int, $enableTotal: Boolean) {\n    chapters(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ChaptersFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SequenceSummaryFragment on Sequence {\n    _id title postsCount canonicalCollectionSlug\n    user { ...UsersMinimumInfo }\n    contents { htmlHighlight wordCount }\n  }\n"): Documents["\n  fragment SequenceSummaryFragment on Sequence {\n    _id title postsCount canonicalCollectionSlug\n    user { ...UsersMinimumInfo }\n    contents { htmlHighlight wordCount }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query GetAllReviewWinners {\n      GetAllReviewWinners {\n        ...PostsTopItemInfo\n      }\n    }\n  "): Documents["\n    query GetAllReviewWinners {\n      GetAllReviewWinners {\n        ...PostsTopItemInfo\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query GetReviewWinnerSpotlights($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n      posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n        results {\n          ...PostsBase\n          reviewWinner {\n            ...ReviewWinnerTopPostsPage\n          }\n          spotlight {\n            ...SpotlightDisplay\n          }\n        }\n      }\n    }\n  "): Documents["\n    query GetReviewWinnerSpotlights($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n      posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n        results {\n          ...PostsBase\n          reviewWinner {\n            ...ReviewWinnerTopPostsPage\n          }\n          spotlight {\n            ...SpotlightDisplay\n          }\n        }\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query CollectionsPage($documentId: String) {\n    collection(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CollectionsPageFragment\n      }\n    }\n  }\n"): Documents["\n  query CollectionsPage($documentId: String) {\n    collection(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CollectionsPageFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostsSequenceMetadataQuery($selector: PostSelector!) {\n    posts(selector: $selector) {\n      results {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  query PostsSequenceMetadataQuery($selector: PostSelector!) {\n    posts(selector: $selector) {\n      results {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation updateContinueReading($sequenceId: String!, $postId: String!) {\n      updateContinueReading(sequenceId: $sequenceId, postId: $postId)\n    }\n  "): Documents["\n    mutation updateContinueReading($sequenceId: String!, $postId: String!) {\n      updateContinueReading(sequenceId: $sequenceId, postId: $postId)\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ProfileShortform($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsListWithVotes\n      }\n    }\n  }\n"): Documents["\n  query ProfileShortform($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsListWithVotes\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentShortformThreadListQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentWithRepliesFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentShortformThreadListQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentWithRepliesFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentShortformTimeBlockQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ShortformComments\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentShortformTimeBlockQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ShortformComments\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateSpotlightSpotlightForm($selector: SelectorInput!, $data: UpdateSpotlightDataInput!) {\n    updateSpotlight(selector: $selector, data: $data) {\n      data {\n        ...SpotlightEditQueryFragment\n      }\n    }\n  }\n"): Documents["\n  mutation updateSpotlightSpotlightForm($selector: SelectorInput!, $data: UpdateSpotlightDataInput!) {\n    updateSpotlight(selector: $selector, data: $data) {\n      data {\n        ...SpotlightEditQueryFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createSpotlightSpotlightForm($data: CreateSpotlightDataInput!) {\n    createSpotlight(data: $data) {\n      data {\n        ...SpotlightEditQueryFragment\n      }\n    }\n  }\n"): Documents["\n  mutation createSpotlightSpotlightForm($data: CreateSpotlightDataInput!) {\n    createSpotlight(data: $data) {\n      data {\n        ...SpotlightEditQueryFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiSpotlightSpotlightHistoryQuery($selector: SpotlightSelector, $limit: Int, $enableTotal: Boolean) {\n    spotlights(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SpotlightDisplay\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiSpotlightSpotlightHistoryQuery($selector: SpotlightSelector, $limit: Int, $enableTotal: Boolean) {\n    spotlights(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SpotlightDisplay\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateSpotlightSpotlightItem($selector: SelectorInput!, $data: UpdateSpotlightDataInput!) {\n    updateSpotlight(selector: $selector, data: $data) {\n      data {\n        ...SpotlightDisplay\n      }\n    }\n  }\n"): Documents["\n  mutation updateSpotlightSpotlightItem($selector: SelectorInput!, $data: UpdateSpotlightDataInput!) {\n    updateSpotlight(selector: $selector, data: $data) {\n      data {\n        ...SpotlightDisplay\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SpotlightItem($documentId: String) {\n    spotlight(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...SpotlightEditQueryFragment\n      }\n    }\n  }\n"): Documents["\n  query SpotlightItem($documentId: String) {\n    spotlight(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...SpotlightEditQueryFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SpotlightStartOrContinueReadingQuery($spotlightId: String) {\n    spotlight(input: {selector: {documentId: $spotlightId}}) {\n      result {\n        _id\n        sequenceChapters {\n          _id\n          posts {\n            ...PostsList\n          }\n        }\n      }\n    }\n  }\n"): Documents["\n  query SpotlightStartOrContinueReadingQuery($spotlightId: String) {\n    spotlight(input: {selector: {documentId: $spotlightId}}) {\n      result {\n        _id\n        sequenceChapters {\n          _id\n          posts {\n            ...PostsList\n          }\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiSpotlightSpotlightsPageQuery($selector: SpotlightSelector, $limit: Int, $enableTotal: Boolean) {\n    spotlights(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SpotlightDisplay\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiSpotlightSpotlightsPageQuery($selector: SpotlightSelector, $limit: Int, $enableTotal: Boolean) {\n    spotlights(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SpotlightDisplay\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation publishAndDeDuplicateSpotlight($spotlightId: String) {\n      publishAndDeDuplicateSpotlight(spotlightId: $spotlightId) {\n        ...SpotlightDisplay\n      }\n    }\n  "): Documents["\n    mutation publishAndDeDuplicateSpotlight($spotlightId: String) {\n      publishAndDeDuplicateSpotlight(spotlightId: $spotlightId) {\n        ...SpotlightDisplay\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiSubscriptionFollowUserSearchQuery($selector: SubscriptionSelector, $limit: Int, $enableTotal: Boolean) {\n    subscriptions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SubscriptionState\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiSubscriptionFollowUserSearchQuery($selector: SubscriptionSelector, $limit: Int, $enableTotal: Boolean) {\n    subscriptions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SubscriptionState\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UserFollowingCount($selector: SubscriptionSelector, $limit: Int, $enableTotal: Boolean) {\n    subscriptions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      totalCount\n    }\n  }\n"): Documents["\n  query UserFollowingCount($selector: SubscriptionSelector, $limit: Int, $enableTotal: Boolean) {\n    subscriptions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query SuggestedFeedSubscriptionUsers($limit: Int) {\n      SuggestedFeedSubscriptionUsers(limit: $limit) {\n        results {\n          ...UsersMinimumInfo\n        }\n      }\n    }\n  "): Documents["\n    query SuggestedFeedSubscriptionUsers($limit: Int) {\n      SuggestedFeedSubscriptionUsers(limit: $limit) {\n        results {\n          ...UsersMinimumInfo\n        }\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation reviewCommentForAlignment($commentId: String!, $approved: Boolean!) {\n    reviewCommentForAlignment(commentId: $commentId, approved: $approved) {\n      ...SuggestAlignmentComment\n    }\n  }\n"): Documents["\n  mutation reviewCommentForAlignment($commentId: String!, $approved: Boolean!) {\n    reviewCommentForAlignment(commentId: $commentId, approved: $approved) {\n      ...SuggestAlignmentComment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentAFSuggestCommentsListQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SuggestAlignmentComment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentAFSuggestCommentsListQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SuggestAlignmentComment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation reviewPostForAlignment($postId: String!, $approved: Boolean!) {\n    reviewPostForAlignment(postId: $postId, approved: $approved) {\n      ...SuggestAlignmentPost\n    }\n  }\n"): Documents["\n  mutation reviewPostForAlignment($postId: String!, $approved: Boolean!) {\n    reviewPostForAlignment(postId: $postId, approved: $approved) {\n      ...SuggestAlignmentPost\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostAFSuggestPostsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SuggestAlignmentPost\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostAFSuggestPostsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SuggestAlignmentPost\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUserAFSuggestUsersItem($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...SunshineUsersList\n      }\n    }\n  }\n"): Documents["\n  mutation updateUserAFSuggestUsersItem($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...SunshineUsersList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiUserAFSuggestUsersListQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SuggestAlignmentUser\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiUserAFSuggestUsersListQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SuggestAlignmentUser\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query AllReactedComments($limit: Int) {\n      CommentsWithReacts(limit: $limit) {\n        results {\n          ...CommentsListWithParentMetadata\n        }\n      }\n    }\n  "): Documents["\n    query AllReactedComments($limit: Int) {\n      CommentsWithReacts(limit: $limit) {\n        results {\n          ...CommentsListWithParentMetadata\n        }\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiLWEventEmailHistoryQuery($selector: LWEventSelector, $limit: Int, $enableTotal: Boolean) {\n    lWEvents(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...emailHistoryFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiLWEventEmailHistoryQuery($selector: LWEventSelector, $limit: Int, $enableTotal: Boolean) {\n    lWEvents(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...emailHistoryFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiModerationTemplateGroupedTemplateListQuery($selector: ModerationTemplateSelector, $limit: Int, $enableTotal: Boolean) {\n    moderationTemplates(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ModerationTemplateFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiModerationTemplateGroupedTemplateListQuery($selector: ModerationTemplateSelector, $limit: Int, $enableTotal: Boolean) {\n    moderationTemplates(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ModerationTemplateFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateModerationTemplateGroupedTemplateList($selector: SelectorInput!, $data: UpdateModerationTemplateDataInput!) {\n    updateModerationTemplate(selector: $selector, data: $data) {\n      data {\n        ...ModerationTemplateFragment\n      }\n    }\n  }\n"): Documents["\n  mutation updateModerationTemplateGroupedTemplateList($selector: SelectorInput!, $data: UpdateModerationTemplateDataInput!) {\n    updateModerationTemplate(selector: $selector, data: $data) {\n      data {\n        ...ModerationTemplateFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation RunLlmCheckForDocument($documentId: String!, $collectionName: ContentCollectionName!) {\n    runLlmCheckForDocument(documentId: $documentId, collectionName: $collectionName) {\n      ...AutomatedContentEvaluationsFragment\n    }\n  }\n"): Documents["\n  mutation RunLlmCheckForDocument($documentId: String!, $collectionName: ContentCollectionName!) {\n    runLlmCheckForDocument(documentId: $documentId, collectionName: $collectionName) {\n      ...AutomatedContentEvaluationsFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiClientIdModerationAltAccountsQuery($selector: ClientIdSelector, $limit: Int, $enableTotal: Boolean) {\n    clientIds(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ModeratorClientIDInfo\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiClientIdModerationAltAccountsQuery($selector: ClientIdSelector, $limit: Int, $enableTotal: Boolean) {\n    clientIds(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ModeratorClientIDInfo\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiUserModerationAltAccountsQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UserAltAccountsFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiUserModerationAltAccountsQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UserAltAccountsFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ModerationAltAccounts($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UserAltAccountsFragment\n      }\n    }\n  }\n"): Documents["\n  query ModerationAltAccounts($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UserAltAccountsFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query ModeratorIPAddressInfo($ipAddress: String!) {\n      moderatorViewIPAddress(ipAddress: $ipAddress) {\n        ip\n        userIds\n      }\n    }\n  "): Documents["\n    query ModeratorIPAddressInfo($ipAddress: String!) {\n      moderatorViewIPAddress(ipAddress: $ipAddress) {\n        ip\n        userIds\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUserModeratorActions($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...SunshineUsersList\n      }\n    }\n  }\n"): Documents["\n  mutation updateUserModeratorActions($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...SunshineUsersList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createModeratorAction($data: CreateModeratorActionDataInput!) {\n    createModeratorAction(data: $data) {\n      data {\n        ...ModeratorActionDisplay\n      }\n    }\n  }\n"): Documents["\n  mutation createModeratorAction($data: CreateModeratorActionDataInput!) {\n    createModeratorAction(data: $data) {\n      data {\n        ...ModeratorActionDisplay\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiConversationModeratorMessageCountQuery($selector: ConversationSelector, $limit: Int, $enableTotal: Boolean) {\n    conversations(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ConversationsMinimumInfo\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiConversationModeratorMessageCountQuery($selector: ConversationSelector, $limit: Int, $enableTotal: Boolean) {\n    conversations(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ConversationsMinimumInfo\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiUserAltAccountInfoQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshineUsersList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiUserAltAccountInfoQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshineUsersList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateModeratorActionModeratorActionItem($selector: SelectorInput!, $data: UpdateModeratorActionDataInput!) {\n    updateModeratorAction(selector: $selector, data: $data) {\n      data {\n        ...ModeratorActionDisplay\n      }\n    }\n  }\n"): Documents["\n  mutation updateModeratorActionModeratorActionItem($selector: SelectorInput!, $data: UpdateModeratorActionDataInput!) {\n    updateModeratorAction(selector: $selector, data: $data) {\n      data {\n        ...ModeratorActionDisplay\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query NewCommentModerationWarning($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentsList\n      }\n    }\n  }\n"): Documents["\n  query NewCommentModerationWarning($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createModeratorActionNewModeratorActionDialog($data: CreateModeratorActionDataInput!) {\n    createModeratorAction(data: $data) {\n      data {\n        ...ModeratorActionDisplay\n      }\n    }\n  }\n"): Documents["\n  mutation createModeratorActionNewModeratorActionDialog($data: CreateModeratorActionDataInput!) {\n    createModeratorAction(data: $data) {\n      data {\n        ...ModeratorActionDisplay\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query NewPostModerationWarning($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentsList\n      }\n    }\n  }\n"): Documents["\n  query NewPostModerationWarning($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createReportReportForm($data: CreateReportDataInput!) {\n    createReport(data: $data) {\n      data {\n        ...UnclaimedReportsList\n      }\n    }\n  }\n"): Documents["\n  mutation createReportReportForm($data: CreateReportDataInput!) {\n    createReport(data: $data) {\n      data {\n        ...UnclaimedReportsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updatePostSunshineCuratedSuggestionsItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...SunshineCurationPostsList\n      }\n    }\n  }\n"): Documents["\n  mutation updatePostSunshineCuratedSuggestionsItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...SunshineCurationPostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation setPostSuggestedForCurationSunshineCuratedSuggestionsItem($postId: String!, $suggested: Boolean!) {\n    setPostSuggestedForCuration(postId: $postId, suggested: $suggested) {\n      ...SunshineCurationPostsList\n    }\n  }\n"): Documents["\n  mutation setPostSuggestedForCurationSunshineCuratedSuggestionsItem($postId: String!, $suggested: Boolean!) {\n    setPostSuggestedForCuration(postId: $postId, suggested: $suggested) {\n      ...SunshineCurationPostsList\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiSunshineCurationPostsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshineCurationPostsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiSunshineCurationPostsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshineCurationPostsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiGoogleServiceAccountSessionSunshineGoogleServiceAccountQuery($selector: GoogleServiceAccountSessionSelector, $limit: Int, $enableTotal: Boolean) {\n    googleServiceAccountSessions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...GoogleServiceAccountSessionAdminInfo\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiGoogleServiceAccountSessionSunshineGoogleServiceAccountQuery($selector: GoogleServiceAccountSessionSelector, $limit: Int, $enableTotal: Boolean) {\n    googleServiceAccountSessions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...GoogleServiceAccountSessionAdminInfo\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateCommentSunshineNewCommentsItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsListWithParentMetadata\n      }\n    }\n  }\n"): Documents["\n  mutation updateCommentSunshineNewCommentsItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsListWithParentMetadata\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentSunshineNewCommentsListQuery($selector: CommentSelector, $limit: Int) {\n    comments(selector: $selector, limit: $limit) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n    }\n  }\n"): Documents["\n  query multiCommentSunshineNewCommentsListQuery($selector: CommentSelector, $limit: Int) {\n    comments(selector: $selector, limit: $limit) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updatePostSunshineNewPostsItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  mutation updatePostSunshineNewPostsItem($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createModeratorActionSunshineNewPostsItem($data: CreateModeratorActionDataInput!) {\n    createModeratorAction(data: $data) {\n      data {\n        _id\n      }\n    }\n  }\n"): Documents["\n  mutation createModeratorActionSunshineNewPostsItem($data: CreateModeratorActionDataInput!) {\n    createModeratorAction(data: $data) {\n      data {\n        _id\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostSunshineNewPostsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshinePostsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostSunshineNewPostsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshinePostsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiTagRelSunshineNewTagsItemQuery($selector: TagRelSelector, $limit: Int, $enableTotal: Boolean) {\n    tagRels(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagRelFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiTagRelSunshineNewTagsItemQuery($selector: TagRelSelector, $limit: Int, $enableTotal: Boolean) {\n    tagRels(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagRelFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateTagSunshineNewTagsItem($selector: SelectorInput!, $data: UpdateTagDataInput!) {\n    updateTag(selector: $selector, data: $data) {\n      data {\n        ...SunshineTagFragment\n      }\n    }\n  }\n"): Documents["\n  mutation updateTagSunshineNewTagsItem($selector: SelectorInput!, $data: UpdateTagDataInput!) {\n    updateTag(selector: $selector, data: $data) {\n      data {\n        ...SunshineTagFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiTagSunshineNewTagsListQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshineTagFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiTagSunshineNewTagsListQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshineTagFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentSunshineNewUsersInfoQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentSunshineNewUsersInfoQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsListWithParentMetadata\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiUserSunshineNewUsersListQuery($limit: Int!) {\n    users(selector: { allUsers: {} }, limit: $limit, enableTotal: true) {\n      results {\n        ...SunshineUsersList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiUserSunshineNewUsersListQuery($limit: Int!) {\n    users(selector: { allUsers: {} }, limit: $limit, enableTotal: true) {\n      results {\n        ...SunshineUsersList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SunshineQueueUsersQuery($limit: Int!) {\n    users: supermodQueueUsers(limit: $limit) {\n      results {\n        ...SunshineUsersList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query SunshineQueueUsersQuery($limit: Int!) {\n    users: supermodQueueUsers(limit: $limit) {\n      results {\n        ...SunshineUsersList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SunshineNewUsersProfileInfo($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...SunshineUsersList\n      }\n    }\n  }\n"): Documents["\n  query SunshineNewUsersProfileInfo($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...SunshineUsersList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiReportSunshineReportedContentListQuery($selector: ReportSelector, $limit: Int, $enableTotal: Boolean) {\n    reports(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UnclaimedReportsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiReportSunshineReportedContentListQuery($selector: ReportSelector, $limit: Int, $enableTotal: Boolean) {\n    reports(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UnclaimedReportsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updatePostSunshineReportedItem1($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  mutation updatePostSunshineReportedItem1($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateCommentSunshineReportedItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsListWithParentMetadata\n      }\n    }\n  }\n"): Documents["\n  mutation updateCommentSunshineReportedItem($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsListWithParentMetadata\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateReportSunshineReportedContentList($selector: SelectorInput!, $data: UpdateReportDataInput!) {\n    updateReport(selector: $selector, data: $data) {\n      data {\n        ...UnclaimedReportsList\n      }\n    }\n  }\n"): Documents["\n  mutation updateReportSunshineReportedContentList($selector: SelectorInput!, $data: UpdateReportDataInput!) {\n    updateReport(selector: $selector, data: $data) {\n      data {\n        ...UnclaimedReportsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiModerationTemplateSunshineSendMessageWithDefaultsQuery($selector: ModerationTemplateSelector, $limit: Int, $enableTotal: Boolean) {\n    moderationTemplates(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ModerationTemplateFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiModerationTemplateSunshineSendMessageWithDefaultsQuery($selector: ModerationTemplateSelector, $limit: Int, $enableTotal: Boolean) {\n    moderationTemplates(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ModerationTemplateFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiConversationSunshineUserMessagesQuery($selector: ConversationSelector, $limit: Int, $enableTotal: Boolean) {\n    conversations(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ConversationsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiConversationSunshineUserMessagesQuery($selector: ConversationSelector, $limit: Int, $enableTotal: Boolean) {\n    conversations(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ConversationsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiUserRateLimitUserRateLimitItemQuery($selector: UserRateLimitSelector, $limit: Int, $enableTotal: Boolean) {\n    userRateLimits(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UserRateLimitDisplay\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiUserRateLimitUserRateLimitItemQuery($selector: UserRateLimitSelector, $limit: Int, $enableTotal: Boolean) {\n    userRateLimits(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UserRateLimitDisplay\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUserRateLimitUserRateLimitItem1($selector: SelectorInput!, $data: UpdateUserRateLimitDataInput!) {\n    updateUserRateLimit(selector: $selector, data: $data) {\n      data {\n        ...UserRateLimitMutationFragment\n      }\n    }\n  }\n"): Documents["\n  mutation updateUserRateLimitUserRateLimitItem1($selector: SelectorInput!, $data: UpdateUserRateLimitDataInput!) {\n    updateUserRateLimit(selector: $selector, data: $data) {\n      data {\n        ...UserRateLimitMutationFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUserRateLimitUserRateLimitItem($selector: SelectorInput!, $data: UpdateUserRateLimitDataInput!) {\n    updateUserRateLimit(selector: $selector, data: $data) {\n      data {\n        ...UserRateLimitDisplay\n      }\n    }\n  }\n"): Documents["\n  mutation updateUserRateLimitUserRateLimitItem($selector: SelectorInput!, $data: UpdateUserRateLimitDataInput!) {\n    updateUserRateLimit(selector: $selector, data: $data) {\n      data {\n        ...UserRateLimitDisplay\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createUserRateLimitUserRateLimitItem1($data: CreateUserRateLimitDataInput!) {\n    createUserRateLimit(data: $data) {\n      data {\n        ...UserRateLimitMutationFragment\n      }\n    }\n  }\n"): Documents["\n  mutation createUserRateLimitUserRateLimitItem1($data: CreateUserRateLimitDataInput!) {\n    createUserRateLimit(data: $data) {\n      data {\n        ...UserRateLimitMutationFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createUserRateLimitUserRateLimitItem($data: CreateUserRateLimitDataInput!) {\n    createUserRateLimit(data: $data) {\n      data {\n        ...UserRateLimitDisplay\n      }\n    }\n  }\n"): Documents["\n  mutation createUserRateLimitUserRateLimitItem($data: CreateUserRateLimitDataInput!) {\n    createUserRateLimit(data: $data) {\n      data {\n        ...UserRateLimitDisplay\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query CurationPostViewQuery($postId: String!) {\n      curationNotices(selector: { curationNoticesPostView: { postId: $postId } }) {\n        results {\n          ...CurationNoticesFragment\n        }\n      }\n    }\n  "): Documents["\n    query CurationPostViewQuery($postId: String!) {\n      curationNotices(selector: { curationNoticesPostView: { postId: $postId } }) {\n        results {\n          ...CurationNoticesFragment\n        }\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ModerationInboxQueueQuery($userLimit: Int!, $reviewQueueLimit: Int!, $postLimit: Int!) {\n    # Must stay first, so the time is taken before the queue below is read\n    supermodQueueSnapshotTime\n    users: supermodQueueUsers(limit: $userLimit) {\n      results {\n        ...SunshineUsersList\n      }\n    }\n    reviewQueueUsers: supermodQueueUsers(limit: $reviewQueueLimit) {\n      results {\n        _id\n        reviewGroup\n      }\n    }\n    posts(selector: { sunshineNewPosts: {} }, limit: $postLimit, enableTotal: true) {\n      results {\n        ...SunshinePostsList\n      }\n      totalCount\n    }\n    classifiedPosts: posts(selector: { sunshineAutoClassifiedPosts: {} }, limit: $postLimit, enableTotal: true) {\n      results {\n        ...SunshinePostsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query ModerationInboxQueueQuery($userLimit: Int!, $reviewQueueLimit: Int!, $postLimit: Int!) {\n    # Must stay first, so the time is taken before the queue below is read\n    supermodQueueSnapshotTime\n    users: supermodQueueUsers(limit: $userLimit) {\n      results {\n        ...SunshineUsersList\n      }\n    }\n    reviewQueueUsers: supermodQueueUsers(limit: $reviewQueueLimit) {\n      results {\n        _id\n        reviewGroup\n      }\n    }\n    posts(selector: { sunshineNewPosts: {} }, limit: $postLimit, enableTotal: true) {\n      results {\n        ...SunshinePostsList\n      }\n      totalCount\n    }\n    classifiedPosts: posts(selector: { sunshineAutoClassifiedPosts: {} }, limit: $postLimit, enableTotal: true) {\n      results {\n        ...SunshinePostsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ModerationInboxCurationQuery {\n    CurationCandidatePosts(limit: 200) {\n      results {\n        ...SunshineCurationPostsListItem\n      }\n    }\n    LastCuratedDate {\n      lastCuratedDate\n    }\n  }\n"): Documents["\n  query ModerationInboxCurationQuery {\n    CurationCandidatePosts(limit: 200) {\n      results {\n        ...SunshineCurationPostsListItem\n      }\n    }\n    LastCuratedDate {\n      lastCuratedDate\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ModerationInboxTeamInboxQuery {\n    teamInboxConversations: conversations(selector: { teamInboxAwaitingReply: {} }, limit: 200) {\n      results {\n        ...TeamInboxConversation\n      }\n    }\n    openAppeals: rejectionAppeals(selector: { openAppeals: {} }, limit: 200) {\n      results {\n        ...RejectionAppealsModerationInfo\n      }\n    }\n  }\n"): Documents["\n  query ModerationInboxTeamInboxQuery {\n    teamInboxConversations: conversations(selector: { teamInboxAwaitingReply: {} }, limit: 200) {\n      results {\n        ...TeamInboxConversation\n      }\n    }\n    openAppeals: rejectionAppeals(selector: { openAppeals: {} }, limit: 200) {\n      results {\n        ...RejectionAppealsModerationInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query ModerationInboxReportsAndTagsQuery {\n    reports(selector: { sunshineSidebarReports: {} }, limit: 200) {\n      results {\n        ...UnclaimedReportsList\n      }\n    }\n    unreviewedTags: tags(selector: { unreviewedTags: {} }, limit: 200) {\n      results {\n        ...SunshineTagFragment\n      }\n    }\n  }\n"): Documents["\n  query ModerationInboxReportsAndTagsQuery {\n    reports(selector: { sunshineSidebarReports: {} }, limit: 200) {\n      results {\n        ...UnclaimedReportsList\n      }\n    }\n    unreviewedTags: tags(selector: { unreviewedTags: {} }, limit: 200) {\n      results {\n        ...SunshineTagFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query teamInboxDoneModerationInboxQuery($limit: Int) {\n    conversations(selector: { teamInboxDone: {} }, limit: $limit, enableTotal: true) {\n      results {\n        ...DoneTeamInboxConversation\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query teamInboxDoneModerationInboxQuery($limit: Int) {\n    conversations(selector: { teamInboxDone: {} }, limit: $limit, enableTotal: true) {\n      results {\n        ...DoneTeamInboxConversation\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query singleUserSupermodQuery($documentId: String) {\n    user(selector: { _id: $documentId }) {\n      result {\n        ...SunshineUsersList\n      }\n    }\n  }\n"): Documents["\n  query singleUserSupermodQuery($documentId: String) {\n    user(selector: { _id: $documentId }) {\n      result {\n        ...SunshineUsersList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiTagRelModerationTagViewQuery($selector: TagRelSelector, $limit: Int) {\n    tagRels(selector: $selector, limit: $limit) {\n      results {\n        ...TagRelFragment\n      }\n    }\n  }\n"): Documents["\n  query multiTagRelModerationTagViewQuery($selector: TagRelSelector, $limit: Int) {\n    tagRels(selector: $selector, limit: $limit) {\n      results {\n        ...TagRelFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation addOrUpvoteTagModeratorCoreTagsChecklist($tagId: String, $postId: String) {\n      addOrUpvoteTag(tagId: $tagId, postId: $postId) {\n        ...TagRelMinimumFragment\n      }\n    }\n  "): Documents["\n    mutation addOrUpvoteTagModeratorCoreTagsChecklist($tagId: String, $postId: String) {\n      addOrUpvoteTag(tagId: $tagId, postId: $postId) {\n        ...TagRelMinimumFragment\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation performVoteTagRelModeratorCoreTagsChecklist($documentId: String, $voteType: String, $extendedVote: JSON) {\n      performVoteTagRel(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n        document {\n          ...WithVoteTagRel\n        }\n      }\n    }\n  "): Documents["\n    mutation performVoteTagRelModeratorCoreTagsChecklist($documentId: String, $voteType: String, $extendedVote: JSON) {\n      performVoteTagRel(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n        document {\n          ...WithVoteTagRel\n        }\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiModerationTemplateRestrictAndNotifyModalQuery($selector: ModerationTemplateSelector, $limit: Int, $enableTotal: Boolean) {\n    moderationTemplates(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ModerationTemplateFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiModerationTemplateRestrictAndNotifyModalQuery($selector: ModerationTemplateSelector, $limit: Int, $enableTotal: Boolean) {\n    moderationTemplates(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ModerationTemplateFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation rejectContentAndRemoveFromQueueRestrictAndNotify($userId: String!, $documentId: String!, $collectionName: ContentCollectionName!, $rejectedReason: String!, $messageContent: String) {\n    rejectContentAndRemoveUserFromQueue(userId: $userId, documentId: $documentId, collectionName: $collectionName, rejectedReason: $rejectedReason, messageContent: $messageContent)\n  }\n"): Documents["\n  mutation rejectContentAndRemoveFromQueueRestrictAndNotify($userId: String!, $documentId: String!, $collectionName: ContentCollectionName!, $rejectedReason: String!, $messageContent: String) {\n    rejectContentAndRemoveUserFromQueue(userId: $userId, documentId: $documentId, collectionName: $collectionName, rejectedReason: $rejectedReason, messageContent: $messageContent)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateModeratorActionSupermod($selector: SelectorInput!, $data: UpdateModeratorActionDataInput!) {\n    updateModeratorAction(selector: $selector, data: $data) {\n      data {\n        ...ModeratorActionDisplay\n      }\n    }\n  }\n"): Documents["\n  mutation updateModeratorActionSupermod($selector: SelectorInput!, $data: UpdateModeratorActionDataInput!) {\n    updateModeratorAction(selector: $selector, data: $data) {\n      data {\n        ...ModeratorActionDisplay\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SupermodQueueChangesQuery($userIds: [String!]!, $postIds: [String!]!, $since: Date!) {\n    supermodQueueChanges(userIds: $userIds, postIds: $postIds, since: $since) {\n      documentId\n      moderatorName\n      lastChangedAt\n    }\n  }\n"): Documents["\n  query SupermodQueueChangesQuery($userIds: [String!]!, $postIds: [String!]!, $since: Date!) {\n    supermodQueueChanges(userIds: $userIds, postIds: $postIds, since: $since) {\n      documentId\n      moderatorName\n      lastChangedAt\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUserModerationKeyboard($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...SunshineUsersList\n      }\n    }\n  }\n"): Documents["\n  mutation updateUserModerationKeyboard($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...SunshineUsersList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation rejectContentAndRemoveFromQueueModerationKeyboard($userId: String!, $documentId: String!, $collectionName: ContentCollectionName!, $rejectedReason: String!) {\n    rejectContentAndRemoveUserFromQueue(userId: $userId, documentId: $documentId, collectionName: $collectionName, rejectedReason: $rejectedReason)\n  }\n"): Documents["\n  mutation rejectContentAndRemoveFromQueueModerationKeyboard($userId: String!, $documentId: String!, $collectionName: ContentCollectionName!, $rejectedReason: String!) {\n    rejectContentAndRemoveUserFromQueue(userId: $userId, documentId: $documentId, collectionName: $collectionName, rejectedReason: $rejectedReason)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation approveCurrentContentOnlyModerationKeyboard($userId: String!) {\n    approveUserCurrentContentOnly(userId: $userId)\n  }\n"): Documents["\n  mutation approveCurrentContentOnlyModerationKeyboard($userId: String!) {\n    approveUserCurrentContentOnly(userId: $userId)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updatePostPostReviewActions($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  mutation updatePostPostReviewActions($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createModeratorActionPostReviewActions($data: CreateModeratorActionDataInput!) {\n    createModeratorAction(data: $data) {\n      data {\n        _id\n      }\n    }\n  }\n"): Documents["\n  mutation createModeratorActionPostReviewActions($data: CreateModeratorActionDataInput!) {\n    createModeratorAction(data: $data) {\n      data {\n        _id\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateReportReportActions($selector: SelectorInput!, $data: UpdateReportDataInput!) {\n    updateReport(selector: $selector, data: $data) {\n      data {\n        _id\n        closedAt\n        claimedUserId\n        markedAsSpam\n      }\n    }\n  }\n"): Documents["\n  mutation updateReportReportActions($selector: SelectorInput!, $data: UpdateReportDataInput!) {\n    updateReport(selector: $selector, data: $data) {\n      data {\n        _id\n        closedAt\n        claimedUserId\n        markedAsSpam\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateCommentReportActions($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n"): Documents["\n  mutation updateCommentReportActions($selector: SelectorInput!, $data: UpdateCommentDataInput!) {\n    updateComment(selector: $selector, data: $data) {\n      data {\n        ...CommentsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updatePostReportActions($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  mutation updatePostReportActions($selector: SelectorInput!, $data: UpdatePostDataInput!) {\n    updatePost(selector: $selector, data: $data) {\n      data {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation RerunLlmCheckHook($documentId: String!, $collectionName: ContentCollectionName!) {\n    rerunLlmCheck(documentId: $documentId, collectionName: $collectionName) {\n      ...AutomatedContentEvaluationsFragment\n    }\n  }\n"): Documents["\n  mutation RerunLlmCheckHook($documentId: String!, $collectionName: ContentCollectionName!) {\n    rerunLlmCheck(documentId: $documentId, collectionName: $collectionName) {\n      ...AutomatedContentEvaluationsFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateTagTagReviewActions($selector: SelectorInput!, $data: UpdateTagDataInput!) {\n    updateTag(selector: $selector, data: $data) {\n      data {\n        ...SunshineTagFragment\n      }\n    }\n  }\n"): Documents["\n  mutation updateTagTagReviewActions($selector: SelectorInput!, $data: UpdateTagDataInput!) {\n    updateTag(selector: $selector, data: $data) {\n      data {\n        ...SunshineTagFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateRejectionAppealTeamInboxThreadUpdates($selector: SelectorInput!, $data: UpdateRejectionAppealDataInput!) {\n    updateRejectionAppeal(selector: $selector, data: $data) {\n      data {\n        ...RejectionAppealsModerationInfo\n      }\n    }\n  }\n"): Documents["\n  mutation updateRejectionAppealTeamInboxThreadUpdates($selector: SelectorInput!, $data: UpdateRejectionAppealDataInput!) {\n    updateRejectionAppeal(selector: $selector, data: $data) {\n      data {\n        ...RejectionAppealsModerationInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateConversationTeamInboxThreadUpdates($selector: SelectorInput!, $data: UpdateConversationDataInput!) {\n    updateConversation(selector: $selector, data: $data) {\n      data {\n        ...TeamInboxConversation\n      }\n    }\n  }\n"): Documents["\n  mutation updateConversationTeamInboxThreadUpdates($selector: SelectorInput!, $data: UpdateConversationDataInput!) {\n    updateConversation(selector: $selector, data: $data) {\n      data {\n        ...TeamInboxConversation\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUserContentPermissions($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...SunshineUsersList\n      }\n    }\n  }\n"): Documents["\n  mutation updateUserContentPermissions($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...SunshineUsersList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createModeratorActionContentPermissions($data: CreateModeratorActionDataInput!) {\n    createModeratorAction(data: $data) {\n      data {\n        _id\n        type\n        userId\n        endedAt\n      }\n    }\n  }\n"): Documents["\n  mutation createModeratorActionContentPermissions($data: CreateModeratorActionDataInput!) {\n    createModeratorAction(data: $data) {\n      data {\n        _id\n        type\n        userId\n        endedAt\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateModeratorActionContentPermissions($selector: SelectorInput!, $data: UpdateModeratorActionDataInput!) {\n    updateModeratorAction(selector: $selector, data: $data) {\n      data {\n        _id\n        type\n        userId\n        endedAt\n      }\n    }\n  }\n"): Documents["\n  mutation updateModeratorActionContentPermissions($selector: SelectorInput!, $data: UpdateModeratorActionDataInput!) {\n    updateModeratorAction(selector: $selector, data: $data) {\n      data {\n        _id\n        type\n        userId\n        endedAt\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation addModeratorNote($userId: String!, $note: String!) {\n    addModeratorNote(userId: $userId, note: $note) {\n      ...SunshineUsersList\n    }\n  }\n"): Documents["\n  mutation addModeratorNote($userId: String!, $note: String!) {\n    addModeratorNote(userId: $userId, note: $note) {\n      ...SunshineUsersList\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation addPostsToTag($tagId: String, $postId: String) {\n      addOrUpvoteTag(tagId: $tagId, postId: $postId) {\n        ...TagRelCreationFragment\n      }\n    }\n  "): Documents["\n    mutation addPostsToTag($tagId: String, $postId: String) {\n      addOrUpvoteTag(tagId: $tagId, postId: $postId) {\n        ...TagRelCreationFragment\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query AllPostsPageTagRevisionItem($documentId: String) {\n    revision(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...RevisionHistoryEntry\n      }\n    }\n  }\n"): Documents["\n  query AllPostsPageTagRevisionItem($documentId: String) {\n    revision(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...RevisionHistoryEntry\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiTagAllTagsAlphabeticalQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagPreviewFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiTagAllTagsAlphabeticalQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagPreviewFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query AllWikiTagsPageQuery($slugs: [String!]!) {\n    tags(selector: { tagsBySlugs: { slugs: $slugs } }) {\n      results {\n        ...ConceptItemFragment\n      }\n    }\n  }\n"): Documents["\n  query AllWikiTagsPageQuery($slugs: [String!]!) {\n    tags(selector: { tagsBySlugs: { slugs: $slugs } }) {\n      results {\n        ...ConceptItemFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiTagArbitalExplorePageQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean, $contributorsLimit: Int) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ExplorePageTagFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiTagArbitalExplorePageQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean, $contributorsLimit: Int) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ExplorePageTagFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiTagCoreTagsSectionQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagDetailsFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiTagCoreTagsSectionQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagDetailsFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query FilterMode($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagPreviewFragment\n      }\n    }\n  }\n"): Documents["\n  query FilterMode($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagPreviewFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query multiTagRelFooterTagListQuery($selector: TagRelSelector, $limit: Int, $enableTotal: Boolean) {\n      tagRels(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n        results {\n          ...TagRelMinimumFragment\n        }\n        totalCount\n      }\n    }\n  "): Documents["\n    query multiTagRelFooterTagListQuery($selector: TagRelSelector, $limit: Int, $enableTotal: Boolean) {\n      tagRels(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n        results {\n          ...TagRelMinimumFragment\n        }\n        totalCount\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation addOrUpvoteTag($tagId: String, $postId: String) {\n      addOrUpvoteTag(tagId: $tagId, postId: $postId) {\n        ...TagRelMinimumFragment\n      }\n    }\n  "): Documents["\n    mutation addOrUpvoteTag($tagId: String, $postId: String) {\n      addOrUpvoteTag(tagId: $tagId, postId: $postId) {\n        ...TagRelMinimumFragment\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiTagLWTagPageQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagWithFlagsFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiTagLWTagPageQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagWithFlagsFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query LWTagPage($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagEditFragment\n      }\n    }\n  }\n"): Documents["\n  query LWTagPage($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagEditFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateTagNewTagPage($selector: SelectorInput!, $data: UpdateTagDataInput!) {\n    updateTag(selector: $selector, data: $data) {\n      data {\n        ...TagEditFragment\n      }\n    }\n  }\n"): Documents["\n  mutation updateTagNewTagPage($selector: SelectorInput!, $data: UpdateTagDataInput!) {\n    updateTag(selector: $selector, data: $data) {\n      data {\n        ...TagEditFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiTagNewTagsListQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshineTagFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiTagNewTagsListQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SunshineTagFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query getRandomTag {\n      RandomTag {slug}\n    }\n  "): Documents["\n    query getRandomTag {\n      RandomTag {slug}\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiMultiDocumentRedlinkTagPageQuery($selector: MultiDocumentSelector, $limit: Int, $enableTotal: Boolean) {\n    multiDocuments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...MultiDocumentMinimumInfo\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiMultiDocumentRedlinkTagPageQuery($selector: MultiDocumentSelector, $limit: Int, $enableTotal: Boolean) {\n    multiDocuments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...MultiDocumentMinimumInfo\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiTagRedlinkTagPageQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagBasicInfo\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiTagRedlinkTagPageQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagBasicInfo\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiSubscriptionSubscribeButtonQuery($selector: SubscriptionSelector, $limit: Int, $enableTotal: Boolean) {\n    subscriptions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SubscriptionState\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiSubscriptionSubscribeButtonQuery($selector: SubscriptionSelector, $limit: Int, $enableTotal: Boolean) {\n    subscriptions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SubscriptionState\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createSubscriptionSubscribeButton($data: CreateSubscriptionDataInput!) {\n    createSubscription(data: $data) {\n      data {\n        ...SubscriptionState\n      }\n    }\n  }\n"): Documents["\n  mutation createSubscriptionSubscribeButton($data: CreateSubscriptionDataInput!) {\n    createSubscription(data: $data) {\n      data {\n        ...SubscriptionState\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiMultiDocumentSummariesEditFormQuery($selector: MultiDocumentSelector, $limit: Int, $enableTotal: Boolean) {\n    multiDocuments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...MultiDocumentContentDisplay\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiMultiDocumentSummariesEditFormQuery($selector: MultiDocumentSelector, $limit: Int, $enableTotal: Boolean) {\n    multiDocuments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...MultiDocumentContentDisplay\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation reorderSummaries($parentDocumentId: String!, $parentDocumentCollectionName: String!, $summaryIds: [String!]!) {\n      reorderSummaries(parentDocumentId: $parentDocumentId, parentDocumentCollectionName: $parentDocumentCollectionName, summaryIds: $summaryIds)\n    }\n  "): Documents["\n    mutation reorderSummaries($parentDocumentId: String!, $parentDocumentCollectionName: String!, $summaryIds: [String!]!) {\n      reorderSummaries(parentDocumentId: $parentDocumentId, parentDocumentCollectionName: $parentDocumentCollectionName, summaryIds: $summaryIds)\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateMultiDocumentSummaryForm($selector: SelectorInput!, $data: UpdateMultiDocumentDataInput!) {\n    updateMultiDocument(selector: $selector, data: $data) {\n      data {\n        ...MultiDocumentContentDisplay\n      }\n    }\n  }\n"): Documents["\n  mutation updateMultiDocumentSummaryForm($selector: SelectorInput!, $data: UpdateMultiDocumentDataInput!) {\n    updateMultiDocument(selector: $selector, data: $data) {\n      data {\n        ...MultiDocumentContentDisplay\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createMultiDocumentSummaryForm($data: CreateMultiDocumentDataInput!) {\n    createMultiDocument(data: $data) {\n      data {\n        ...MultiDocumentContentDisplay\n      }\n    }\n  }\n"): Documents["\n  mutation createMultiDocumentSummaryForm($data: CreateMultiDocumentDataInput!) {\n    createMultiDocument(data: $data) {\n      data {\n        ...MultiDocumentContentDisplay\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiRevisionTagCompareRevisionsQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionHistoryEntry\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiRevisionTagCompareRevisionsQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionHistoryEntry\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query TagContributorsList($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagFullContributorsList\n      }\n    }\n  }\n"): Documents["\n  query TagContributorsList($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagFullContributorsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentTagDiscussionQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentTagDiscussionQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentTagDiscussionButtonQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentTagDiscussionButtonQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentTagDiscussionSectionQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiCommentTagDiscussionSectionQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...CommentsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiRevisionTagEditsByUserQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionTagFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiRevisionTagEditsByUserQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {\n    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...RevisionTagFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query getTagUpdates($before: Date!, $after: Date!) {\n      TagUpdatesInTimeBlock(before: $before, after: $after) {\n        tag {\n          ...TagHistoryFragment\n        }\n        revisionIds\n        commentCount\n        commentIds\n        lastRevisedAt\n        lastCommentedAt\n        added\n        removed\n        users {\n          ...UsersMinimumInfo\n        }\n        documentDeletions {\n          userId\n          documentId\n          netChange\n          type\n          docFields {\n            _id\n            slug\n            tabTitle\n            tabSubtitle\n          }\n          createdAt\n        }\n      }\n    }\n  "): Documents["\n    query getTagUpdates($before: Date!, $after: Date!) {\n      TagUpdatesInTimeBlock(before: $before, after: $after) {\n        tag {\n          ...TagHistoryFragment\n        }\n        revisionIds\n        commentCount\n        commentIds\n        lastRevisedAt\n        lastCommentedAt\n        added\n        removed\n        users {\n          ...UsersMinimumInfo\n        }\n        documentDeletions {\n          userId\n          documentId\n          netChange\n          type\n          docFields {\n            _id\n            slug\n            tabTitle\n            tabSubtitle\n          }\n          createdAt\n        }\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateTagFlagTagFlagEditAndNewForm($selector: SelectorInput!, $data: UpdateTagFlagDataInput!) {\n    updateTagFlag(selector: $selector, data: $data) {\n      data {\n        ...TagFlagFragment\n      }\n    }\n  }\n"): Documents["\n  mutation updateTagFlagTagFlagEditAndNewForm($selector: SelectorInput!, $data: UpdateTagFlagDataInput!) {\n    updateTagFlag(selector: $selector, data: $data) {\n      data {\n        ...TagFlagFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createTagFlagTagFlagEditAndNewForm($data: CreateTagFlagDataInput!) {\n    createTagFlag(data: $data) {\n      data {\n        ...TagFlagFragment\n      }\n    }\n  }\n"): Documents["\n  mutation createTagFlagTagFlagEditAndNewForm($data: CreateTagFlagDataInput!) {\n    createTagFlag(data: $data) {\n      data {\n        ...TagFlagFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiTagTagFlagItemQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagWithFlagsFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiTagTagFlagItemQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagWithFlagsFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query TagFlagItem($documentId: String) {\n    tagFlag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagFlagFragment\n      }\n    }\n  }\n"): Documents["\n  query TagFlagItem($documentId: String) {\n    tagFlag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagFlagFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateTagTagForm($selector: SelectorInput!, $data: UpdateTagDataInput!) {\n    updateTag(selector: $selector, data: $data) {\n      data {\n        ...TagWithFlagsFragment\n      }\n    }\n  }\n"): Documents["\n  mutation updateTagTagForm($selector: SelectorInput!, $data: UpdateTagDataInput!) {\n    updateTag(selector: $selector, data: $data) {\n      data {\n        ...TagWithFlagsFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createTagTagForm($data: CreateTagDataInput!) {\n    createTag(data: $data) {\n      data {\n        ...TagWithFlagsFragment\n      }\n    }\n  }\n"): Documents["\n  mutation createTagTagForm($data: CreateTagDataInput!) {\n    createTag(data: $data) {\n      data {\n        ...TagWithFlagsFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiChapterTagIntroSequenceQuery($selector: ChapterSelector, $limit: Int, $enableTotal: Boolean) {\n    chapters(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ChaptersFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiChapterTagIntroSequenceQuery($selector: ChapterSelector, $limit: Int, $enableTotal: Boolean) {\n    chapters(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...ChaptersFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query TagMergePage($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagFragment\n      }\n    }\n  }\n"): Documents["\n  query TagMergePage($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation mergeTags(\n      $sourceTagId: String!\n      $targetTagId: String!\n      $transferSubtags: Boolean!\n      $redirectSource: Boolean!\n    ) {\n      mergeTags(\n        sourceTagId: $sourceTagId\n        targetTagId: $targetTagId\n        transferSubtags: $transferSubtags\n        redirectSource: $redirectSource\n      )\n    }\n  "): Documents["\n    mutation mergeTags(\n      $sourceTagId: String!\n      $targetTagId: String!\n      $transferSubtags: Boolean!\n      $redirectSource: Boolean!\n    ) {\n      mergeTags(\n        sourceTagId: $sourceTagId\n        targetTagId: $targetTagId\n        transferSubtags: $transferSubtags\n        redirectSource: $redirectSource\n      )\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation promoteLensToMain($lensId: String!) {\n      promoteLensToMain(lensId: $lensId)\n    }\n  "): Documents["\n    mutation promoteLensToMain($lensId: String!) {\n      promoteLensToMain(lensId: $lensId)\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostTagPreviewQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsList\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostTagPreviewQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsList\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query TagSearchHit($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagPreviewFragment\n      }\n    }\n  }\n"): Documents["\n  query TagSearchHit($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagPreviewFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiVoteTagVoteActivityQuery($selector: VoteSelector, $limit: Int, $enableTotal: Boolean) {\n    votes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagVotingActivity\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiVoteTagVoteActivityQuery($selector: VoteSelector, $limit: Int, $enableTotal: Boolean) {\n    votes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagVotingActivity\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiTagFlagTaggingDashboardQuery($selector: TagFlagSelector, $limit: Int, $enableTotal: Boolean) {\n    tagFlags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagFlagFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiTagFlagTaggingDashboardQuery($selector: TagFlagSelector, $limit: Int, $enableTotal: Boolean) {\n    tagFlags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagFlagFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiTagTaggingDashboardQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagWithFlagsFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiTagTaggingDashboardQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagWithFlagsFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query TaggingDashboard($documentId: String) {\n    tagFlag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagFlagEditFragment\n      }\n    }\n  }\n"): Documents["\n  query TaggingDashboard($documentId: String) {\n    tagFlag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagFlagEditFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiTagRelTagsDetailsItemQuery($selector: TagRelSelector, $limit: Int, $enableTotal: Boolean) {\n    tagRels(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagRelFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiTagRelTagsDetailsItemQuery($selector: TagRelSelector, $limit: Int, $enableTotal: Boolean) {\n    tagRels(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagRelFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query TagsDetailsItem($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagEditFragment\n      }\n    }\n  }\n"): Documents["\n  query TagsDetailsItem($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagEditFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query GetTagsByCoreTagId(\n      $coreTagId: String,\n      $limit: Int,\n      $searchTagIds: [String]\n    ) {\n      TagsByCoreTagId(\n        coreTagId: $coreTagId,\n        limit: $limit,\n        searchTagIds: $searchTagIds\n      ) {\n        tags {\n          ...ConceptItemFragment\n        }\n        totalCount\n      }\n    }\n  "): Documents["\n    query GetTagsByCoreTagId(\n      $coreTagId: String,\n      $limit: Int,\n      $searchTagIds: [String]\n    ) {\n      TagsByCoreTagId(\n        coreTagId: $coreTagId,\n        limit: $limit,\n        searchTagIds: $searchTagIds\n      ) {\n        tags {\n          ...ConceptItemFragment\n        }\n        totalCount\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateMultiDocumentLensForm($selector: SelectorInput!, $data: UpdateMultiDocumentDataInput!) {\n    updateMultiDocument(selector: $selector, data: $data) {\n      data {\n        ...MultiDocumentEdit\n      }\n    }\n  }\n"): Documents["\n  mutation updateMultiDocumentLensForm($selector: SelectorInput!, $data: UpdateMultiDocumentDataInput!) {\n    updateMultiDocument(selector: $selector, data: $data) {\n      data {\n        ...MultiDocumentEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createMultiDocumentLensForm($data: CreateMultiDocumentDataInput!) {\n    createMultiDocument(data: $data) {\n      data {\n        ...MultiDocumentEdit\n      }\n    }\n  }\n"): Documents["\n  mutation createMultiDocumentLensForm($data: CreateMultiDocumentDataInput!) {\n    createMultiDocument(data: $data) {\n      data {\n        ...MultiDocumentEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query tagFragmentBySlug($selector: TagSelector, $limit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagFragment\n      }\n    }\n  }\n"): Documents["\n  query tagFragmentBySlug($selector: TagSelector, $limit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query tagBasicInfoBySlug($selector: TagSelector, $limit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagBasicInfo\n      }\n    }\n  }\n"): Documents["\n  query tagBasicInfoBySlug($selector: TagSelector, $limit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagBasicInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query allTagsPageFragmentBySlug($selector: TagSelector, $limit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...AllTagsPageFragment\n      }\n    }\n  }\n"): Documents["\n  query allTagsPageFragmentBySlug($selector: TagSelector, $limit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...AllTagsPageFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query tagPageFragmentBySlug($selector: TagSelector, $limit: Int, $contributorsLimit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagPageFragment\n      }\n    }\n  }\n"): Documents["\n  query tagPageFragmentBySlug($selector: TagSelector, $limit: Int, $contributorsLimit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagPageFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query tagPageWithRevisionFragmentBySlug($selector: TagSelector, $limit: Int, $version: String, $contributorsLimit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagPageWithRevisionFragment\n      }\n    }\n  }\n"): Documents["\n  query tagPageWithRevisionFragmentBySlug($selector: TagSelector, $limit: Int, $version: String, $contributorsLimit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagPageWithRevisionFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query tagEditFragmentBySlug($selector: TagSelector, $limit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagEditFragment\n      }\n    }\n  }\n"): Documents["\n  query tagEditFragmentBySlug($selector: TagSelector, $limit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagEditFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query tagHistoryFragmentBySlug($selector: TagSelector, $limit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagHistoryFragment\n      }\n    }\n  }\n"): Documents["\n  query tagHistoryFragmentBySlug($selector: TagSelector, $limit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagHistoryFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query tagPageWithArbitalContentFragmentBySlug($selector: TagSelector, $limit: Int, $contributorsLimit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagPageWithArbitalContentFragment\n      }\n    }\n  }\n"): Documents["\n  query tagPageWithArbitalContentFragmentBySlug($selector: TagSelector, $limit: Int, $contributorsLimit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagPageWithArbitalContentFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query tagPageRevisionWithArbitalContentFragmentBySlug($selector: TagSelector, $limit: Int, $version: String, $contributorsLimit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagPageRevisionWithArbitalContentFragment\n      }\n    }\n  }\n"): Documents["\n  query tagPageRevisionWithArbitalContentFragmentBySlug($selector: TagSelector, $limit: Int, $version: String, $contributorsLimit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagPageRevisionWithArbitalContentFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query tagPageWithArbitalContentAndLensRevisionFragmentBySlug($selector: TagSelector, $limit: Int, $version: String, $contributorsLimit: Int, $lensSlug: String) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagPageWithArbitalContentAndLensRevisionFragment\n      }\n    }\n  }\n"): Documents["\n  query tagPageWithArbitalContentAndLensRevisionFragmentBySlug($selector: TagSelector, $limit: Int, $version: String, $contributorsLimit: Int, $lensSlug: String) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagPageWithArbitalContentAndLensRevisionFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiTagCoreTagsChecklistQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiTagCoreTagsChecklistQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {\n    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...TagFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query getTagOrLensPreview($slug: String!, $hash: String) {\n    TagPreview(slug: $slug, hash: $hash) {\n      tag {\n        ...TagPreviewFragment\n      }\n      lens {\n        ...LensPreviewFragment\n      }\n      summaries {\n        ...SummaryPreviewFragment\n      }\n    }\n  }\n"): Documents["\n  query getTagOrLensPreview($slug: String!, $hash: String) {\n    TagPreview(slug: $slug, hash: $hash) {\n      tag {\n        ...TagPreviewFragment\n      }\n      lens {\n        ...LensPreviewFragment\n      }\n      summaries {\n        ...SummaryPreviewFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query getTagOrLensSectionPreview($slug: String!, $hash: String) {\n    TagPreview(slug: $slug, hash: $hash) {\n      tag {\n        ...TagSectionPreviewFragment\n      }\n      lens {\n        ...LensPreviewFragment\n      }\n      summaries {\n        ...SummaryPreviewFragment\n      }\n    }\n  }\n"): Documents["\n  query getTagOrLensSectionPreview($slug: String!, $hash: String) {\n    TagPreview(slug: $slug, hash: $hash) {\n      tag {\n        ...TagSectionPreviewFragment\n      }\n      lens {\n        ...LensPreviewFragment\n      }\n      summaries {\n        ...SummaryPreviewFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query getTagPreview($selector: TagSelector, $limit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagPreviewFragment\n      }\n    }\n  }\n"): Documents["\n  query getTagPreview($selector: TagSelector, $limit: Int) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagPreviewFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query getTagSectionPreview($selector: TagSelector, $limit: Int, $hash: String) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagSectionPreviewFragment\n      }\n    }\n  }\n"): Documents["\n  query getTagSectionPreview($selector: TagSelector, $limit: Int, $hash: String) {\n    tags(selector: $selector, limit: $limit) {\n      results {\n        ...TagSectionPreviewFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SequencesPageTitle($documentId: String) {\n    sequence(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...SequencesPageTitleFragment\n      }\n    }\n  }\n"): Documents["\n  query SequencesPageTitle($documentId: String) {\n    sequence(input: { selector: { documentId: $documentId } }, allowNull: true) {\n      result {\n        ...SequencesPageTitleFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiUserUserPageTitleQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersMinimumInfo\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiUserUserPageTitleQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersMinimumInfo\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UltraFeedFullComment($documentId: String!) {\n    comment(selector: { _id: $documentId }) {\n      result {\n        _id\n        contents {\n          _id\n          html\n        }\n      }\n    }\n  }\n"): Documents["\n  query UltraFeedFullComment($documentId: String!) {\n    comment(selector: { _id: $documentId }) {\n      result {\n        _id\n        contents {\n          _id\n          html\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SingleCommentForFeedback($documentId: String!) {\n    comment(input: { selector: { _id: $documentId } }) {\n      result {\n        ...UltraFeedComment\n      }\n    }\n  }\n"): Documents["\n  query SingleCommentForFeedback($documentId: String!) {\n    comment(input: { selector: { _id: $documentId } }) {\n      result {\n        ...UltraFeedComment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query LocalPostQuery($documentId: String!) {\n    post(selector: { _id: $documentId }) {\n      result {\n        _id\n        contents {\n          _id\n          html\n        }\n      }\n    }\n  }\n"): Documents["\n  query LocalPostQuery($documentId: String!) {\n    post(selector: { _id: $documentId }) {\n      result {\n        _id\n        contents {\n          _id\n          html\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UltraFeedThreadPost($documentId: String) {\n    post(selector: { _id: $documentId }) {\n      result {\n        ...UltraFeedPost\n      }\n    }\n  }\n"): Documents["\n  query UltraFeedThreadPost($documentId: String) {\n    post(selector: { _id: $documentId }) {\n      result {\n        ...UltraFeedPost\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createUltraFeedEvent($data: CreateUltraFeedEventDataInput!) {\n    createUltraFeedEvent(data: $data) {\n      data {\n        _id\n      }\n    }\n  }\n"): Documents["\n  mutation createUltraFeedEvent($data: CreateUltraFeedEventDataInput!) {\n    createUltraFeedEvent(data: $data) {\n      data {\n        _id\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUltraFeedEvent($selector: String!, $data: UpdateUltraFeedEventDataInput!) {\n    updateUltraFeedEvent(selector: $selector, data: $data) {\n      data {\n        _id\n      }\n    }\n  }\n"): Documents["\n  mutation updateUltraFeedEvent($selector: String!, $data: UpdateUltraFeedEventDataInput!) {\n    updateUltraFeedEvent(selector: $selector, data: $data) {\n      data {\n        _id\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation connectCrossposter($token: String) {\n      connectCrossposter(token: $token)\n    }\n  "): Documents["\n    mutation connectCrossposter($token: String) {\n      connectCrossposter(token: $token)\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation useEmailToken($token: String) {\n      useEmailToken(token: $token)\n    }\n  "): Documents["\n    mutation useEmailToken($token: String) {\n      useEmailToken(token: $token)\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation sendEventTriggeredDM($eventType: String!) {\n      sendEventTriggeredDM(eventType: $eventType)\n    }\n  "): Documents["\n    mutation sendEventTriggeredDM($eventType: String!) {\n      sendEventTriggeredDM(eventType: $eventType)\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query userTooltipProfileQuery($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        _id\n        voteReceivedCount\n        htmlBio\n      }\n    }\n  }\n"): Documents["\n  query userTooltipProfileQuery($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        _id\n        voteReceivedCount\n        htmlBio\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query TopKarmaUsers($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersMinimumInfo\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query TopKarmaUsers($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersMinimumInfo\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query AirtableLeaderboards {\n    AirtableLeaderboards {\n      name\n      leaderboardAmount\n    }\n  }\n"): Documents["\n  query AirtableLeaderboards {\n    AirtableLeaderboards {\n      name\n      leaderboardAmount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n        query getNetKarmaChangesForAuthorsOverPeriod($days: Int!, $limit: Int!) {\n          NetKarmaChangesForAuthorsOverPeriod(days: $days, limit: $limit) {\n            userId\n            netKarma\n          }\n        }\n      "): Documents["\n        query getNetKarmaChangesForAuthorsOverPeriod($days: Int!, $limit: Int!) {\n          NetKarmaChangesForAuthorsOverPeriod(days: $days, limit: $limit) {\n            userId\n            netKarma\n          }\n        }\n      "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation login($username: String, $password: String) {\n      login(username: $username, password: $password) {\n        token\n      }\n    }\n  "): Documents["\n    mutation login($username: String, $password: String) {\n      login(username: $username, password: $password) {\n        token\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation signup($email: String, $username: String, $password: String, $subscribeToCurated: Boolean, $reCaptchaToken: String, $abTestKey: String) {\n      signup(email: $email, username: $username, password: $password, subscribeToCurated: $subscribeToCurated, reCaptchaToken: $reCaptchaToken, abTestKey: $abTestKey) {\n        token\n      }\n    }\n  "): Documents["\n    mutation signup($email: String, $username: String, $password: String, $subscribeToCurated: Boolean, $reCaptchaToken: String, $abTestKey: String) {\n      signup(email: $email, username: $username, password: $password, subscribeToCurated: $subscribeToCurated, reCaptchaToken: $reCaptchaToken, abTestKey: $abTestKey) {\n        token\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation resetPassword($email: String) {\n      resetPassword(email: $email)\n    }\n  "): Documents["\n    mutation resetPassword($email: String) {\n      resetPassword(email: $email)\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    mutation usePasswordResetEmailToken($token: String, $args: JSON) {\n      useEmailToken(token: $token, args: $args)\n    }\n  "): Documents["\n    mutation usePasswordResetEmailToken($token: String, $args: JSON) {\n      useEmailToken(token: $token, args: $args)\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiSubscriptionSubscriptionsListQuery($selector: SubscriptionSelector, $limit: Int, $enableTotal: Boolean) {\n    subscriptions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SubscriptionState\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiSubscriptionSubscriptionsListQuery($selector: SubscriptionSelector, $limit: Int, $enableTotal: Boolean) {\n    subscriptions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...SubscriptionState\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UserContentFeedPosts($userId: String!, $limit: Int!, $sortedBy: String!) {\n    posts(selector: { userPosts: { userId: $userId, sortedBy: $sortedBy, authorIsUnreviewed: null } }, limit: $limit, enableTotal: true) {\n      results {\n        ...UltraFeedPost\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query UserContentFeedPosts($userId: String!, $limit: Int!, $sortedBy: String!) {\n    posts(selector: { userPosts: { userId: $userId, sortedBy: $sortedBy, authorIsUnreviewed: null } }, limit: $limit, enableTotal: true) {\n      results {\n        ...UltraFeedPost\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UserContentFeedComments($userId: String!, $limit: Int!, $sortBy: String!) {\n    comments(selector: { profileComments: { userId: $userId, sortBy: $sortBy } }, limit: $limit, enableTotal: true) {\n      results {\n        ...UltraFeedComment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query UserContentFeedComments($userId: String!, $limit: Int!, $sortBy: String!) {\n    comments(selector: { profileComments: { userId: $userId, sortBy: $sortBy } }, limit: $limit, enableTotal: true) {\n      results {\n        ...UltraFeedComment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UserContentFeedWikiEdits($userId: String!, $limit: Int!) {\n    revisions(selector: { revisionsByUser: { userId: $userId } }, limit: $limit, enableTotal: true) {\n      results {\n        ...RevisionTagFragment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query UserContentFeedWikiEdits($userId: String!, $limit: Int!) {\n    revisions(selector: { revisionsByUser: { userId: $userId } }, limit: $limit, enableTotal: true) {\n      results {\n        ...RevisionTagFragment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UserContentFeedShortform($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UltraFeedComment\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query UserContentFeedShortform($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {\n    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UltraFeedComment\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UserContentFeedThread($topLevelCommentId: String!, $limit: Int) {\n    comments(selector: { repliesToCommentThreadIncludingRoot: { topLevelCommentId: $topLevelCommentId } }, limit: $limit) {\n      results {\n        ...UltraFeedComment\n      }\n    }\n  }\n"): Documents["\n  query UserContentFeedThread($topLevelCommentId: String!, $limit: Int) {\n    comments(selector: { repliesToCommentThreadIncludingRoot: { topLevelCommentId: $topLevelCommentId } }, limit: $limit) {\n      results {\n        ...UltraFeedComment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UsersNameWrapper($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"): Documents["\n  query UsersNameWrapper($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiUserUsersProfileQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersProfile\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiUserUsersProfileQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {\n    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...UsersProfile\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query CommentNotificationFilterSettingsHistory($userId: String!) {\n    commentNotificationFilterHistory(userId: $userId) {\n      commentKarma\n      commenterKarma\n      commenterIsFollowed\n      topLevelOnMyPost\n      downthreadOnMyPost\n      replyToMyComment\n    }\n  }\n"): Documents["\n  query CommentNotificationFilterSettingsHistory($userId: String!) {\n    commentNotificationFilterHistory(userId: $userId) {\n      commentKarma\n      commenterKarma\n      commenterIsFollowed\n      topLevelOnMyPost\n      downthreadOnMyPost\n      replyToMyComment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUserDeactivateAccountSection($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersEdit\n      }\n    }\n  }\n"): Documents["\n  mutation updateUserDeactivateAccountSection($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUserDeleteAccountSection($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersEdit\n      }\n    }\n  }\n"): Documents["\n  mutation updateUserDeleteAccountSection($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UsersSearchForMerge($query: String!) {\n    UsersSearchForMerge(query: $query) {\n      ...UsersMergeSearchResult\n    }\n  }\n"): Documents["\n  query UsersSearchForMerge($query: String!) {\n    UsersSearchForMerge(query: $query) {\n      ...UsersMergeSearchResult\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation MergeAccounts($sourceUserId: String!, $targetUserId: String!, $dryRun: Boolean!) {\n    MergeAccounts(sourceUserId: $sourceUserId, targetUserId: $targetUserId, dryRun: $dryRun) {\n      completed\n      success\n      failures {\n        stage\n        message\n        collectionName\n        documentId\n      }\n    }\n  }\n"): Documents["\n  mutation MergeAccounts($sourceUserId: String!, $targetUserId: String!, $dryRun: Boolean!) {\n    MergeAccounts(sourceUserId: $sourceUserId, targetUserId: $targetUserId, dryRun: $dryRun) {\n      completed\n      success\n      failures {\n        stage\n        message\n        collectionName\n        documentId\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation SoftDeleteUser($userId: String!) {\n    SoftDeleteUser(userId: $userId)\n  }\n"): Documents["\n  mutation SoftDeleteUser($userId: String!) {\n    SoftDeleteUser(userId: $userId)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UserTopPostsForManager($selector: PostSelector, $limit: Int) {\n    posts(selector: $selector, limit: $limit) {\n      results {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  query UserTopPostsForManager($selector: PostSelector, $limit: Int) {\n    posts(selector: $selector, limit: $limit) {\n      results {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UsersAccountTargetUser($slug: String!) {\n    GetUserBySlug(slug: $slug) {\n      ...UsersMinimumInfo\n    }\n  }\n"): Documents["\n  query UsersAccountTargetUser($slug: String!) {\n    GetUserBySlug(slug: $slug) {\n      ...UsersMinimumInfo\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UsersAccountManagementGetUserBySlug($slug: String!) {\n    GetUserBySlug(slug: $slug) {\n      ...UsersEdit\n    }\n  }\n"): Documents["\n  query UsersAccountManagementGetUserBySlug($slug: String!) {\n    GetUserBySlug(slug: $slug) {\n      ...UsersEdit\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UsersEditFormGetUserBySlug($slug: String!) {\n    GetUserBySlug(slug: $slug) {\n      ...UsersEdit\n    }\n  }\n"): Documents["\n  query UsersEditFormGetUserBySlug($slug: String!) {\n    GetUserBySlug(slug: $slug) {\n      ...UsersEdit\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUserAutoSavedSettings($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersEdit\n      }\n    }\n  }\n"): Documents["\n  mutation updateUserAutoSavedSettings($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query KarmaChangeNotifier($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UserKarmaChanges\n      }\n    }\n  }\n"): Documents["\n  query KarmaChangeNotifier($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UserKarmaChanges\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation karmaChangesCheckedKarmaChangeNotifier($startDate: Date, $endDate: Date) {\n    karmaChangesChecked(startDate: $startDate, endDate: $endDate)\n  }\n"): Documents["\n  mutation karmaChangesCheckedKarmaChangeNotifier($startDate: Date, $endDate: Date) {\n    karmaChangesChecked(startDate: $startDate, endDate: $endDate)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query KarmaChangePostBodies($selector: PostSelector, $limit: Int) {\n    posts(selector: $selector, limit: $limit, enableTotal: false) {\n      results {\n        _id\n        contentsExcerpt {\n          _id\n          htmlHighlight\n        }\n      }\n    }\n  }\n"): Documents["\n  query KarmaChangePostBodies($selector: PostSelector, $limit: Int) {\n    posts(selector: $selector, limit: $limit, enableTotal: false) {\n      results {\n        _id\n        contentsExcerpt {\n          _id\n          htmlHighlight\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query KarmaChangeCommentBodies($selector: CommentSelector, $limit: Int) {\n    comments(selector: $selector, limit: $limit, enableTotal: false) {\n      results {\n        _id\n        contents {\n          _id\n          html\n        }\n      }\n    }\n  }\n"): Documents["\n  query KarmaChangeCommentBodies($selector: CommentSelector, $limit: Int) {\n    comments(selector: $selector, limit: $limit, enableTotal: false) {\n      results {\n        _id\n        contents {\n          _id\n          html\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SubscribedUser($documentId: String!) {\n    user(input: { selector: { _id: $documentId } }) {\n      result {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"): Documents["\n  query SubscribedUser($documentId: String!) {\n    user(input: { selector: { _id: $documentId } }) {\n      result {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SubscribedPost($documentId: String!) {\n    post(input: { selector: { _id: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  query SubscribedPost($documentId: String!) {\n    post(input: { selector: { _id: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SubscribedComment($documentId: String!) {\n    comment(input: { selector: { _id: $documentId } }) {\n      result {\n        ...CommentsListWithParentMetadata\n      }\n    }\n  }\n"): Documents["\n  query SubscribedComment($documentId: String!) {\n    comment(input: { selector: { _id: $documentId } }) {\n      result {\n        ...CommentsListWithParentMetadata\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SubscribedLocalgroup($documentId: String!) {\n    localgroup(input: { selector: { _id: $documentId } }) {\n      result {\n        ...localGroupsBase\n      }\n    }\n  }\n"): Documents["\n  query SubscribedLocalgroup($documentId: String!) {\n    localgroup(input: { selector: { _id: $documentId } }) {\n      result {\n        ...localGroupsBase\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SubscribedTag($documentId: String!) {\n    tag(input: { selector: { _id: $documentId } }) {\n      result {\n        ...TagPreviewFragment\n      }\n    }\n  }\n"): Documents["\n  query SubscribedTag($documentId: String!) {\n    tag(input: { selector: { _id: $documentId } }) {\n      result {\n        ...TagPreviewFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SubscribedSequence($documentId: String!) {\n    sequence(input: { selector: { _id: $documentId } }) {\n      result {\n        ...SequencesPageTitleFragment\n      }\n    }\n  }\n"): Documents["\n  query SubscribedSequence($documentId: String!) {\n    sequence(input: { selector: { _id: $documentId } }) {\n      result {\n        ...SequencesPageTitleFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query RecentPostsByUser($userId: String!, $limit: Int!) {\n    posts(selector: { userPosts: { userId: $userId, sortedBy: \"new\" } }, limit: $limit) {\n      results {\n        ...SmallPostLink\n      }\n    }\n  }\n"): Documents["\n  query RecentPostsByUser($userId: String!, $limit: Int!) {\n    posts(selector: { userPosts: { userId: $userId, sortedBy: \"new\" } }, limit: $limit) {\n      results {\n        ...SmallPostLink\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation updateUserReactionsPalette($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n"): Documents["\n  mutation updateUserReactionsPalette($selector: SelectorInput!, $data: UpdateUserDataInput!) {\n    updateUser(selector: $selector, data: $data) {\n      data {\n        ...UsersCurrent\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation performVoteComment($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVoteComment(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVoteComment\n      }\n      showVotingPatternWarning\n    }\n  }\n"): Documents["\n  mutation performVoteComment($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVoteComment(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVoteComment\n      }\n      showVotingPatternWarning\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation performVotePost($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVotePost(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVotePost\n      }\n      showVotingPatternWarning\n    }\n  }\n"): Documents["\n  mutation performVotePost($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVotePost(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVotePost\n      }\n      showVotingPatternWarning\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation performVoteTagRel($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVoteTagRel(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVoteTagRel\n      }\n      showVotingPatternWarning\n    }\n  }\n"): Documents["\n  mutation performVoteTagRel($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVoteTagRel(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVoteTagRel\n      }\n      showVotingPatternWarning\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation performVoteRevision($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVoteRevision(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVoteRevision\n      }\n      showVotingPatternWarning\n    }\n  }\n"): Documents["\n  mutation performVoteRevision($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVoteRevision(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVoteRevision\n      }\n      showVotingPatternWarning\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation performVoteTag($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVoteTag(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVoteTag\n      }\n      showVotingPatternWarning\n    }\n  }\n"): Documents["\n  mutation performVoteTag($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVoteTag(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVoteTag\n      }\n      showVotingPatternWarning\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation performVoteMultiDocument($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVoteMultiDocument(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVoteMultiDocument\n      }\n      showVotingPatternWarning\n    }\n  }\n"): Documents["\n  mutation performVoteMultiDocument($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVoteMultiDocument(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVoteMultiDocument\n      }\n      showVotingPatternWarning\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation performVoteMessage($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVoteMessage(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVoteMessage\n      }\n      showVotingPatternWarning\n    }\n  }\n"): Documents["\n  mutation performVoteMessage($documentId: String, $voteType: String, $extendedVote: JSON) {\n    performVoteMessage(documentId: $documentId, voteType: $voteType, extendedVote: $extendedVote) {\n      document {\n        ...WithVoteMessage\n      }\n      showVotingPatternWarning\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query emailstests($documentId: String, $version: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsRevision\n      }\n    }\n  }\n"): Documents["\n  query emailstests($documentId: String, $version: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsRevision\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment AiDigestIssuesList on AiDigestIssue {\n    _id\n    subject\n    createdAt\n    trigger\n    countsTowardHistory\n  }\n"): Documents["\n  fragment AiDigestIssuesList on AiDigestIssue {\n    _id\n    subject\n    createdAt\n    trigger\n    countsTowardHistory\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment AiDigestIssuesContent on AiDigestIssue {\n    ...AiDigestIssuesList\n    spec\n  }\n"): Documents["\n  fragment AiDigestIssuesContent on AiDigestIssue {\n    ...AiDigestIssuesList\n    spec\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment AutomatedContentEvaluationsFragment on AutomatedContentEvaluation {\n    _id\n    score\n    sentenceScores {\n      sentence\n      score\n    }\n    aiChoice\n    aiReasoning\n    aiCoT\n    pangramApiVersion\n    pangramScore\n    pangramFractionAi\n    pangramFractionAiAssisted\n    pangramFractionHuman\n    pangramMaxScore\n    pangramPrediction\n    pangramWindowScores {\n      text\n      score\n      startIndex\n      endIndex\n      label\n      confidence\n      wordCount\n    }\n  }\n"): Documents["\n  fragment AutomatedContentEvaluationsFragment on AutomatedContentEvaluation {\n    _id\n    score\n    sentenceScores {\n      sentence\n      score\n    }\n    aiChoice\n    aiReasoning\n    aiCoT\n    pangramApiVersion\n    pangramScore\n    pangramFractionAi\n    pangramFractionAiAssisted\n    pangramFractionHuman\n    pangramMaxScore\n    pangramPrediction\n    pangramWindowScores {\n      text\n      score\n      startIndex\n      endIndex\n      label\n      confidence\n      wordCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment BookmarksMinimumInfoFragment on Bookmark {\n    _id\n    active\n  }\n"): Documents["\n  fragment BookmarksMinimumInfoFragment on Bookmark {\n    _id\n    active\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment BookmarksWithDocumentFragment on Bookmark {\n    ...BookmarksMinimumInfoFragment\n    post {\n      ...PostsListWithVotes\n    }\n  }\n"): Documents["\n  fragment BookmarksWithDocumentFragment on Bookmark {\n    ...BookmarksMinimumInfoFragment\n    post {\n      ...PostsListWithVotes\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment BookmarksWithCommentFragment on Bookmark {\n    ...BookmarksMinimumInfoFragment\n    comment {\n      ...CommentsListWithParentMetadata\n    }\n  }\n"): Documents["\n  fragment BookmarksWithCommentFragment on Bookmark {\n    ...BookmarksMinimumInfoFragment\n    comment {\n      ...CommentsListWithParentMetadata\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment BookmarksFeedItemFragment on Bookmark {\n    ...BookmarksMinimumInfoFragment\n    collectionName\n    lastUpdated\n    post {\n      ...UltraFeedPost\n    }\n    comment {\n      ...UltraFeedComment\n    }\n  }\n"): Documents["\n  fragment BookmarksFeedItemFragment on Bookmark {\n    ...BookmarksMinimumInfoFragment\n    collectionName\n    lastUpdated\n    post {\n      ...UltraFeedPost\n    }\n    comment {\n      ...UltraFeedComment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment BookPageFragment on Book {\n    _id\n    createdAt\n    title\n    number\n    subtitle\n    tocTitle\n    contents {\n      ...RevisionDisplay\n    }\n    sequenceIds\n    sequences {\n      ...SequencesPageWithChaptersFragment\n    }\n    postIds\n    posts {\n      ...PostsListWithVotes\n    }\n    collectionId\n    displaySequencesAsGrid\n    hideProgressBar\n    showChapters\n  }\n"): Documents["\n  fragment BookPageFragment on Book {\n    _id\n    createdAt\n    title\n    number\n    subtitle\n    tocTitle\n    contents {\n      ...RevisionDisplay\n    }\n    sequenceIds\n    sequences {\n      ...SequencesPageWithChaptersFragment\n    }\n    postIds\n    posts {\n      ...PostsListWithVotes\n    }\n    collectionId\n    displaySequencesAsGrid\n    hideProgressBar\n    showChapters\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment BookEdit on Book {\n    ...BookPageFragment\n    contents {\n      ...RevisionEdit\n    }\n  }\n"): Documents["\n  fragment BookEdit on Book {\n    ...BookPageFragment\n    contents {\n      ...RevisionEdit\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment ChaptersFragment on Chapter {\n    _id\n    createdAt\n    title\n    subtitle\n    contents {\n      ...RevisionDisplay\n    }\n    number\n    sequenceId\n    postIds\n    posts {\n      ...PostsListWithVotes\n    }\n  }\n"): Documents["\n  fragment ChaptersFragment on Chapter {\n    _id\n    createdAt\n    title\n    subtitle\n    contents {\n      ...RevisionDisplay\n    }\n    number\n    sequenceId\n    postIds\n    posts {\n      ...PostsListWithVotes\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SlimChapter on Chapter {\n    _id\n    createdAt\n    title\n    subtitle\n    contents {\n      ...RevisionDisplay\n    }\n    number\n    sequenceId\n    postIds\n    posts {\n      ...ChapterPostSlim\n    }\n  }\n"): Documents["\n  fragment SlimChapter on Chapter {\n    _id\n    createdAt\n    title\n    subtitle\n    contents {\n      ...RevisionDisplay\n    }\n    number\n    sequenceId\n    postIds\n    posts {\n      ...ChapterPostSlim\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment ChaptersEdit on Chapter {\n    ...ChaptersFragment\n    contents {\n      ...RevisionEdit\n    }\n  }\n"): Documents["\n  fragment ChaptersEdit on Chapter {\n    ...ChaptersFragment\n    contents {\n      ...RevisionEdit\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment CkEditorUserSessionInfo on CkEditorUserSession {\n    _id\n    userId\n    documentId\n    endedAt\n    endedBy\n  }\n"): Documents["\n  fragment CkEditorUserSessionInfo on CkEditorUserSession {\n    _id\n    userId\n    documentId\n    endedAt\n    endedBy\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment ModeratorClientIDInfo on ClientId {\n    _id\n    clientId\n    createdAt\n    firstSeenReferrer\n    firstSeenLandingPage\n    users {\n      ...UsersMinimumInfo\n    }\n  }\n"): Documents["\n  fragment ModeratorClientIDInfo on ClientId {\n    _id\n    clientId\n    createdAt\n    firstSeenReferrer\n    firstSeenLandingPage\n    users {\n      ...UsersMinimumInfo\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment CollectionContinueReadingFragment on Collection {\n    _id\n    title\n    slug\n    gridImageId\n  }\n"): Documents["\n  fragment CollectionContinueReadingFragment on Collection {\n    _id\n    title\n    slug\n    gridImageId\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment CollectionsPageFragment on Collection {\n    _id\n    createdAt\n    slug\n    userId\n    user {\n      ...UsersMinimumInfo\n    }\n    title\n    contents {\n      ...RevisionDisplay\n    }\n    firstPageLink\n    gridImageId\n    books {\n      ...BookPageFragment\n    }\n    hideStartReadingButton\n    noindex\n  }\n"): Documents["\n  fragment CollectionsPageFragment on Collection {\n    _id\n    createdAt\n    slug\n    userId\n    user {\n      ...UsersMinimumInfo\n    }\n    title\n    contents {\n      ...RevisionDisplay\n    }\n    firstPageLink\n    gridImageId\n    books {\n      ...BookPageFragment\n    }\n    hideStartReadingButton\n    noindex\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment CollectionsEditFragment on Collection {\n    ...CollectionsPageFragment\n    contents {\n      ...RevisionEdit\n    }\n  }\n"): Documents["\n  fragment CollectionsEditFragment on Collection {\n    ...CollectionsPageFragment\n    contents {\n      ...RevisionEdit\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment CommentsListBase on Comment {\n    _id\n    postId\n    tagId\n    tag {\n      _id\n      slug\n    }\n    relevantTagIds\n    relevantTags {\n      ...TagBasicInfo\n    }\n    tagCommentType\n    parentCommentId\n    topLevelCommentId\n    descendentCount\n    title\n    postedAt\n    lastEditedAt\n    repliesBlockedUntil\n    userId\n    draft\n    deleted\n    deletedPublic\n    deletedByUserId\n    deletedReason\n    hideAuthor\n    authorIsUnreviewed\n    user {\n      ...UsersMinimumInfo\n    }\n    llmRunId\n    currentUserVote\n    currentUserExtendedVote\n    isBookmarked\n    baseScore\n    extendedScore\n    score\n    voteCount\n    af\n    afDate\n    moveToAlignmentUserId\n    afBaseScore\n    afExtendedScore\n    suggestForAlignmentUserIds\n    reviewForAlignmentUserId\n    needsReview\n    answer\n    parentAnswerId\n    retracted\n    postVersion\n    reviewedByUserId\n    shortform\n    shortformFrontpage\n    lastSubthreadActivity\n    moderatorHat\n    hideModeratorHat\n    nominatedForReview\n    reviewingForReview\n    promoted\n    promotedByUser {\n      ...UsersMinimumInfo\n    }\n    directChildrenCount\n    votingSystem\n    isPinnedOnProfile\n    debateResponse\n    rejected\n    rejectedReason\n    originalDialogueId\n  }\n"): Documents["\n  fragment CommentsListBase on Comment {\n    _id\n    postId\n    tagId\n    tag {\n      _id\n      slug\n    }\n    relevantTagIds\n    relevantTags {\n      ...TagBasicInfo\n    }\n    tagCommentType\n    parentCommentId\n    topLevelCommentId\n    descendentCount\n    title\n    postedAt\n    lastEditedAt\n    repliesBlockedUntil\n    userId\n    draft\n    deleted\n    deletedPublic\n    deletedByUserId\n    deletedReason\n    hideAuthor\n    authorIsUnreviewed\n    user {\n      ...UsersMinimumInfo\n    }\n    llmRunId\n    currentUserVote\n    currentUserExtendedVote\n    isBookmarked\n    baseScore\n    extendedScore\n    score\n    voteCount\n    af\n    afDate\n    moveToAlignmentUserId\n    afBaseScore\n    afExtendedScore\n    suggestForAlignmentUserIds\n    reviewForAlignmentUserId\n    needsReview\n    answer\n    parentAnswerId\n    retracted\n    postVersion\n    reviewedByUserId\n    shortform\n    shortformFrontpage\n    lastSubthreadActivity\n    moderatorHat\n    hideModeratorHat\n    nominatedForReview\n    reviewingForReview\n    promoted\n    promotedByUser {\n      ...UsersMinimumInfo\n    }\n    directChildrenCount\n    votingSystem\n    isPinnedOnProfile\n    debateResponse\n    rejected\n    rejectedReason\n    originalDialogueId\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment CommentsList on Comment {\n    ...CommentsListBase\n    contents {\n      _id\n      html\n      plaintextMainText(maxLength: 160)\n      wordCount\n    }\n  }\n"): Documents["\n  fragment CommentsList on Comment {\n    ...CommentsListBase\n    contents {\n      _id\n      html\n      plaintextMainText(maxLength: 160)\n      wordCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment CommentsListWithTopLevelComment on Comment {\n    ...CommentsList\n    topLevelComment {\n      ...CommentsList\n    }\n  }\n"): Documents["\n  fragment CommentsListWithTopLevelComment on Comment {\n    ...CommentsList\n    topLevelComment {\n      ...CommentsList\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UltraFeedCommentContents on Revision {\n    _id\n    htmlFeedExcerpt\n    plaintextMainText(maxLength: 160)\n    wordCount\n  }\n"): Documents["\n  fragment UltraFeedCommentContents on Revision {\n    _id\n    htmlFeedExcerpt\n    plaintextMainText(maxLength: 160)\n    wordCount\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment CommentsListWithFeedExcerpt on Comment {\n    ...CommentsList\n    contents {\n      ...UltraFeedCommentContents\n    }\n  }\n"): Documents["\n  fragment CommentsListWithFeedExcerpt on Comment {\n    ...CommentsList\n    contents {\n      ...UltraFeedCommentContents\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UltraFeedComment on Comment {\n    ...CommentsListBase\n    contents {\n      ...UltraFeedCommentContents\n    }\n    post {\n      ...UltraFeedPost\n    }\n  }\n"): Documents["\n  fragment UltraFeedComment on Comment {\n    ...CommentsListBase\n    contents {\n      ...UltraFeedCommentContents\n    }\n    post {\n      ...UltraFeedPost\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment ShortformComments on Comment {\n    ...CommentsList\n    post {\n      ...PostsMinimumInfo\n    }\n  }\n"): Documents["\n  fragment ShortformComments on Comment {\n    ...CommentsList\n    post {\n      ...PostsMinimumInfo\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment FrontpageShortformComments on Comment {\n    ...ShortformComments\n    contents {\n      multiLinePreview: plaintextMainText(maxLength: 500)\n    }\n    latestChildren {\n      _id\n      postedAt\n      user {\n        _id\n        displayName\n      }\n    }\n  }\n"): Documents["\n  fragment FrontpageShortformComments on Comment {\n    ...ShortformComments\n    contents {\n      multiLinePreview: plaintextMainText(maxLength: 500)\n    }\n    latestChildren {\n      _id\n      postedAt\n      user {\n        _id\n        displayName\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment DraftComments on Comment {\n    ...CommentsList\n    post {\n      ...PostsMinimumInfo\n    }\n    parentComment {\n      _id\n      user {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"): Documents["\n  fragment DraftComments on Comment {\n    ...CommentsList\n    post {\n      ...PostsMinimumInfo\n    }\n    parentComment {\n      _id\n      user {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment CommentWithRepliesFragment on Comment {\n    ...CommentsList\n    lastSubthreadActivity\n    latestChildren {\n      ...CommentsList\n    }\n    tag {\n      ...TagBasicInfo\n    }\n    post {\n      ...PostsBase\n    }\n  }\n"): Documents["\n  fragment CommentWithRepliesFragment on Comment {\n    ...CommentsList\n    lastSubthreadActivity\n    latestChildren {\n      ...CommentsList\n    }\n    tag {\n      ...TagBasicInfo\n    }\n    post {\n      ...PostsBase\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment CommentEdit on Comment {\n    ...CommentsList\n    relevantTagIds\n    contents {\n      ...RevisionEdit\n    }\n  }\n"): Documents["\n  fragment CommentEdit on Comment {\n    ...CommentsList\n    relevantTagIds\n    contents {\n      ...RevisionEdit\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment DeletedCommentsMetaData on Comment {\n    _id\n    deleted\n    deletedDate\n    deletedByUser {\n      _id\n      displayName\n    }\n    deletedReason\n    deletedPublic\n  }\n"): Documents["\n  fragment DeletedCommentsMetaData on Comment {\n    _id\n    deleted\n    deletedDate\n    deletedByUser {\n      _id\n      displayName\n    }\n    deletedReason\n    deletedPublic\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment CommentsListWithParentMetadata on Comment {\n    ...CommentsList\n    post {\n      ...PostsMinimumInfo\n      isRead\n    }\n    tag {\n      ...TagBasicInfo\n    }\n  }\n"): Documents["\n  fragment CommentsListWithParentMetadata on Comment {\n    ...CommentsList\n    post {\n      ...PostsMinimumInfo\n      isRead\n    }\n    tag {\n      ...TagBasicInfo\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SunshineCommentsList on Comment {\n    ...CommentsListWithParentMetadata\n    automatedContentEvaluations {\n      ...AutomatedContentEvaluationsFragment\n    }\n  }\n"): Documents["\n  fragment SunshineCommentsList on Comment {\n    ...CommentsListWithParentMetadata\n    automatedContentEvaluations {\n      ...AutomatedContentEvaluationsFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment WithVoteComment on Comment {\n    __typename\n    _id\n    currentUserVote\n    currentUserExtendedVote\n    baseScore\n    extendedScore\n    score\n    afBaseScore\n    afExtendedScore\n    voteCount\n  }\n"): Documents["\n  fragment WithVoteComment on Comment {\n    __typename\n    _id\n    currentUserVote\n    currentUserExtendedVote\n    baseScore\n    extendedScore\n    score\n    afBaseScore\n    afExtendedScore\n    voteCount\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment CommentsForAutocomplete on Comment {\n    _id\n    postId\n    baseScore\n    extendedScore\n    createdAt\n    user {\n      ...UsersMinimumInfo\n    }\n    contents {\n      markdown\n    }\n    post {\n      ...PostsForAutocomplete\n    }\n  }\n"): Documents["\n  fragment CommentsForAutocomplete on Comment {\n    _id\n    postId\n    baseScore\n    extendedScore\n    createdAt\n    user {\n      ...UsersMinimumInfo\n    }\n    contents {\n      markdown\n    }\n    post {\n      ...PostsForAutocomplete\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment CommentsForAutocompleteWithParents on Comment {\n    ...CommentsForAutocomplete\n    parentComment {\n      ...CommentsForAutocomplete\n      parentComment {\n        ...CommentsForAutocomplete\n        parentComment {\n          ...CommentsForAutocomplete\n          parentComment {\n            ...CommentsForAutocomplete\n            parentComment {\n              ...CommentsForAutocomplete\n              parentComment {\n                ...CommentsForAutocomplete\n                parentComment {\n                  ...CommentsForAutocomplete\n                  parentComment {\n                    ...CommentsForAutocomplete\n                    parentComment {\n                      ...CommentsForAutocomplete\n                      parentComment {\n                        ...CommentsForAutocomplete\n                      }\n                    }\n                  }\n                }\n              }\n            }\n          }\n        }\n      }\n    }\n  }\n"): Documents["\n  fragment CommentsForAutocompleteWithParents on Comment {\n    ...CommentsForAutocomplete\n    parentComment {\n      ...CommentsForAutocomplete\n      parentComment {\n        ...CommentsForAutocomplete\n        parentComment {\n          ...CommentsForAutocomplete\n          parentComment {\n            ...CommentsForAutocomplete\n            parentComment {\n              ...CommentsForAutocomplete\n              parentComment {\n                ...CommentsForAutocomplete\n                parentComment {\n                  ...CommentsForAutocomplete\n                  parentComment {\n                    ...CommentsForAutocomplete\n                    parentComment {\n                      ...CommentsForAutocomplete\n                      parentComment {\n                        ...CommentsForAutocomplete\n                      }\n                    }\n                  }\n                }\n              }\n            }\n          }\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SuggestAlignmentComment on Comment {\n    ...CommentsList\n    post {\n      ...PostsMinimumInfo\n    }\n    suggestForAlignmentUserIds\n    suggestForAlignmentUsers {\n      _id\n      displayName\n    }\n  }\n"): Documents["\n  fragment SuggestAlignmentComment on Comment {\n    ...CommentsList\n    post {\n      ...PostsMinimumInfo\n    }\n    suggestForAlignmentUserIds\n    suggestForAlignmentUsers {\n      _id\n      displayName\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment CommentsMarkdownFragment on Comment {\n    _id\n    postId\n    parentCommentId\n    postedAt\n    baseScore\n    voteCount\n    votingSystem\n    extendedScore\n    user { _id slug displayName }\n    contents { agentMarkdown plaintextMainText }\n  }\n"): Documents["\n  fragment CommentsMarkdownFragment on Comment {\n    _id\n    postId\n    parentCommentId\n    postedAt\n    baseScore\n    voteCount\n    votingSystem\n    extendedScore\n    user { _id slug displayName }\n    contents { agentMarkdown plaintextMainText }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\nfragment AiDigestEmailComment on Comment {\n  _id\n  postedAt\n  parentCommentId\n  shortform\n  tagCommentType\n  contents {\n    plaintextMainText\n  }\n  user {\n    _id\n    displayName\n  }\n  post {\n    _id\n    slug\n    title\n  }\n  tag {\n    _id\n    slug\n    name\n  }\n}\n"): Documents["\nfragment AiDigestEmailComment on Comment {\n  _id\n  postedAt\n  parentCommentId\n  shortform\n  tagCommentType\n  contents {\n    plaintextMainText\n  }\n  user {\n    _id\n    displayName\n  }\n  post {\n    _id\n    slug\n    title\n  }\n  tag {\n    _id\n    slug\n    name\n  }\n}\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment ConversationsMinimumInfo on Conversation {\n    _id\n    createdAt\n    latestActivity\n    title\n    participantIds\n    archivedByIds\n    messageCount\n    moderator\n  }\n"): Documents["\n  fragment ConversationsMinimumInfo on Conversation {\n    _id\n    createdAt\n    latestActivity\n    title\n    participantIds\n    archivedByIds\n    messageCount\n    moderator\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment ConversationsList on Conversation {\n    ...ConversationsMinimumInfo\n    participants {\n      ...UsersMinimumInfo\n    }\n    latestMessage {\n      ...messageListFragment\n    }\n  }\n"): Documents["\n  fragment ConversationsList on Conversation {\n    ...ConversationsMinimumInfo\n    participants {\n      ...UsersMinimumInfo\n    }\n    latestMessage {\n      ...messageListFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment ConversationsListWithReadStatus on Conversation {\n    ...ConversationsList\n    hasUnreadMessages\n  }\n"): Documents["\n  fragment ConversationsListWithReadStatus on Conversation {\n    ...ConversationsList\n    hasUnreadMessages\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TeamInboxConversation on Conversation {\n    ...ConversationsList\n    awaitingModeratorReply\n    moderatorReplyWaitingSince\n    nonStaffParticipants {\n      ...SunshineUsersList\n    }\n  }\n"): Documents["\n  fragment TeamInboxConversation on Conversation {\n    ...ConversationsList\n    awaitingModeratorReply\n    moderatorReplyWaitingSince\n    nonStaffParticipants {\n      ...SunshineUsersList\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment DoneTeamInboxConversation on Conversation {\n    ...TeamInboxConversation\n    rejectionAppeal {\n      ...RejectionAppealsModerationInfo\n    }\n  }\n"): Documents["\n  fragment DoneTeamInboxConversation on Conversation {\n    ...TeamInboxConversation\n    rejectionAppeal {\n      ...RejectionAppealsModerationInfo\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment CurationNoticesFragment on CurationNotice {\n    _id\n    createdAt\n    userId\n    user {\n      ...UsersMinimumInfo\n    }\n    commentId\n    comment {\n      ...CommentsList\n    }\n    postId\n    post {\n      ...PostsMinimumInfo\n    }\n    deleted\n    contents {\n      ...RevisionEdit\n    }\n  }\n"): Documents["\n  fragment CurationNoticesFragment on CurationNotice {\n    _id\n    createdAt\n    userId\n    user {\n      ...UsersMinimumInfo\n    }\n    commentId\n    comment {\n      ...CommentsList\n    }\n    postId\n    post {\n      ...PostsMinimumInfo\n    }\n    deleted\n    contents {\n      ...RevisionEdit\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment ElicitQuestionFragment on ElicitQuestion {\n    _id\n    title\n    notes\n    resolution\n    resolvesBy\n  }\n"): Documents["\n  fragment ElicitQuestionFragment on ElicitQuestion {\n    _id\n    title\n    notes\n    resolution\n    resolvesBy\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment FieldChangeFragment on FieldChange {\n    _id\n    createdAt\n    userId\n    changeGroup\n    documentId\n    fieldName\n    oldValue\n    newValue\n  }\n"): Documents["\n  fragment FieldChangeFragment on FieldChange {\n    _id\n    createdAt\n    userId\n    changeGroup\n    documentId\n    fieldName\n    oldValue\n    newValue\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment GoogleServiceAccountSessionAdminInfo on GoogleServiceAccountSession {\n    _id\n    email\n    estimatedExpiry\n  }\n"): Documents["\n  fragment GoogleServiceAccountSessionAdminInfo on GoogleServiceAccountSession {\n    _id\n    email\n    estimatedExpiry\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment JargonTerms on JargonTerm {\n    _id\n    postId\n    term\n    contents {\n      ...RevisionEdit\n    }\n    humansAndOrAIEdited\n    approved\n    deleted\n    altTerms\n  }\n"): Documents["\n  fragment JargonTerms on JargonTerm {\n    _id\n    postId\n    term\n    contents {\n      ...RevisionEdit\n    }\n    humansAndOrAIEdited\n    approved\n    deleted\n    altTerms\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment JargonTermsPost on JargonTerm {\n    _id\n    term\n    humansAndOrAIEdited\n    approved\n    deleted\n    altTerms\n    contents {\n      ...RevisionDisplay\n    }\n  }\n"): Documents["\n  fragment JargonTermsPost on JargonTerm {\n    _id\n    term\n    humansAndOrAIEdited\n    approved\n    deleted\n    altTerms\n    contents {\n      ...RevisionDisplay\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment LlmConversationsFragment on LlmConversation {\n    _id\n    userId\n    title\n    createdAt\n    lastUpdatedAt\n    deleted\n  }\n"): Documents["\n  fragment LlmConversationsFragment on LlmConversation {\n    _id\n    userId\n    title\n    createdAt\n    lastUpdatedAt\n    deleted\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment LlmConversationsViewingPageFragment on LlmConversation {\n    ...LlmConversationsFragment\n    totalCharacterCount\n    user {\n      ...UsersMinimumInfo\n    }\n  }\n"): Documents["\n  fragment LlmConversationsViewingPageFragment on LlmConversation {\n    ...LlmConversationsFragment\n    totalCharacterCount\n    user {\n      ...UsersMinimumInfo\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment LlmConversationsWithMessagesFragment on LlmConversation {\n    ...LlmConversationsFragment\n    messages {\n      ...LlmMessagesFragment\n    }\n  }\n"): Documents["\n  fragment LlmConversationsWithMessagesFragment on LlmConversation {\n    ...LlmConversationsFragment\n    messages {\n      ...LlmMessagesFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment LlmMessagesFragment on LlmMessage {\n    _id\n    userId\n    conversationId\n    role\n    content\n    createdAt\n  }\n"): Documents["\n  fragment LlmMessagesFragment on LlmMessage {\n    _id\n    userId\n    conversationId\n    role\n    content\n    createdAt\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment LlmRunTranscriptEntryFragment on LlmRunTranscriptEntry {\n    _id\n    type\n    text\n    toolCallId\n    toolName\n    query\n    url\n    title\n  }\n"): Documents["\n  fragment LlmRunTranscriptEntryFragment on LlmRunTranscriptEntry {\n    _id\n    type\n    text\n    toolCallId\n    toolName\n    query\n    url\n    title\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment LlmRunPageFragment on LlmRun {\n    _id\n    createdAt\n    status\n    modelName\n    post {\n      _id\n      slug\n      title\n    }\n    triggerCommentId\n    replyCommentId\n    systemPrompt\n    contextMessage\n    transcriptEntries {\n      ...LlmRunTranscriptEntryFragment\n    }\n    response\n    error\n  }\n"): Documents["\n  fragment LlmRunPageFragment on LlmRun {\n    _id\n    createdAt\n    status\n    modelName\n    post {\n      _id\n      slug\n      title\n    }\n    triggerCommentId\n    replyCommentId\n    systemPrompt\n    contextMessage\n    transcriptEntries {\n      ...LlmRunTranscriptEntryFragment\n    }\n    response\n    error\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment localGroupsBase on Localgroup {\n    _id\n    createdAt\n    organizerIds\n    organizers {\n      ...UsersMinimumInfo\n    }\n    lastActivity\n    name\n    nameInAnotherLanguage\n    isOnline\n    location\n    googleLocation\n    mongoLocation\n    types\n    categories\n    contactInfo\n    facebookLink\n    facebookPageLink\n    meetupLink\n    slackLink\n    website\n    bannerImageId\n    inactive\n    deleted\n  }\n"): Documents["\n  fragment localGroupsBase on Localgroup {\n    _id\n    createdAt\n    organizerIds\n    organizers {\n      ...UsersMinimumInfo\n    }\n    lastActivity\n    name\n    nameInAnotherLanguage\n    isOnline\n    location\n    googleLocation\n    mongoLocation\n    types\n    categories\n    contactInfo\n    facebookLink\n    facebookPageLink\n    meetupLink\n    slackLink\n    website\n    bannerImageId\n    inactive\n    deleted\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment localGroupsHomeFragment on Localgroup {\n    ...localGroupsBase\n    contents {\n      ...RevisionDisplay\n    }\n  }\n"): Documents["\n  fragment localGroupsHomeFragment on Localgroup {\n    ...localGroupsBase\n    contents {\n      ...RevisionDisplay\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment localGroupsEdit on Localgroup {\n    ...localGroupsBase\n    contents {\n      ...RevisionEdit\n    }\n  }\n"): Documents["\n  fragment localGroupsEdit on Localgroup {\n    ...localGroupsBase\n    contents {\n      ...RevisionEdit\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment localGroupsIsOnline on Localgroup {\n    _id\n    name\n    isOnline\n  }\n"): Documents["\n  fragment localGroupsIsOnline on Localgroup {\n    _id\n    name\n    isOnline\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment newEventFragment on LWEvent {\n    _id\n    createdAt\n    userId\n    name\n    important\n    properties\n    intercom\n  }\n"): Documents["\n  fragment newEventFragment on LWEvent {\n    _id\n    createdAt\n    userId\n    name\n    important\n    properties\n    intercom\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment lastEventFragment on LWEvent {\n    _id\n    createdAt\n    documentId\n    userId\n    name\n    important\n    properties\n    intercom\n  }\n"): Documents["\n  fragment lastEventFragment on LWEvent {\n    _id\n    createdAt\n    documentId\n    userId\n    name\n    important\n    properties\n    intercom\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment emailHistoryFragment on LWEvent {\n    _id\n    createdAt\n    userId\n    name\n    properties\n  }\n"): Documents["\n  fragment emailHistoryFragment on LWEvent {\n    _id\n    createdAt\n    userId\n    name\n    properties\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment messageListFragment on Message {\n    _id\n    user {\n      ...UsersMinimumInfo\n      profileImageId\n    }\n    contents {\n      html\n      plaintextMainText\n    }\n    createdAt\n    conversationId\n    voteCount\n    baseScore\n    score\n    extendedScore\n    currentUserVote\n    currentUserExtendedVote\n  }\n"): Documents["\n  fragment messageListFragment on Message {\n    _id\n    user {\n      ...UsersMinimumInfo\n      profileImageId\n    }\n    contents {\n      html\n      plaintextMainText\n    }\n    createdAt\n    conversationId\n    voteCount\n    baseScore\n    score\n    extendedScore\n    currentUserVote\n    currentUserExtendedVote\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment WithVoteMessage on Message {\n    __typename\n    _id\n    score\n    baseScore\n    extendedScore\n    afBaseScore\n    voteCount\n    currentUserVote\n    currentUserExtendedVote\n  }\n"): Documents["\n  fragment WithVoteMessage on Message {\n    __typename\n    _id\n    score\n    baseScore\n    extendedScore\n    afBaseScore\n    voteCount\n    currentUserVote\n    currentUserExtendedVote\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment ModerationTemplateFragment on ModerationTemplate {\n    _id\n    name\n    collectionName\n    order\n    groupLabel\n    deleted\n    contents {\n      ...RevisionEdit\n    }\n  }\n"): Documents["\n  fragment ModerationTemplateFragment on ModerationTemplate {\n    _id\n    name\n    collectionName\n    order\n    groupLabel\n    deleted\n    contents {\n      ...RevisionEdit\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment ModeratorActionDisplay on ModeratorAction {\n    _id\n    user {\n      ...UsersMinimumInfo\n    }\n    userId\n    type\n    active\n    createdAt\n    endedAt\n  }\n"): Documents["\n  fragment ModeratorActionDisplay on ModeratorAction {\n    _id\n    user {\n      ...UsersMinimumInfo\n    }\n    userId\n    type\n    active\n    createdAt\n    endedAt\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment MultiDocumentMinimumInfo on MultiDocument {\n    _id\n    parentDocumentId\n    collectionName\n    fieldName\n    userId\n    slug\n    oldSlugs\n    title\n    tabTitle\n    tabSubtitle\n    preview\n    index\n    deleted\n    createdAt\n    legacyData\n\n    baseScore\n    extendedScore\n    score\n    afBaseScore\n    afExtendedScore\n    voteCount\n    currentUserVote\n    currentUserExtendedVote\n  }\n"): Documents["\n  fragment MultiDocumentMinimumInfo on MultiDocument {\n    _id\n    parentDocumentId\n    collectionName\n    fieldName\n    userId\n    slug\n    oldSlugs\n    title\n    tabTitle\n    tabSubtitle\n    preview\n    index\n    deleted\n    createdAt\n    legacyData\n\n    baseScore\n    extendedScore\n    score\n    afBaseScore\n    afExtendedScore\n    voteCount\n    currentUserVote\n    currentUserExtendedVote\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment MultiDocumentContentDisplay on MultiDocument {\n    ...MultiDocumentMinimumInfo\n    tableOfContents\n    textLastUpdatedAt\n    contents {\n      ...RevisionEdit\n    }\n  }\n"): Documents["\n  fragment MultiDocumentContentDisplay on MultiDocument {\n    ...MultiDocumentMinimumInfo\n    tableOfContents\n    textLastUpdatedAt\n    contents {\n      ...RevisionEdit\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment LensPreviewFragment on MultiDocument {\n    ...MultiDocumentMinimumInfo\n    contents {\n      _id\n      htmlHighlight\n    }\n  }\n"): Documents["\n  fragment LensPreviewFragment on MultiDocument {\n    ...MultiDocumentMinimumInfo\n    contents {\n      _id\n      htmlHighlight\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SummaryPreviewFragment on MultiDocument {\n    _id\n    tabTitle\n    contents {\n      _id\n      html\n    }\n  }\n"): Documents["\n  fragment SummaryPreviewFragment on MultiDocument {\n    _id\n    tabTitle\n    contents {\n      _id\n      html\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment MultiDocumentEdit on MultiDocument {\n    ...MultiDocumentContentDisplay\n    arbitalLinkedPages {\n      ...ArbitalLinkedPagesFragment\n    }\n    summaries {\n      ...MultiDocumentContentDisplay\n    }\n    textLastUpdatedAt\n  }\n"): Documents["\n  fragment MultiDocumentEdit on MultiDocument {\n    ...MultiDocumentContentDisplay\n    arbitalLinkedPages {\n      ...ArbitalLinkedPagesFragment\n    }\n    summaries {\n      ...MultiDocumentContentDisplay\n    }\n    textLastUpdatedAt\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment MultiDocumentParentDocument on MultiDocument {\n    ...MultiDocumentEdit\n    parentTag {\n      ...TagHistoryFragment\n    }\n  }\n"): Documents["\n  fragment MultiDocumentParentDocument on MultiDocument {\n    ...MultiDocumentEdit\n    parentTag {\n      ...TagHistoryFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment MultiDocumentWithContributors on MultiDocument {\n    ...MultiDocumentEdit\n    contributors {\n      totalCount\n      contributors {\n        user {\n          ...UsersMinimumInfo\n        }\n        currentAttributionCharCount\n      }\n    }\n  }\n"): Documents["\n  fragment MultiDocumentWithContributors on MultiDocument {\n    ...MultiDocumentEdit\n    contributors {\n      totalCount\n      contributors {\n        user {\n          ...UsersMinimumInfo\n        }\n        currentAttributionCharCount\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment MultiDocumentRevision on MultiDocument {\n    ...MultiDocumentMinimumInfo\n    contents(version: $version) {\n      ...RevisionEdit\n    }\n    tableOfContents(version: $version)\n  }\n"): Documents["\n  fragment MultiDocumentRevision on MultiDocument {\n    ...MultiDocumentMinimumInfo\n    contents(version: $version) {\n      ...RevisionEdit\n    }\n    tableOfContents(version: $version)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment MultiDocumentWithContributorsRevision on MultiDocument {\n    ...MultiDocumentRevision\n    contributors(version: $version) {\n      totalCount\n      contributors {\n        user {\n          ...UsersMinimumInfo\n        }\n        currentAttributionCharCount\n        contributionScore\n      }\n    }\n    arbitalLinkedPages {\n      ...ArbitalLinkedPagesFragment\n    }\n    textLastUpdatedAt\n  }\n"): Documents["\n  fragment MultiDocumentWithContributorsRevision on MultiDocument {\n    ...MultiDocumentRevision\n    contributors(version: $version) {\n      totalCount\n      contributors {\n        user {\n          ...UsersMinimumInfo\n        }\n        currentAttributionCharCount\n        contributionScore\n      }\n    }\n    arbitalLinkedPages {\n      ...ArbitalLinkedPagesFragment\n    }\n    textLastUpdatedAt\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment WithVoteMultiDocument on MultiDocument {\n    ...MultiDocumentMinimumInfo\n  }\n"): Documents["\n  fragment WithVoteMultiDocument on MultiDocument {\n    ...MultiDocumentMinimumInfo\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment NarrationRecordingAlignmentFragment on NarrationRecordingAlignment {\n    _id\n    timingsUrl\n  }\n"): Documents["\n  fragment NarrationRecordingAlignmentFragment on NarrationRecordingAlignment {\n    _id\n    timingsUrl\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment NarrationRecordingFragment on NarrationRecording {\n    _id\n    audioUrl\n    durationMs\n  }\n"): Documents["\n  fragment NarrationRecordingFragment on NarrationRecording {\n    _id\n    audioUrl\n    durationMs\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment NarrationScriptFragment on NarrationScript {\n    _id\n    scriptUrl\n    segments {\n      _id\n      segmentIndex\n      startBlockIndex\n      endBlockIndex\n      characterCount\n    }\n  }\n"): Documents["\n  fragment NarrationScriptFragment on NarrationScript {\n    _id\n    scriptUrl\n    segments {\n      _id\n      segmentIndex\n      startBlockIndex\n      endBlockIndex\n      characterCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment NarrationSegmentAudioFragment on NarrationSegmentAudio {\n    _id\n    narrationSegmentId\n    audioUrl\n    timingsUrl\n    durationMs\n  }\n"): Documents["\n  fragment NarrationSegmentAudioFragment on NarrationSegmentAudio {\n    _id\n    narrationSegmentId\n    audioUrl\n    timingsUrl\n    durationMs\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment NotificationsList on Notification {\n    _id\n    documentId\n    documentType\n    deleted\n    userId\n    createdAt\n    link\n    message\n    type\n    viewed\n    extraData\n  }\n"): Documents["\n  fragment NotificationsList on Notification {\n    _id\n    documentId\n    documentType\n    deleted\n    userId\n    createdAt\n    link\n    message\n    type\n    viewed\n    extraData\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PetrovDayActionInfo on PetrovDayAction {\n    _id\n    createdAt\n    userId\n    actionType\n    data\n  }\n"): Documents["\n  fragment PetrovDayActionInfo on PetrovDayAction {\n    _id\n    createdAt\n    userId\n    actionType\n    data\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PodcastEpisodeCreateFragment on PodcastEpisode {\n    _id\n    schemaVersion\n    createdAt\n    legacyData\n    podcastId\n    title\n    episodeLink\n    externalEpisodeId\n  }\n"): Documents["\n  fragment PodcastEpisodeCreateFragment on PodcastEpisode {\n    _id\n    schemaVersion\n    createdAt\n    legacyData\n    podcastId\n    title\n    episodeLink\n    externalEpisodeId\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PodcastEpisodeFull on PodcastEpisode {\n    _id\n    podcastId\n    title\n    episodeLink\n    externalEpisodeId\n  }\n"): Documents["\n  fragment PodcastEpisodeFull on PodcastEpisode {\n    _id\n    podcastId\n    title\n    episodeLink\n    externalEpisodeId\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PodcastSelect on Podcast {\n    _id\n    title\n  }\n"): Documents["\n  fragment PodcastSelect on Podcast {\n    _id\n    title\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsMinimumInfo on Post {\n    _id\n    slug\n    title\n    draft\n    shortform\n    af\n    userId\n    coauthorUserIds\n    rejected\n    collabEditorDialogue\n  }\n"): Documents["\n  fragment PostsMinimumInfo on Post {\n    _id\n    slug\n    title\n    draft\n    shortform\n    af\n    userId\n    coauthorUserIds\n    rejected\n    collabEditorDialogue\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsTopItemInfo on Post {\n    ...PostsMinimumInfo\n    isRead\n    user {\n      _id\n      displayName\n    }\n    reviewWinner {\n      ...ReviewWinnerTopPostsPage\n    }\n  }\n"): Documents["\n  fragment PostsTopItemInfo on Post {\n    ...PostsMinimumInfo\n    isRead\n    user {\n      _id\n      displayName\n    }\n    reviewWinner {\n      ...ReviewWinnerTopPostsPage\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsBase on Post {\n    ...PostsMinimumInfo\n    \n    # Core fields\n    url\n    postedAt\n    sticky\n    metaSticky\n    stickyPriority\n    status\n    frontpageDate\n    meta\n    deletedDraft\n    postCategory\n    tagRelevance\n\n    shareWithUsers\n    sharingSettings\n    linkSharingKey\n\n    contents_latest\n    commentCount\n    voteCount\n    baseScore\n    unlisted\n    score\n    lastVisitedAt\n    isFuture\n    isRead\n    lastCommentedAt\n    lastCommentPromotedAt\n    canonicalCollectionSlug\n    curatedDate\n    commentsLocked\n    commentsLockedToAccountsCreatedAfter\n    debate\n\n    # questions\n    question\n    hiddenRelatedQuestion\n    originalPostRelationSourceId\n\n    userId\n    \n    # Local Event data\n    location\n    googleLocation\n    onlineEvent\n    globalEvent\n    startTime\n    endTime\n    localStartTime\n    localEndTime\n    eventRegistrationLink\n    joinEventLink\n    facebookLink\n    meetupLink\n    website\n    contactInfo\n    isEvent\n    eventImageId\n    eventType\n    types\n    groupId\n\n    # Review data \n    reviewedByUserId\n    suggestForCuratedUserIds\n    suggestForCuratedUsernames\n    reviewForCuratedUserId\n    authorIsUnreviewed\n\n    # Alignment Forum\n    afDate\n    suggestForAlignmentUserIds\n    reviewForAlignmentUserId\n    afBaseScore\n    afCommentCount\n    afLastCommentedAt\n    afSticky\n    \n    hideAuthor\n    moderationStyle\n    ignoreRateLimits\n\n    submitToFrontpage\n    shortform\n    onlyVisibleToLoggedIn\n    onlyVisibleToEstablishedAccounts\n\n    reviewCount\n    reviewVoteCount\n    positiveReviewVoteCount\n    manifoldReviewMarketId\n\n    annualReviewMarketProbability\n    annualReviewMarketIsResolved\n    annualReviewMarketYear\n    annualReviewMarketUrl\n\n    group {\n      _id\n      name\n      organizerIds\n    }\n    rsvpCounts\n\n    podcastEpisodeId\n    forceAllowType3Audio\n\n    # deprecated\n    nominationCount2019\n    reviewCount2019\n\n    votingSystem\n    \n    disableRecommendation\n  }\n"): Documents["\n  fragment PostsBase on Post {\n    ...PostsMinimumInfo\n    \n    # Core fields\n    url\n    postedAt\n    sticky\n    metaSticky\n    stickyPriority\n    status\n    frontpageDate\n    meta\n    deletedDraft\n    postCategory\n    tagRelevance\n\n    shareWithUsers\n    sharingSettings\n    linkSharingKey\n\n    contents_latest\n    commentCount\n    voteCount\n    baseScore\n    unlisted\n    score\n    lastVisitedAt\n    isFuture\n    isRead\n    lastCommentedAt\n    lastCommentPromotedAt\n    canonicalCollectionSlug\n    curatedDate\n    commentsLocked\n    commentsLockedToAccountsCreatedAfter\n    debate\n\n    # questions\n    question\n    hiddenRelatedQuestion\n    originalPostRelationSourceId\n\n    userId\n    \n    # Local Event data\n    location\n    googleLocation\n    onlineEvent\n    globalEvent\n    startTime\n    endTime\n    localStartTime\n    localEndTime\n    eventRegistrationLink\n    joinEventLink\n    facebookLink\n    meetupLink\n    website\n    contactInfo\n    isEvent\n    eventImageId\n    eventType\n    types\n    groupId\n\n    # Review data \n    reviewedByUserId\n    suggestForCuratedUserIds\n    suggestForCuratedUsernames\n    reviewForCuratedUserId\n    authorIsUnreviewed\n\n    # Alignment Forum\n    afDate\n    suggestForAlignmentUserIds\n    reviewForAlignmentUserId\n    afBaseScore\n    afCommentCount\n    afLastCommentedAt\n    afSticky\n    \n    hideAuthor\n    moderationStyle\n    ignoreRateLimits\n\n    submitToFrontpage\n    shortform\n    onlyVisibleToLoggedIn\n    onlyVisibleToEstablishedAccounts\n\n    reviewCount\n    reviewVoteCount\n    positiveReviewVoteCount\n    manifoldReviewMarketId\n\n    annualReviewMarketProbability\n    annualReviewMarketIsResolved\n    annualReviewMarketYear\n    annualReviewMarketUrl\n\n    group {\n      _id\n      name\n      organizerIds\n    }\n    rsvpCounts\n\n    podcastEpisodeId\n    forceAllowType3Audio\n\n    # deprecated\n    nominationCount2019\n    reviewCount2019\n\n    votingSystem\n    \n    disableRecommendation\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsWithVotes on Post {\n    ...PostsBase\n    currentUserVote\n    currentUserExtendedVote\n  }\n"): Documents["\n  fragment PostsWithVotes on Post {\n    ...PostsBase\n    currentUserVote\n    currentUserExtendedVote\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostWithReactions on Post {\n    ...PostsWithVotes\n    extendedScore\n    afExtendedScore\n  }\n"): Documents["\n  fragment PostWithReactions on Post {\n    ...PostsWithVotes\n    extendedScore\n    afExtendedScore\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostPodcastEpisode on Post {\n    podcastEpisode {\n      _id\n      title\n      podcast {\n        _id\n        title\n        applePodcastLink\n        spotifyPodcastLink\n      }\n      episodeLink\n      externalEpisodeId\n    }\n  }\n"): Documents["\n  fragment PostPodcastEpisode on Post {\n    podcastEpisode {\n      _id\n      title\n      podcast {\n        _id\n        title\n        applePodcastLink\n        spotifyPodcastLink\n      }\n      episodeLink\n      externalEpisodeId\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostNarrationRecording on Post {\n    narrationRecording {\n      ...NarrationRecordingFragment\n    }\n  }\n"): Documents["\n  fragment PostNarrationRecording on Post {\n    narrationRecording {\n      ...NarrationRecordingFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsListWithVotes on Post {\n    ...PostsList\n    currentUserVote\n    currentUserExtendedVote\n    \n    ...PostPodcastEpisode\n  }\n"): Documents["\n  fragment PostsListWithVotes on Post {\n    ...PostsList\n    currentUserVote\n    currentUserExtendedVote\n    \n    ...PostPodcastEpisode\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UltraFeedPost on Post {\n    ...PostsListWithVotes\n    ...PostWithReactions\n  }\n"): Documents["\n  fragment UltraFeedPost on Post {\n    ...PostsListWithVotes\n    ...PostWithReactions\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsListWithVotesAndSequence on Post {\n    ...PostsListWithVotes\n    canonicalSequence {\n      ...SequencesPageFragment\n    }\n  }\n"): Documents["\n  fragment PostsListWithVotesAndSequence on Post {\n    ...PostsListWithVotes\n    canonicalSequence {\n      ...SequencesPageFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsReviewVotingList on Post {\n    ...PostsListWithVotes\n    reviewVoteScoreAllKarma\n    reviewVotesAllKarma\n    reviewVoteScoreHighKarma\n    reviewVotesHighKarma\n    reviewVoteScoreAF\n    reviewVotesAF\n    currentUserReviewVote {\n      _id\n      qualitativeScore\n      quadraticScore\n    }\n  }\n"): Documents["\n  fragment PostsReviewVotingList on Post {\n    ...PostsListWithVotes\n    reviewVoteScoreAllKarma\n    reviewVotesAllKarma\n    reviewVoteScoreHighKarma\n    reviewVotesHighKarma\n    reviewVoteScoreAF\n    reviewVotesAF\n    currentUserReviewVote {\n      _id\n      qualitativeScore\n      quadraticScore\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsModerationGuidelines on Post {\n    ...PostsMinimumInfo\n    frontpageDate\n    user {\n      _id\n      displayName\n      moderationStyle\n    }\n    moderationStyle\n    moderationGuidelines {\n      _id\n      html\n      originalContents {\n        type\n        data\n      }\n    }\n  }\n"): Documents["\n  fragment PostsModerationGuidelines on Post {\n    ...PostsMinimumInfo\n    frontpageDate\n    user {\n      _id\n      displayName\n      moderationStyle\n    }\n    moderationStyle\n    moderationGuidelines {\n      _id\n      html\n      originalContents {\n        type\n        data\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsAuthors on Post {\n    user {\n      ...UsersMinimumInfo\n      profileImageId\n      \n      # Author moderation info\n      moderationStyle\n      bannedUserIds\n      bannedPersonalUserIds\n      moderatorAssistance\n      groups\n      banned\n      allCommentingDisabled\n    }\n    coauthors {\n      ...UsersMinimumInfo\n    }\n  }\n"): Documents["\n  fragment PostsAuthors on Post {\n    user {\n      ...UsersMinimumInfo\n      profileImageId\n      \n      # Author moderation info\n      moderationStyle\n      bannedUserIds\n      bannedPersonalUserIds\n      moderatorAssistance\n      groups\n      banned\n      allCommentingDisabled\n    }\n    coauthors {\n      ...UsersMinimumInfo\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsListBase on Post {\n    ...PostsBase\n    ...PostsAuthors\n    readTimeMinutes\n    rejectedReason\n    customHighlight {\n      _id\n      html\n      plaintextDescription\n    }\n    lastPromotedComment {\n      _id\n      user {\n        ...UsersMinimumInfo\n      }\n    }\n    bestAnswer {\n      ...CommentsList\n    }\n    tags {\n      ...TagBasicInfo\n    }\n    socialPreviewData {\n      _id\n      imageUrl\n    }\n\n    feedId\n    totalDialogueResponseCount\n    unreadDebateResponseCount\n    dialogTooltipPreview\n    disableSidenotes\n  }\n"): Documents["\n  fragment PostsListBase on Post {\n    ...PostsBase\n    ...PostsAuthors\n    readTimeMinutes\n    rejectedReason\n    customHighlight {\n      _id\n      html\n      plaintextDescription\n    }\n    lastPromotedComment {\n      _id\n      user {\n        ...UsersMinimumInfo\n      }\n    }\n    bestAnswer {\n      ...CommentsList\n    }\n    tags {\n      ...TagBasicInfo\n    }\n    socialPreviewData {\n      _id\n      imageUrl\n    }\n\n    feedId\n    totalDialogueResponseCount\n    unreadDebateResponseCount\n    dialogTooltipPreview\n    disableSidenotes\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsListWithoutExcerpt on Post {\n    ...PostsListBase\n    deletedDraft\n    isBookmarked\n    fmCrosspost {\n      isCrosspost\n      hostedHere\n      foreignPostId\n    }\n    bannedUserIds\n  }\n"): Documents["\n  fragment PostsListWithoutExcerpt on Post {\n    ...PostsListBase\n    deletedDraft\n    isBookmarked\n    fmCrosspost {\n      isCrosspost\n      hostedHere\n      foreignPostId\n    }\n    bannedUserIds\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsList on Post {\n    ...PostsListWithoutExcerpt\n    contentsExcerpt {\n      ...RevisionExcerptHighlight\n    }\n  }\n"): Documents["\n  fragment PostsList on Post {\n    ...PostsListWithoutExcerpt\n    contentsExcerpt {\n      ...RevisionExcerptHighlight\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsListForLinkPreview on Post {\n    ...PostsListWithoutExcerpt\n    contentsExcerpt {\n      _id\n      version\n      wordCount\n      htmlHighlight: htmlExcerpt(maxLength: 1200)\n    }\n  }\n"): Documents["\n  fragment PostsListForLinkPreview on Post {\n    ...PostsListWithoutExcerpt\n    contentsExcerpt {\n      _id\n      version\n      wordCount\n      htmlHighlight: htmlExcerpt(maxLength: 1200)\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment MarkdownPostsList on Post {\n    ...PostsListBase\n    contents {\n      _id\n      agentMarkdownExcerpt\n    }\n    isBookmarked\n    fmCrosspost {\n      isCrosspost\n      hostedHere\n      foreignPostId\n    }\n  }\n"): Documents["\n  fragment MarkdownPostsList on Post {\n    ...PostsListBase\n    contents {\n      _id\n      agentMarkdownExcerpt\n    }\n    isBookmarked\n    fmCrosspost {\n      isCrosspost\n      hostedHere\n      foreignPostId\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SunshineCurationPostsList on Post {\n    ...PostsList\n    curationNotices {\n      ...CurationNoticesFragment\n    }\n  }\n"): Documents["\n  fragment SunshineCurationPostsList on Post {\n    ...PostsList\n    curationNotices {\n      ...CurationNoticesFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SunshineCurationPostsListItem on Post {\n    _id\n    title\n    postedAt\n    baseScore\n    suggestForCuratedUsernames\n    user {\n      _id\n      displayName\n    }\n    curationNotices {\n      _id\n      user {\n        _id\n        displayName\n      }\n    }\n  }\n"): Documents["\n  fragment SunshineCurationPostsListItem on Post {\n    _id\n    title\n    postedAt\n    baseScore\n    suggestForCuratedUsernames\n    user {\n      _id\n      displayName\n    }\n    curationNotices {\n      _id\n      user {\n        _id\n        displayName\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsListTag on Post {\n    ...PostsList\n    tagRel(tagId: $tagId) {\n      ...WithVoteTagRel\n    }\n  }\n"): Documents["\n  fragment PostsListTag on Post {\n    ...PostsList\n    tagRel(tagId: $tagId) {\n      ...WithVoteTagRel\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsListTagWithVotes on Post {\n    ...PostsListWithVotes\n    tagRel(tagId: $tagId) {\n      ...WithVoteTagRel\n    }\n  }\n"): Documents["\n  fragment PostsListTagWithVotes on Post {\n    ...PostsListWithVotes\n    tagRel(tagId: $tagId) {\n      ...WithVoteTagRel\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsDetails on Post {\n    ...PostsListBase\n\n    canonicalSource\n    noIndex\n    viewCount\n    socialPreviewData {\n      _id\n      text\n      imageUrl\n    }\n    \n    # Tags\n    tagRelevance\n    \n    # Posts-page display options\n    commentSortOrder\n    sideCommentVisibility\n    \n    # Sequence navigation\n    collectionTitle\n    canonicalPrevPostSlug\n    canonicalNextPostSlug\n    canonicalSequenceId\n    canonicalBookId\n    canonicalSequence {\n      _id\n      title\n    }\n    canonicalBook {\n      _id\n      title\n    }\n    canonicalCollection {\n      _id\n      title\n    }\n\n    # Moderation stuff\n    bannedUserIds\n    moderationStyle\n    \n    # Voting\n    extendedScore\n    afExtendedScore\n    currentUserVote\n    currentUserExtendedVote\n    isBookmarked\n    \n    # RSS metadata\n    feedLink\n    feed {\n      ...RSSFeedMinimumInfo\n    }\n    \n    # Related Questions\n    sourcePostRelations {\n      _id\n      sourcePostId\n      sourcePost {\n        ...PostsListWithVotes\n      }\n      order\n    }\n    targetPostRelations {\n      _id\n      sourcePostId\n      targetPostId\n      targetPost {\n        ...PostsListWithVotes\n      }\n      order\n    }\n    \n    # Events\n    rsvps\n    activateRSVPs\n\n    # Crossposting\n    fmCrosspost {\n      isCrosspost\n      hostedHere\n      foreignPostId\n    }\n  }\n"): Documents["\n  fragment PostsDetails on Post {\n    ...PostsListBase\n\n    canonicalSource\n    noIndex\n    viewCount\n    socialPreviewData {\n      _id\n      text\n      imageUrl\n    }\n    \n    # Tags\n    tagRelevance\n    \n    # Posts-page display options\n    commentSortOrder\n    sideCommentVisibility\n    \n    # Sequence navigation\n    collectionTitle\n    canonicalPrevPostSlug\n    canonicalNextPostSlug\n    canonicalSequenceId\n    canonicalBookId\n    canonicalSequence {\n      _id\n      title\n    }\n    canonicalBook {\n      _id\n      title\n    }\n    canonicalCollection {\n      _id\n      title\n    }\n\n    # Moderation stuff\n    bannedUserIds\n    moderationStyle\n    \n    # Voting\n    extendedScore\n    afExtendedScore\n    currentUserVote\n    currentUserExtendedVote\n    isBookmarked\n    \n    # RSS metadata\n    feedLink\n    feed {\n      ...RSSFeedMinimumInfo\n    }\n    \n    # Related Questions\n    sourcePostRelations {\n      _id\n      sourcePostId\n      sourcePost {\n        ...PostsListWithVotes\n      }\n      order\n    }\n    targetPostRelations {\n      _id\n      sourcePostId\n      targetPostId\n      targetPost {\n        ...PostsListWithVotes\n      }\n      order\n    }\n    \n    # Events\n    rsvps\n    activateRSVPs\n\n    # Crossposting\n    fmCrosspost {\n      isCrosspost\n      hostedHere\n      foreignPostId\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsExpandedHighlight on Post {\n    _id\n    contents {\n      _id\n      html\n      wordCount\n    }\n  }\n"): Documents["\n  fragment PostsExpandedHighlight on Post {\n    _id\n    contents {\n      _id\n      html\n      wordCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsPlaintextDescription on Post {\n    _id\n    contentsExcerpt {\n      _id\n      plaintextDescription\n    }\n  }\n"): Documents["\n  fragment PostsPlaintextDescription on Post {\n    _id\n    contentsExcerpt {\n      _id\n      plaintextDescription\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsRevision on Post {\n    ...PostsDetails\n\n    # Content & Revisions\n    version\n    contents(version: $version) {\n      ...RevisionDisplay\n    }\n    revisions {\n      ...RevisionMetadata\n    }\n  }\n"): Documents["\n  fragment PostsRevision on Post {\n    ...PostsDetails\n\n    # Content & Revisions\n    version\n    contents(version: $version) {\n      ...RevisionDisplay\n    }\n    revisions {\n      ...RevisionMetadata\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsWithNavigationBase on Post {\n    ...PostsDetails\n    ...PostSequenceNavigation\n    version\n    reviewWinner {\n      ...ReviewWinnerAll\n    }\n    \n    ...PostPodcastEpisode\n    ...PostNarrationRecording\n\n    glossary {\n      ...JargonTermsPost\n    }\n  }\n"): Documents["\n  fragment PostsWithNavigationBase on Post {\n    ...PostsDetails\n    ...PostSequenceNavigation\n    version\n    reviewWinner {\n      ...ReviewWinnerAll\n    }\n    \n    ...PostPodcastEpisode\n    ...PostNarrationRecording\n\n    glossary {\n      ...JargonTermsPost\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsWithNavigationAndRevision on Post {\n    ...PostsWithNavigationBase\n    contentsExcerpt(version: $version) {\n      ...RevisionExcerptDisplay\n      editedAt\n    }\n    pageContent(version: $version) {\n      html\n      sections\n    }\n    revisions {\n      ...RevisionMetadata\n    }\n    customHighlight {\n      ...RevisionDisplay\n    }\n  }\n"): Documents["\n  fragment PostsWithNavigationAndRevision on Post {\n    ...PostsWithNavigationBase\n    contentsExcerpt(version: $version) {\n      ...RevisionExcerptDisplay\n      editedAt\n    }\n    pageContent(version: $version) {\n      html\n      sections\n    }\n    revisions {\n      ...RevisionMetadata\n    }\n    customHighlight {\n      ...RevisionDisplay\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsWithNavigation on Post {\n    ...PostsWithNavigationBase\n    myEditorAccess\n    contentsExcerpt {\n      ...RevisionExcerptDisplay\n    }\n    pageContent {\n      html\n      sections\n      commentsByBlock\n      highKarmaCommentsByBlock\n    }\n  }\n"): Documents["\n  fragment PostsWithNavigation on Post {\n    ...PostsWithNavigationBase\n    myEditorAccess\n    contentsExcerpt {\n      ...RevisionExcerptDisplay\n    }\n    pageContent {\n      html\n      sections\n      commentsByBlock\n      highKarmaCommentsByBlock\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostSequenceNavigation on Post {\n    # Prev/next sequence navigation\n    sequence(sequenceId: $sequenceId) {\n      ...SequencesPageFragment\n    }\n    prevPost(sequenceId: $sequenceId) {\n      ...PostsListWithVotes\n      sequence(sequenceId: $sequenceId, prevOrNext: \"prev\") {\n        _id\n      }\n    }\n    nextPost(sequenceId: $sequenceId) {\n      ...PostsListWithVotes\n      sequence(sequenceId: $sequenceId, prevOrNext: \"next\") {\n        _id\n      }\n    }\n  }\n"): Documents["\n  fragment PostSequenceNavigation on Post {\n    # Prev/next sequence navigation\n    sequence(sequenceId: $sequenceId) {\n      ...SequencesPageFragment\n    }\n    prevPost(sequenceId: $sequenceId) {\n      ...PostsListWithVotes\n      sequence(sequenceId: $sequenceId, prevOrNext: \"prev\") {\n        _id\n      }\n    }\n    nextPost(sequenceId: $sequenceId) {\n      ...PostsListWithVotes\n      sequence(sequenceId: $sequenceId, prevOrNext: \"next\") {\n        _id\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsPage on Post {\n    ...PostsDetails\n    version\n    contents {\n      ...RevisionDisplay\n    }\n    myEditorAccess\n  }\n"): Documents["\n  fragment PostsPage on Post {\n    ...PostsDetails\n    version\n    contents {\n      ...RevisionDisplay\n    }\n    myEditorAccess\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsEdit on Post {\n    ...PostsDetails\n    myEditorAccess\n    version\n    coauthorUserIds\n    readTimeMinutesOverride\n    fmCrosspost {\n      isCrosspost\n      hostedHere\n      foreignPostId\n    }\n    hideFromRecentDiscussions\n    hideFromPopularComments\n    moderationGuidelines {\n      ...RevisionEdit\n    }\n    customHighlight {\n      ...RevisionEdit\n    }\n    subforumTagId\n    socialPreviewImageId\n    socialPreview {\n      imageId\n      text\n    }\n    socialPreviewData {\n      _id\n      imageId\n      text\n    }\n    user {\n      ...UsersMinimumInfo\n      moderationStyle\n      bannedUserIds\n      moderatorAssistance\n    }\n    usersSharedWith {\n      ...UsersMinimumInfo\n    }\n    coauthors {\n      ...UsersMinimumInfo\n    }\n    generateDraftJargon\n  }\n"): Documents["\n  fragment PostsEdit on Post {\n    ...PostsDetails\n    myEditorAccess\n    version\n    coauthorUserIds\n    readTimeMinutesOverride\n    fmCrosspost {\n      isCrosspost\n      hostedHere\n      foreignPostId\n    }\n    hideFromRecentDiscussions\n    hideFromPopularComments\n    moderationGuidelines {\n      ...RevisionEdit\n    }\n    customHighlight {\n      ...RevisionEdit\n    }\n    subforumTagId\n    socialPreviewImageId\n    socialPreview {\n      imageId\n      text\n    }\n    socialPreviewData {\n      _id\n      imageId\n      text\n    }\n    user {\n      ...UsersMinimumInfo\n      moderationStyle\n      bannedUserIds\n      moderatorAssistance\n    }\n    usersSharedWith {\n      ...UsersMinimumInfo\n    }\n    coauthors {\n      ...UsersMinimumInfo\n    }\n    generateDraftJargon\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsEditQueryFragment on Post {\n    ...PostsEdit\n    contents(version: $version) {\n      ...RevisionEdit\n    }\n  }\n"): Documents["\n  fragment PostsEditQueryFragment on Post {\n    ...PostsEdit\n    contents(version: $version) {\n      ...RevisionEdit\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsEditMutationFragment on Post {\n    ...PostsEdit\n    contents {\n      ...RevisionEdit\n    }\n    contentsExcerpt {\n      ...RevisionExcerptDisplay\n    }\n  }\n"): Documents["\n  fragment PostsEditMutationFragment on Post {\n    ...PostsEdit\n    contents {\n      ...RevisionEdit\n    }\n    contentsExcerpt {\n      ...RevisionExcerptDisplay\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsRevisionsList on Post {\n    _id\n    revisions {\n      ...RevisionMetadata\n    }\n  }\n"): Documents["\n  fragment PostsRevisionsList on Post {\n    _id\n    revisions {\n      ...RevisionMetadata\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsRecentDiscussion on Post {\n    ...PostsListWithVotes\n    recentComments(commentsLimit: $commentsLimit, maxAgeHours: $maxAgeHours, af: $af) {\n      ...CommentsList\n    }\n  }\n"): Documents["\n  fragment PostsRecentDiscussion on Post {\n    ...PostsListWithVotes\n    recentComments(commentsLimit: $commentsLimit, maxAgeHours: $maxAgeHours, af: $af) {\n      ...CommentsList\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment ShortformRecentDiscussion on Post {\n    ...PostsListWithVotes\n    recentComments(commentsLimit: $commentsLimit, maxAgeHours: $maxAgeHours, af: $af) {\n      ...CommentsListWithTopLevelComment\n    }\n  }\n"): Documents["\n  fragment ShortformRecentDiscussion on Post {\n    ...PostsListWithVotes\n    recentComments(commentsLimit: $commentsLimit, maxAgeHours: $maxAgeHours, af: $af) {\n      ...CommentsListWithTopLevelComment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UsersBannedFromPostsModerationLog on Post {\n    user {\n      ...UsersMinimumInfo\n    }\n    title\n    slug\n    _id\n    bannedUserIds\n  }\n"): Documents["\n  fragment UsersBannedFromPostsModerationLog on Post {\n    user {\n      ...UsersMinimumInfo\n    }\n    title\n    slug\n    _id\n    bannedUserIds\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SunshinePostsList on Post {\n    ...PostsListBase\n    ...PostWithReactions\n\n    isBookmarked\n    fmCrosspost {\n      isCrosspost\n      hostedHere\n      foreignPostId\n    }\n    rejectedReason\n    autoFrontpage\n\n    contents {\n      _id\n      html\n    }\n    contentsExcerpt {\n      ...RevisionExcerptDisplay\n    }\n\n    automatedContentEvaluations {\n      ...AutomatedContentEvaluationsFragment\n    }\n\n    moderationGuidelines {\n      _id\n      html\n    }\n\n    user {\n      ...UsersMinimumInfo\n      biography {\n        ...RevisionDisplay\n      }\n      profileImageId\n\n      # Author moderation info\n      moderationStyle\n      bannedUserIds\n      moderatorAssistance\n\n      moderationGuidelines {\n        _id\n        html\n      }\n\n      needsReview\n      moderatorActions {\n        ...ModeratorActionDisplay\n      }\n    }\n\n    frontpageClassification {\n      isFrontpage\n      probability\n    }\n    \n    tagRels {\n      ...TagRelMinimumFragment\n    }\n  }\n"): Documents["\n  fragment SunshinePostsList on Post {\n    ...PostsListBase\n    ...PostWithReactions\n\n    isBookmarked\n    fmCrosspost {\n      isCrosspost\n      hostedHere\n      foreignPostId\n    }\n    rejectedReason\n    autoFrontpage\n\n    contents {\n      _id\n      html\n    }\n    contentsExcerpt {\n      ...RevisionExcerptDisplay\n    }\n\n    automatedContentEvaluations {\n      ...AutomatedContentEvaluationsFragment\n    }\n\n    moderationGuidelines {\n      _id\n      html\n    }\n\n    user {\n      ...UsersMinimumInfo\n      biography {\n        ...RevisionDisplay\n      }\n      profileImageId\n\n      # Author moderation info\n      moderationStyle\n      bannedUserIds\n      moderatorAssistance\n\n      moderationGuidelines {\n        _id\n        html\n      }\n\n      needsReview\n      moderatorActions {\n        ...ModeratorActionDisplay\n      }\n    }\n\n    frontpageClassification {\n      isFrontpage\n      probability\n    }\n    \n    tagRels {\n      ...TagRelMinimumFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment WithVotePost on Post {\n    __typename\n    _id\n    currentUserVote\n    currentUserExtendedVote\n    baseScore\n    extendedScore\n    score\n    afBaseScore\n    afExtendedScore\n    voteCount\n  }\n"): Documents["\n  fragment WithVotePost on Post {\n    __typename\n    _id\n    currentUserVote\n    currentUserExtendedVote\n    baseScore\n    extendedScore\n    score\n    afBaseScore\n    afExtendedScore\n    voteCount\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment HighlightWithHash on Post {\n    _id\n    contents {\n      _id\n      htmlHighlightStartingAtHash(hash: $hash)\n    }\n  }\n"): Documents["\n  fragment HighlightWithHash on Post {\n    _id\n    contents {\n      _id\n      htmlHighlightStartingAtHash(hash: $hash)\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostWithDialogueMessage on Post {\n    _id\n    dialogueMessageContents(dialogueMessageId: $dialogueMessageId)\n  }\n"): Documents["\n  fragment PostWithDialogueMessage on Post {\n    _id\n    dialogueMessageContents(dialogueMessageId: $dialogueMessageId)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsBestOfList on Post {\n    ...PostsListWithVotes\n    podcastEpisode {\n      _id\n      title\n      podcast {\n        _id\n        title\n        applePodcastLink\n        spotifyPodcastLink\n      }\n      episodeLink\n      externalEpisodeId\n    }\n    socialPreviewData {\n      _id\n      text\n      imageUrl\n    }\n    firstVideoAttribsForPreview\n  }\n"): Documents["\n  fragment PostsBestOfList on Post {\n    ...PostsListWithVotes\n    podcastEpisode {\n      _id\n      title\n      podcast {\n        _id\n        title\n        applePodcastLink\n        spotifyPodcastLink\n      }\n      episodeLink\n      externalEpisodeId\n    }\n    socialPreviewData {\n      _id\n      text\n      imageUrl\n    }\n    firstVideoAttribsForPreview\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SmallPostLink on Post {\n    _id\n    slug\n    title\n    isEvent\n    groupId\n    af\n    baseScore\n    afBaseScore\n    voteCount\n  }\n"): Documents["\n  fragment SmallPostLink on Post {\n    _id\n    slug\n    title\n    isEvent\n    groupId\n    af\n    baseScore\n    afBaseScore\n    voteCount\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SidebarEvent on Post {\n    _id\n    slug\n    title\n    isEvent\n    groupId\n    startTime\n    endTime\n    onlineEvent\n    location\n    cityName\n    group {\n      _id\n      name\n    }\n    contentsExcerpt {\n      _id\n      htmlExcerpt(maxLength: 450)\n    }\n  }\n"): Documents["\n  fragment SidebarEvent on Post {\n    _id\n    slug\n    title\n    isEvent\n    groupId\n    startTime\n    endTime\n    onlineEvent\n    location\n    cityName\n    group {\n      _id\n      name\n    }\n    contentsExcerpt {\n      _id\n      htmlExcerpt(maxLength: 450)\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsRSSFeed on Post {\n    ...PostsDetails\n    contents {\n      ...RevisionDisplay\n    }\n    scoreExceeded2Date\n    scoreExceeded30Date\n    scoreExceeded45Date\n    scoreExceeded75Date\n    scoreExceeded125Date\n    scoreExceeded200Date\n    metaDate\n  }\n"): Documents["\n  fragment PostsRSSFeed on Post {\n    ...PostsDetails\n    contents {\n      ...RevisionDisplay\n    }\n    scoreExceeded2Date\n    scoreExceeded30Date\n    scoreExceeded45Date\n    scoreExceeded75Date\n    scoreExceeded125Date\n    scoreExceeded200Date\n    metaDate\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsHTML on Post {\n    _id\n    contents {\n      ...RevisionHTML\n    }\n  }\n"): Documents["\n  fragment PostsHTML on Post {\n    _id\n    contents {\n      ...RevisionHTML\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment PostsForAutocomplete on Post {\n    _id\n    title\n    userId\n    baseScore\n    extendedScore\n    user {\n      ...UsersMinimumInfo\n    }\n    contents {\n      markdown\n    }\n  }\n"): Documents["\n  fragment PostsForAutocomplete on Post {\n    _id\n    title\n    userId\n    baseScore\n    extendedScore\n    user {\n      ...UsersMinimumInfo\n    }\n    contents {\n      markdown\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SuggestAlignmentPost on Post {\n    ...PostsList\n    suggestForAlignmentUsers {\n      _id\n      displayName\n    }\n  }\n"): Documents["\n  fragment SuggestAlignmentPost on Post {\n    ...PostsList\n    suggestForAlignmentUsers {\n      _id\n      displayName\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment ChapterPostSlim on Post {\n    _id\n    title\n    slug\n    isRead\n  }\n"): Documents["\n  fragment ChapterPostSlim on Post {\n    _id\n    title\n    slug\n    isRead\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\nfragment AiDigestEmailPost on Post {\n  _id\n  slug\n  title\n  postedAt\n  user {\n    _id\n    displayName\n  }\n  coauthors {\n    _id\n    displayName\n  }\n  socialPreviewData {\n    imageUrl\n  }\n  contentsExcerpt {\n    _id\n    plaintextDescription\n    wordCount\n  }\n}\n"): Documents["\nfragment AiDigestEmailPost on Post {\n  _id\n  slug\n  title\n  postedAt\n  user {\n    _id\n    displayName\n  }\n  coauthors {\n    _id\n    displayName\n  }\n  socialPreviewData {\n    imageUrl\n  }\n  contentsExcerpt {\n    _id\n    plaintextDescription\n    wordCount\n  }\n}\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment RejectionAppealsUserInfo on RejectionAppeal {\n    _id\n    createdAt\n    postId\n    commentId\n    conversationId\n    status\n  }\n"): Documents["\n  fragment RejectionAppealsUserInfo on RejectionAppeal {\n    _id\n    createdAt\n    postId\n    commentId\n    conversationId\n    status\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment RejectionAppealsModerationInfo on RejectionAppeal {\n    ...RejectionAppealsUserInfo\n    explanation\n    reasonIds\n    post {\n      ...SunshinePostsList\n    }\n    comment {\n      ...SunshineCommentsList\n    }\n    conversation {\n      ...TeamInboxConversation\n    }\n  }\n"): Documents["\n  fragment RejectionAppealsModerationInfo on RejectionAppeal {\n    ...RejectionAppealsUserInfo\n    explanation\n    reasonIds\n    post {\n      ...SunshinePostsList\n    }\n    comment {\n      ...SunshineCommentsList\n    }\n    conversation {\n      ...TeamInboxConversation\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UnclaimedReportsList on Report {\n    _id\n    userId\n    user {\n      ...UsersMinimumInfo\n    }\n    commentId\n    comment {\n      ...CommentsList\n      post {\n        ...PostsMinimumInfo\n      }\n      tag {\n        ...TagBasicInfo\n      }\n    }\n    postId\n    post {\n      ...PostsList\n    }\n    reportedUser {\n      ...SunshineUsersList\n    }\n    closedAt\n    createdAt\n    claimedUserId\n    claimedUser {\n      _id\n      displayName\n      username\n      slug\n    }\n    link\n    description\n    reportedAsSpam\n    markedAsSpam\n  }\n"): Documents["\n  fragment UnclaimedReportsList on Report {\n    _id\n    userId\n    user {\n      ...UsersMinimumInfo\n    }\n    commentId\n    comment {\n      ...CommentsList\n      post {\n        ...PostsMinimumInfo\n      }\n      tag {\n        ...TagBasicInfo\n      }\n    }\n    postId\n    post {\n      ...PostsList\n    }\n    reportedUser {\n      ...SunshineUsersList\n    }\n    closedAt\n    createdAt\n    claimedUserId\n    claimedUser {\n      _id\n      displayName\n      username\n      slug\n    }\n    link\n    description\n    reportedAsSpam\n    markedAsSpam\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment reviewVoteFragment on ReviewVote {\n    _id\n    createdAt\n    userId\n    postId\n    qualitativeScore\n    quadraticScore\n    comment\n    year\n    dummy\n    reactions\n  }\n"): Documents["\n  fragment reviewVoteFragment on ReviewVote {\n    _id\n    createdAt\n    userId\n    postId\n    qualitativeScore\n    quadraticScore\n    comment\n    year\n    dummy\n    reactions\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment reviewAdminDashboard on ReviewVote {\n    _id\n    createdAt\n    userId\n    user {\n      _id\n      displayName\n      karma\n    }\n  }\n"): Documents["\n  fragment reviewAdminDashboard on ReviewVote {\n    _id\n    createdAt\n    userId\n    user {\n      _id\n      displayName\n      karma\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment ReviewWinnerArtImages on ReviewWinnerArt {\n    _id\n    createdAt\n    postId\n    splashArtImagePrompt\n    splashArtImageUrl\n    midjourneyJobId\n    midjourneyImageIndex\n    upscaledImageUrl\n    activeSplashArtCoordinates {\n      ...SplashArtCoordinatesEdit\n    }\n  }\n"): Documents["\n  fragment ReviewWinnerArtImages on ReviewWinnerArt {\n    _id\n    createdAt\n    postId\n    splashArtImagePrompt\n    splashArtImageUrl\n    midjourneyJobId\n    midjourneyImageIndex\n    upscaledImageUrl\n    activeSplashArtCoordinates {\n      ...SplashArtCoordinatesEdit\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment ReviewWinnerAll on ReviewWinner {\n    _id\n    category\n    curatedOrder\n    postId\n    reviewYear\n    reviewRanking\n    reviewWinnerArt {\n      ...ReviewWinnerArtImages\n    }\n    competitorCount\n  }\n"): Documents["\n  fragment ReviewWinnerAll on ReviewWinner {\n    _id\n    category\n    curatedOrder\n    postId\n    reviewYear\n    reviewRanking\n    reviewWinnerArt {\n      ...ReviewWinnerArtImages\n    }\n    competitorCount\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment ReviewWinnerTopPostsPage on ReviewWinner {\n    _id\n    category\n    curatedOrder\n    reviewYear\n    reviewRanking\n    reviewWinnerArt {\n      splashArtImageUrl\n      activeSplashArtCoordinates {\n        ...SplashArtCoordinatesEdit\n      }\n    }\n  }\n"): Documents["\n  fragment ReviewWinnerTopPostsPage on ReviewWinner {\n    _id\n    category\n    curatedOrder\n    reviewYear\n    reviewRanking\n    reviewWinnerArt {\n      splashArtImageUrl\n      activeSplashArtCoordinates {\n        ...SplashArtCoordinatesEdit\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment ReviewWinnerAnnouncement on ReviewWinner {\n    _id\n    category\n    curatedOrder\n    reviewYear\n    reviewRanking\n    competitorCount\n    postId\n    post {\n      _id\n      title\n      slug\n    }\n  }\n"): Documents["\n  fragment ReviewWinnerAnnouncement on ReviewWinner {\n    _id\n    category\n    curatedOrder\n    reviewYear\n    reviewRanking\n    competitorCount\n    postId\n    post {\n      _id\n      title\n      slug\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment RevisionExcerptHighlight on RevisionExcerpt {\n    _id\n    version\n    wordCount\n    htmlHighlight\n  }\n"): Documents["\n  fragment RevisionExcerptHighlight on RevisionExcerpt {\n    _id\n    version\n    wordCount\n    htmlHighlight\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment RevisionExcerptDisplay on RevisionExcerpt {\n    ...RevisionExcerptHighlight\n    plaintextDescription\n  }\n"): Documents["\n  fragment RevisionExcerptDisplay on RevisionExcerpt {\n    ...RevisionExcerptHighlight\n    plaintextDescription\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment RevisionDisplay on Revision {\n    _id\n    version\n    html\n    wordCount\n    htmlHighlight\n    plaintextDescription\n  }\n"): Documents["\n  fragment RevisionDisplay on Revision {\n    _id\n    version\n    html\n    wordCount\n    htmlHighlight\n    plaintextDescription\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment RevisionHTML on Revision {\n    _id\n    html\n  }\n"): Documents["\n  fragment RevisionHTML on Revision {\n    _id\n    html\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment RevisionEdit on Revision {\n    ...RevisionDisplay\n    updateType\n    editedAt\n    userId\n    commitMessage\n    originalContents {\n      type\n      data\n    }\n    markdown\n    ckEditorMarkup\n  }\n"): Documents["\n  fragment RevisionEdit on Revision {\n    ...RevisionDisplay\n    updateType\n    editedAt\n    userId\n    commitMessage\n    originalContents {\n      type\n      data\n    }\n    markdown\n    ckEditorMarkup\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment RevisionMetadata on Revision {\n    _id\n    version\n    editedAt\n    commitMessage\n    userId\n    \n    score\n    baseScore\n    extendedScore\n    voteCount\n    currentUserVote\n    currentUserExtendedVote\n  }\n"): Documents["\n  fragment RevisionMetadata on Revision {\n    _id\n    version\n    editedAt\n    commitMessage\n    userId\n    \n    score\n    baseScore\n    extendedScore\n    voteCount\n    currentUserVote\n    currentUserExtendedVote\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment RevisionMetadataWithChangeMetrics on Revision {\n    ...RevisionMetadata\n    changeMetrics\n    user {\n      ...UsersMinimumInfo\n    }\n  }\n"): Documents["\n  fragment RevisionMetadataWithChangeMetrics on Revision {\n    ...RevisionMetadata\n    changeMetrics\n    user {\n      ...UsersMinimumInfo\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment RevisionHistoryEntry on Revision {\n    ...RevisionMetadata\n    documentId\n    collectionName\n    changeMetrics\n    legacyData\n    skipAttributions\n    user {\n      ...UsersMinimumInfo\n    }\n  }\n"): Documents["\n  fragment RevisionHistoryEntry on Revision {\n    ...RevisionMetadata\n    documentId\n    collectionName\n    changeMetrics\n    legacyData\n    skipAttributions\n    user {\n      ...UsersMinimumInfo\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment RevisionHistorySummaryEdit on Revision {\n    ...RevisionHistoryEntry\n    summary {\n      ...MultiDocumentMinimumInfo\n      parentTag {\n        _id\n        name\n      }\n      parentLens {\n        _id\n        title\n        tabTitle\n        tabSubtitle\n      }\n    }\n  }\n"): Documents["\n  fragment RevisionHistorySummaryEdit on Revision {\n    ...RevisionHistoryEntry\n    summary {\n      ...MultiDocumentMinimumInfo\n      parentTag {\n        _id\n        name\n      }\n      parentLens {\n        _id\n        title\n        tabTitle\n        tabSubtitle\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment RevisionTagFragment on Revision {\n    ...RevisionHistoryEntry\n    tag {\n      ...TagHistoryFragment\n    }\n    lens {\n      ...MultiDocumentParentDocument\n    }\n  }\n"): Documents["\n  fragment RevisionTagFragment on Revision {\n    ...RevisionHistoryEntry\n    tag {\n      ...TagHistoryFragment\n    }\n    lens {\n      ...MultiDocumentParentDocument\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment RecentDiscussionRevisionTagFragment on Revision {\n    ...RevisionHistoryEntry\n    tag {\n      ...TagRecentDiscussion\n    }\n  }\n"): Documents["\n  fragment RecentDiscussionRevisionTagFragment on Revision {\n    ...RevisionHistoryEntry\n    tag {\n      ...TagRecentDiscussion\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment WithVoteRevision on Revision {\n    __typename\n    _id\n    currentUserVote\n    currentUserExtendedVote\n    baseScore\n    extendedScore\n    score\n    voteCount\n  }\n"): Documents["\n  fragment WithVoteRevision on Revision {\n    __typename\n    _id\n    currentUserVote\n    currentUserExtendedVote\n    baseScore\n    extendedScore\n    score\n    voteCount\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment RSSFeedMinimumInfo on RSSFeed {\n    _id\n    userId\n    user {\n      ...UsersMinimumInfo\n    }\n    createdAt\n    ownedByUser\n    displayFullContent\n    nickname\n    url\n    importAsDraft\n  }\n"): Documents["\n  fragment RSSFeedMinimumInfo on RSSFeed {\n    _id\n    userId\n    user {\n      ...UsersMinimumInfo\n    }\n    createdAt\n    ownedByUser\n    displayFullContent\n    nickname\n    url\n    importAsDraft\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment newRSSFeedFragment on RSSFeed {\n    _id\n    userId\n    createdAt\n    ownedByUser\n    displayFullContent\n    nickname\n    url\n    status\n    importAsDraft\n  }\n"): Documents["\n  fragment newRSSFeedFragment on RSSFeed {\n    _id\n    userId\n    createdAt\n    ownedByUser\n    displayFullContent\n    nickname\n    url\n    status\n    importAsDraft\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SequencesPageTitleFragment on Sequence {\n    _id\n    title\n    canonicalCollectionSlug\n    canonicalCollection {\n      _id\n      title\n    }\n  }\n"): Documents["\n  fragment SequencesPageTitleFragment on Sequence {\n    _id\n    title\n    canonicalCollectionSlug\n    canonicalCollection {\n      _id\n      title\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SequencesPageFragment on Sequence {\n    ...SequencesPageTitleFragment\n    createdAt\n    userId\n    user {\n      ...UsersMinimumInfo\n    }\n    contents {\n      ...RevisionDisplay\n    }\n    gridImageId\n    bannerImageId\n    canonicalCollectionSlug\n    draft\n    isDeleted\n    hidden\n    hideFromAuthorPage\n    noindex\n    curatedOrder\n    userProfileOrder\n    af\n    postsCount\n    readPostsCount\n  }\n"): Documents["\n  fragment SequencesPageFragment on Sequence {\n    ...SequencesPageTitleFragment\n    createdAt\n    userId\n    user {\n      ...UsersMinimumInfo\n    }\n    contents {\n      ...RevisionDisplay\n    }\n    gridImageId\n    bannerImageId\n    canonicalCollectionSlug\n    draft\n    isDeleted\n    hidden\n    hideFromAuthorPage\n    noindex\n    curatedOrder\n    userProfileOrder\n    af\n    postsCount\n    readPostsCount\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SequenceContinueReadingFragment on Sequence {\n    _id\n    title\n    gridImageId\n    canonicalCollectionSlug\n  }\n"): Documents["\n  fragment SequenceContinueReadingFragment on Sequence {\n    _id\n    title\n    gridImageId\n    canonicalCollectionSlug\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SequencesPageWithChaptersFragment on Sequence {\n    ...SequencesPageFragment\n    chapters {\n      ...SlimChapter\n    }\n  }\n"): Documents["\n  fragment SequencesPageWithChaptersFragment on Sequence {\n    ...SequencesPageFragment\n    chapters {\n      ...SlimChapter\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SequencesEdit on Sequence {\n    ...SequencesPageFragment\n    contents { \n      ...RevisionEdit\n    }\n  }\n"): Documents["\n  fragment SequencesEdit on Sequence {\n    ...SequencesPageFragment\n    contents { \n      ...RevisionEdit\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SplashArtCoordinates on SplashArtCoordinate {\n    _id\n    reviewWinnerArtId\n    leftXPct\n    leftYPct\n    leftHeightPct\n    leftWidthPct\n    leftFlipped\n    middleXPct\n    middleYPct\n    middleHeightPct\n    middleWidthPct\n    middleFlipped\n    rightXPct\n    rightYPct\n    rightHeightPct\n    rightWidthPct\n    rightFlipped\n  }\n"): Documents["\n  fragment SplashArtCoordinates on SplashArtCoordinate {\n    _id\n    reviewWinnerArtId\n    leftXPct\n    leftYPct\n    leftHeightPct\n    leftWidthPct\n    leftFlipped\n    middleXPct\n    middleYPct\n    middleHeightPct\n    middleWidthPct\n    middleFlipped\n    rightXPct\n    rightYPct\n    rightHeightPct\n    rightWidthPct\n    rightFlipped\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SplashArtCoordinatesEdit on SplashArtCoordinate {\n    ...SplashArtCoordinates\n    createdAt\n  }\n"): Documents["\n  fragment SplashArtCoordinatesEdit on SplashArtCoordinate {\n    ...SplashArtCoordinates\n    createdAt\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SpotlightMinimumInfo on Spotlight {\n    _id\n    documentId\n    documentType\n    spotlightImageId\n    spotlightDarkImageId\n    spotlightSplashImageUrl\n    draft\n    deletedDraft\n    position\n    lastPromotedAt\n    customTitle\n    customSubtitle\n    subtitleUrl\n    headerTitle\n    headerTitleLeftColor\n    headerTitleRightColor\n    duration\n    showAuthor\n    imageFade\n    imageFadeColor\n  }\n"): Documents["\n  fragment SpotlightMinimumInfo on Spotlight {\n    _id\n    documentId\n    documentType\n    spotlightImageId\n    spotlightDarkImageId\n    spotlightSplashImageUrl\n    draft\n    deletedDraft\n    position\n    lastPromotedAt\n    customTitle\n    customSubtitle\n    subtitleUrl\n    headerTitle\n    headerTitleLeftColor\n    headerTitleRightColor\n    duration\n    showAuthor\n    imageFade\n    imageFadeColor\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SpotlightHeaderEventSubtitle on Spotlight {\n    ...SpotlightMinimumInfo\n    post {\n      _id\n      slug\n    }\n    sequence {\n      _id\n    }\n    tag {\n      _id\n      slug\n    }\n  }\n"): Documents["\n  fragment SpotlightHeaderEventSubtitle on Spotlight {\n    ...SpotlightMinimumInfo\n    post {\n      _id\n      slug\n    }\n    sequence {\n      _id\n    }\n    tag {\n      _id\n      slug\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SpotlightDisplay on Spotlight {\n    ...SpotlightMinimumInfo\n    post {\n      _id\n      slug\n      title\n\n      user {\n        ...UsersMinimumInfo\n      }\n      reviews {\n        _id\n      }\n    }\n    sequence {\n      _id\n      title\n      user {\n        ...UsersMinimumInfo\n      }\n    }\n    tag {\n      _id\n      name\n      slug\n      user {\n        ...UsersMinimumInfo\n      }\n    }\n    description {\n      html\n    }\n  }\n"): Documents["\n  fragment SpotlightDisplay on Spotlight {\n    ...SpotlightMinimumInfo\n    post {\n      _id\n      slug\n      title\n\n      user {\n        ...UsersMinimumInfo\n      }\n      reviews {\n        _id\n      }\n    }\n    sequence {\n      _id\n      title\n      user {\n        ...UsersMinimumInfo\n      }\n    }\n    tag {\n      _id\n      name\n      slug\n      user {\n        ...UsersMinimumInfo\n      }\n    }\n    description {\n      html\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SpotlightEditQueryFragment on Spotlight {\n    ...SpotlightMinimumInfo\n    description {\n      ...RevisionEdit\n    }\n  }\n"): Documents["\n  fragment SpotlightEditQueryFragment on Spotlight {\n    ...SpotlightMinimumInfo\n    description {\n      ...RevisionEdit\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SubscriptionState on Subscription {\n    _id\n    userId\n    createdAt\n    state\n    documentId\n    collectionName\n    deleted\n    type\n  }\n"): Documents["\n  fragment SubscriptionState on Subscription {\n    _id\n    userId\n    createdAt\n    state\n    documentId\n    collectionName\n    deleted\n    type\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment MembersOfGroupFragment on Subscription {\n    user {\n      ...UsersMinimumInfo\n    }\n  }\n"): Documents["\n  fragment MembersOfGroupFragment on Subscription {\n    user {\n      ...UsersMinimumInfo\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagFlagFragment on TagFlag {\n    _id\n    createdAt\n    name\n    slug\n    order\n    deleted\n    contents { \n      html\n      htmlHighlight\n      plaintextDescription\n    }\n  }\n"): Documents["\n  fragment TagFlagFragment on TagFlag {\n    _id\n    createdAt\n    name\n    slug\n    order\n    deleted\n    contents { \n      html\n      htmlHighlight\n      plaintextDescription\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagFlagEditFragment on TagFlag {\n    ...TagFlagFragment\n    contents {\n      ...RevisionEdit\n    }\n  }\n"): Documents["\n  fragment TagFlagEditFragment on TagFlag {\n    ...TagFlagFragment\n    contents {\n      ...RevisionEdit\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagRelBasicInfo on TagRel {\n    _id\n    score\n    baseScore\n    extendedScore\n    afBaseScore\n    voteCount\n    tagId\n    postId\n    autoApplied\n  }\n"): Documents["\n  fragment TagRelBasicInfo on TagRel {\n    _id\n    score\n    baseScore\n    extendedScore\n    afBaseScore\n    voteCount\n    tagId\n    postId\n    autoApplied\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagRelFragment on TagRel {\n    ...TagRelBasicInfo\n    tag {\n      ...TagPreviewFragment\n    }\n    post {\n      ...PostsList\n    }\n    currentUserVote\n    currentUserExtendedVote\n    currentUserCanVote\n  }\n"): Documents["\n  fragment TagRelFragment on TagRel {\n    ...TagRelBasicInfo\n    tag {\n      ...TagPreviewFragment\n    }\n    post {\n      ...PostsList\n    }\n    currentUserVote\n    currentUserExtendedVote\n    currentUserCanVote\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagRelHistoryFragment on TagRel {\n    ...TagRelBasicInfo\n    createdAt\n    user {\n      ...UsersMinimumInfo\n    }\n    post {\n      ...PostsList\n    }\n  }\n"): Documents["\n  fragment TagRelHistoryFragment on TagRel {\n    ...TagRelBasicInfo\n    createdAt\n    user {\n      ...UsersMinimumInfo\n    }\n    post {\n      ...PostsList\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagRelCreationFragment on TagRel {\n    ...TagRelBasicInfo\n    tag {\n      ...TagPreviewFragment\n    }\n    post {\n      ...PostsList\n      tagRelevance\n      tagRel(tagId: $tagId) {\n        ...WithVoteTagRel\n      }\n    }\n    currentUserVote\n    currentUserExtendedVote\n  }\n"): Documents["\n  fragment TagRelCreationFragment on TagRel {\n    ...TagRelBasicInfo\n    tag {\n      ...TagPreviewFragment\n    }\n    post {\n      ...PostsList\n      tagRelevance\n      tagRel(tagId: $tagId) {\n        ...WithVoteTagRel\n      }\n    }\n    currentUserVote\n    currentUserExtendedVote\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagRelMinimumFragment on TagRel {\n    ...TagRelBasicInfo\n    tag {\n      ...TagPreviewFragment\n    }\n    currentUserVote\n    currentUserExtendedVote\n    currentUserCanVote\n  }\n"): Documents["\n  fragment TagRelMinimumFragment on TagRel {\n    ...TagRelBasicInfo\n    tag {\n      ...TagPreviewFragment\n    }\n    currentUserVote\n    currentUserExtendedVote\n    currentUserCanVote\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment WithVoteTagRel on TagRel {\n    __typename\n    _id\n    score\n    baseScore\n    extendedScore\n    afBaseScore\n    voteCount\n    currentUserVote\n    currentUserExtendedVote\n  }\n"): Documents["\n  fragment WithVoteTagRel on TagRel {\n    __typename\n    _id\n    score\n    baseScore\n    extendedScore\n    afBaseScore\n    voteCount\n    currentUserVote\n    currentUserExtendedVote\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagBasicInfo on Tag {\n    _id\n    userId\n    name\n    shortName\n    slug\n    core\n    postCount\n    adminOnly\n    canEditUserIds\n    suggestedAsFilter\n    needsReview\n    descriptionTruncationCount\n    createdAt\n    wikiOnly\n    deleted\n    isSubforum\n    noindex\n    isArbitalImport\n    isPlaceholderPage\n\n    baseScore\n    score\n    afBaseScore\n    voteCount\n    currentUserVote\n    currentUserExtendedVote\n  }\n"): Documents["\n  fragment TagBasicInfo on Tag {\n    _id\n    userId\n    name\n    shortName\n    slug\n    core\n    postCount\n    adminOnly\n    canEditUserIds\n    suggestedAsFilter\n    needsReview\n    descriptionTruncationCount\n    createdAt\n    wikiOnly\n    deleted\n    isSubforum\n    noindex\n    isArbitalImport\n    isPlaceholderPage\n\n    baseScore\n    score\n    afBaseScore\n    voteCount\n    currentUserVote\n    currentUserExtendedVote\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagDetailsFragment on Tag {\n    ...TagBasicInfo\n    extendedScore\n    afExtendedScore\n    subtitle\n    oldSlugs\n    isRead\n    defaultOrder\n    reviewedByUserId\n    wikiGrade\n    subforumModeratorIds\n    subforumModerators {\n      ...UsersMinimumInfo\n    }\n    moderationGuidelines {\n      _id\n      html\n    }\n    bannerImageId\n    squareImageId\n    lesswrongWikiImportSlug\n    lesswrongWikiImportRevision\n    sequence {\n      ...SequencesPageFragment\n    }\n  }\n"): Documents["\n  fragment TagDetailsFragment on Tag {\n    ...TagBasicInfo\n    extendedScore\n    afExtendedScore\n    subtitle\n    oldSlugs\n    isRead\n    defaultOrder\n    reviewedByUserId\n    wikiGrade\n    subforumModeratorIds\n    subforumModerators {\n      ...UsersMinimumInfo\n    }\n    moderationGuidelines {\n      _id\n      html\n    }\n    bannerImageId\n    squareImageId\n    lesswrongWikiImportSlug\n    lesswrongWikiImportRevision\n    sequence {\n      ...SequencesPageFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagFragment on Tag {\n    ...TagDetailsFragment\n    parentTag {\n      ...TagBasicInfo\n    }\n    subTags {\n      ...TagBasicInfo\n    }\n    description {\n      _id\n      html\n      htmlHighlight\n      plaintextDescription\n      version\n      editedAt\n    }\n    canVoteOnRels\n    authorOnly\n  }\n"): Documents["\n  fragment TagFragment on Tag {\n    ...TagDetailsFragment\n    parentTag {\n      ...TagBasicInfo\n    }\n    subTags {\n      ...TagBasicInfo\n    }\n    description {\n      _id\n      html\n      htmlHighlight\n      plaintextDescription\n      version\n      editedAt\n    }\n    canVoteOnRels\n    authorOnly\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagHistoryFragment on Tag {\n    ...TagFragment\n    textLastUpdatedAt\n    tableOfContents\n    user {\n      ...UsersMinimumInfo\n    }\n    lensesIncludingDeleted {\n      ...MultiDocumentContentDisplay\n    }\n  }\n"): Documents["\n  fragment TagHistoryFragment on Tag {\n    ...TagFragment\n    textLastUpdatedAt\n    tableOfContents\n    user {\n      ...UsersMinimumInfo\n    }\n    lensesIncludingDeleted {\n      ...MultiDocumentContentDisplay\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagCreationHistoryFragment on Tag {\n    ...TagFragment\n    user {\n      ...UsersMinimumInfo\n    }\n    description {\n      html\n    }\n  }\n"): Documents["\n  fragment TagCreationHistoryFragment on Tag {\n    ...TagFragment\n    user {\n      ...UsersMinimumInfo\n    }\n    description {\n      html\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagRevisionFragment on Tag {\n    ...TagDetailsFragment\n    parentTag {\n      ...TagBasicInfo\n    }\n    subTags {\n      ...TagBasicInfo\n    }\n    isRead\n    description(version: $version) {\n      _id\n      version\n      html\n      htmlHighlight\n      plaintextDescription\n      editedAt\n      \n      user {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"): Documents["\n  fragment TagRevisionFragment on Tag {\n    ...TagDetailsFragment\n    parentTag {\n      ...TagBasicInfo\n    }\n    subTags {\n      ...TagBasicInfo\n    }\n    isRead\n    description(version: $version) {\n      _id\n      version\n      html\n      htmlHighlight\n      plaintextDescription\n      editedAt\n      \n      user {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagPreviewFragment on Tag {\n    ...TagBasicInfo\n    isRead\n    parentTag {\n      ...TagBasicInfo\n    }\n    subTags {\n      ...TagBasicInfo\n    }\n    description {\n      _id\n      htmlHighlight\n    }\n    canVoteOnRels\n    authorOnly\n    isArbitalImport\n  }\n"): Documents["\n  fragment TagPreviewFragment on Tag {\n    ...TagBasicInfo\n    isRead\n    parentTag {\n      ...TagBasicInfo\n    }\n    subTags {\n      ...TagBasicInfo\n    }\n    description {\n      _id\n      htmlHighlight\n    }\n    canVoteOnRels\n    authorOnly\n    isArbitalImport\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagSectionPreviewFragment on Tag {\n    ...TagBasicInfo\n    isRead\n    parentTag {\n      ...TagBasicInfo\n    }\n    subTags {\n      ...TagBasicInfo\n    }\n    description {\n      _id\n      htmlHighlightStartingAtHash(hash: $hash)\n    }\n    canVoteOnRels\n    authorOnly\n  }\n"): Documents["\n  fragment TagSectionPreviewFragment on Tag {\n    ...TagBasicInfo\n    isRead\n    parentTag {\n      ...TagBasicInfo\n    }\n    subTags {\n      ...TagBasicInfo\n    }\n    description {\n      _id\n      htmlHighlightStartingAtHash(hash: $hash)\n    }\n    canVoteOnRels\n    authorOnly\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagWithFlagsFragment on Tag {\n    ...TagFragment\n    tagFlagsIds\n    tagFlags {\n      ...TagFlagFragment\n    }\n  }\n"): Documents["\n  fragment TagWithFlagsFragment on Tag {\n    ...TagFragment\n    tagFlagsIds\n    tagFlags {\n      ...TagFlagFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagWithFlagsAndRevisionFragment on Tag {\n    ...TagRevisionFragment\n    tagFlagsIds\n    tagFlags {\n      ...TagFlagFragment\n    }\n  }\n"): Documents["\n  fragment TagWithFlagsAndRevisionFragment on Tag {\n    ...TagRevisionFragment\n    tagFlagsIds\n    tagFlags {\n      ...TagFlagFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment ArbitalLinkedPagesFragment on ArbitalLinkedPages {\n    faster {\n      _id\n      name\n      slug\n    }\n    slower {\n      _id\n      name\n      slug\n    }\n    moreTechnical {\n      _id\n      name\n      slug\n    }\n    lessTechnical {\n      _id\n      name\n      slug\n    }\n    requirements {\n      _id\n      name\n      slug\n    }\n    teaches {\n      _id\n      name\n      slug\n    }\n    parents {\n      _id\n      name\n      slug\n    }\n    children {\n      _id\n      name\n      slug\n    }\n  }\n"): Documents["\n  fragment ArbitalLinkedPagesFragment on ArbitalLinkedPages {\n    faster {\n      _id\n      name\n      slug\n    }\n    slower {\n      _id\n      name\n      slug\n    }\n    moreTechnical {\n      _id\n      name\n      slug\n    }\n    lessTechnical {\n      _id\n      name\n      slug\n    }\n    requirements {\n      _id\n      name\n      slug\n    }\n    teaches {\n      _id\n      name\n      slug\n    }\n    parents {\n      _id\n      name\n      slug\n    }\n    children {\n      _id\n      name\n      slug\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagPageArbitalContentFragment on Tag {\n    lenses {\n      ...MultiDocumentWithContributors\n    }\n    arbitalLinkedPages {\n      ...ArbitalLinkedPagesFragment\n    }\n  }\n"): Documents["\n  fragment TagPageArbitalContentFragment on Tag {\n    lenses {\n      ...MultiDocumentWithContributors\n    }\n    arbitalLinkedPages {\n      ...ArbitalLinkedPagesFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagPageFragment on Tag {\n    ...TagWithFlagsFragment\n    tableOfContents\n    postsDefaultSortOrder\n    subforumIntroPost {\n      ...PostsListWithVotes\n    }\n    subforumWelcomeText {\n      _id\n      html\n    }\n    contributors(limit: $contributorsLimit) {\n      totalCount\n      contributors {\n        user {\n          ...UsersMinimumInfo\n        }\n        contributionScore\n        currentAttributionCharCount\n        numCommits\n        voteCount\n      }\n    }\n    canVoteOnRels\n    authorOnly\n    forceAllowType3Audio\n    textLastUpdatedAt\n  }\n"): Documents["\n  fragment TagPageFragment on Tag {\n    ...TagWithFlagsFragment\n    tableOfContents\n    postsDefaultSortOrder\n    subforumIntroPost {\n      ...PostsListWithVotes\n    }\n    subforumWelcomeText {\n      _id\n      html\n    }\n    contributors(limit: $contributorsLimit) {\n      totalCount\n      contributors {\n        user {\n          ...UsersMinimumInfo\n        }\n        contributionScore\n        currentAttributionCharCount\n        numCommits\n        voteCount\n      }\n    }\n    canVoteOnRels\n    authorOnly\n    forceAllowType3Audio\n    textLastUpdatedAt\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagPageWithArbitalContentFragment on Tag {\n    ...TagPageFragment\n    ...TagPageArbitalContentFragment\n  }\n"): Documents["\n  fragment TagPageWithArbitalContentFragment on Tag {\n    ...TagPageFragment\n    ...TagPageArbitalContentFragment\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment AllTagsPageFragment on Tag {\n    ...TagWithFlagsFragment\n    tableOfContents\n  }\n"): Documents["\n  fragment AllTagsPageFragment on Tag {\n    ...TagWithFlagsFragment\n    tableOfContents\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagPageWithRevisionFragment on Tag {\n    ...TagWithFlagsAndRevisionFragment\n    tableOfContents(version: $version)\n    textLastUpdatedAt\n    postsDefaultSortOrder\n    subforumIntroPost {\n      ...PostsListWithVotes\n    }\n    subforumWelcomeText {\n      _id\n      html\n    }\n    contributors(limit: $contributorsLimit, version: $version) {\n      totalCount\n      contributors {\n        user {\n          ...UsersMinimumInfo\n        }\n        contributionScore\n        currentAttributionCharCount\n        numCommits\n        voteCount\n      }\n    }\n    canVoteOnRels\n    authorOnly\n    forceAllowType3Audio\n  }\n"): Documents["\n  fragment TagPageWithRevisionFragment on Tag {\n    ...TagWithFlagsAndRevisionFragment\n    tableOfContents(version: $version)\n    textLastUpdatedAt\n    postsDefaultSortOrder\n    subforumIntroPost {\n      ...PostsListWithVotes\n    }\n    subforumWelcomeText {\n      _id\n      html\n    }\n    contributors(limit: $contributorsLimit, version: $version) {\n      totalCount\n      contributors {\n        user {\n          ...UsersMinimumInfo\n        }\n        contributionScore\n        currentAttributionCharCount\n        numCommits\n        voteCount\n      }\n    }\n    canVoteOnRels\n    authorOnly\n    forceAllowType3Audio\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagPageRevisionWithArbitalContentFragment on Tag {\n    ...TagPageWithRevisionFragment\n    ...TagPageArbitalContentFragment\n  }\n"): Documents["\n  fragment TagPageRevisionWithArbitalContentFragment on Tag {\n    ...TagPageWithRevisionFragment\n    ...TagPageArbitalContentFragment\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagFullContributorsList on Tag {\n    contributors {\n      totalCount\n      contributors {\n        user {\n          ...UsersMinimumInfo\n        }\n        contributionScore\n        currentAttributionCharCount\n        numCommits\n        voteCount\n      }\n    }\n  }\n"): Documents["\n  fragment TagFullContributorsList on Tag {\n    contributors {\n      totalCount\n      contributors {\n        user {\n          ...UsersMinimumInfo\n        }\n        contributionScore\n        currentAttributionCharCount\n        numCommits\n        voteCount\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagEditFragment on Tag {\n    ...TagDetailsFragment\n    isPostType\n    parentTagId\n    parentTag {\n      ...TagBasicInfo\n    }\n    subforumIntroPostId\n    tagFlagsIds\n    postsDefaultSortOrder\n    introSequenceId\n    canVoteOnRels\n    removalResistant\n    authorOnly\n    \n    description {\n      ...RevisionEdit\n    }\n    subforumWelcomeText {\n      ...RevisionEdit\n    }\n    moderationGuidelines {\n      ...RevisionEdit\n    }\n  }\n"): Documents["\n  fragment TagEditFragment on Tag {\n    ...TagDetailsFragment\n    isPostType\n    parentTagId\n    parentTag {\n      ...TagBasicInfo\n    }\n    subforumIntroPostId\n    tagFlagsIds\n    postsDefaultSortOrder\n    introSequenceId\n    canVoteOnRels\n    removalResistant\n    authorOnly\n    \n    description {\n      ...RevisionEdit\n    }\n    subforumWelcomeText {\n      ...RevisionEdit\n    }\n    moderationGuidelines {\n      ...RevisionEdit\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagRecentDiscussion on Tag {\n    ...TagFragment\n    lastVisitedAt\n    recentComments(tagCommentsLimit: $tagCommentsLimit, maxAgeHours: $maxAgeHours, af: $af) {\n      ...CommentsList\n    }\n  }\n"): Documents["\n  fragment TagRecentDiscussion on Tag {\n    ...TagFragment\n    lastVisitedAt\n    recentComments(tagCommentsLimit: $tagCommentsLimit, maxAgeHours: $maxAgeHours, af: $af) {\n      ...CommentsList\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SunshineTagFragment on Tag {\n    ...TagFragment\n    user {\n      ...UsersMinimumInfo\n    }\n  }\n"): Documents["\n  fragment SunshineTagFragment on Tag {\n    ...TagFragment\n    user {\n      ...UsersMinimumInfo\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment ExplorePageTagFragment on Tag {\n    ...TagFragment\n    contributors(limit: $contributorsLimit) {\n      totalCount\n      contributors {\n        user {\n          ...UsersMinimumInfo\n        }\n        contributionScore\n        currentAttributionCharCount\n        numCommits\n        voteCount\n      }\n    }\n    legacyData\n  }\n"): Documents["\n  fragment ExplorePageTagFragment on Tag {\n    ...TagFragment\n    contributors(limit: $contributorsLimit) {\n      totalCount\n      contributors {\n        user {\n          ...UsersMinimumInfo\n        }\n        contributionScore\n        currentAttributionCharCount\n        numCommits\n        voteCount\n      }\n    }\n    legacyData\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment ConceptItemFragment on Tag {\n    _id\n    core\n    name\n    slug\n    oldSlugs\n    postCount\n    baseScore\n    description {\n      _id\n      wordCount\n    }\n    wikiOnly\n    isArbitalImport\n    coreTagId\n    maxScore\n    usersWhoLiked {\n      userId\n      displayName\n    }\n  }\n"): Documents["\n  fragment ConceptItemFragment on Tag {\n    _id\n    core\n    name\n    slug\n    oldSlugs\n    postCount\n    baseScore\n    description {\n      _id\n      wordCount\n    }\n    wikiOnly\n    isArbitalImport\n    coreTagId\n    maxScore\n    usersWhoLiked {\n      userId\n      displayName\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagPageWithArbitalContentAndLensRevisionFragment on Tag {\n    ...TagPageFragment\n    arbitalLinkedPages {\n      ...ArbitalLinkedPagesFragment\n    }\n    lenses(lensSlug: $lensSlug, version: $version) {\n      ...MultiDocumentWithContributorsRevision\n    }\n  }\n"): Documents["\n  fragment TagPageWithArbitalContentAndLensRevisionFragment on Tag {\n    ...TagPageFragment\n    arbitalLinkedPages {\n      ...ArbitalLinkedPagesFragment\n    }\n    lenses(lensSlug: $lensSlug, version: $version) {\n      ...MultiDocumentWithContributorsRevision\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment WithVoteTag on Tag {\n    ...TagBasicInfo\n    extendedScore\n    afExtendedScore\n  }\n"): Documents["\n  fragment WithVoteTag on Tag {\n    ...TagBasicInfo\n    extendedScore\n    afExtendedScore\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TypoSuggestionsDefaultFragment on TypoSuggestion {\n    _id\n    createdAt\n    documentId\n    collectionName\n    fieldName\n    voteId\n    reactor {\n      ...UsersMinimumInfo\n    }\n    authorId\n    author {\n      ...UsersMinimumInfo\n    }\n    quote\n    llmCanonicalQuote\n    proposedReplacement\n    narrowedQuote\n    narrowedReplacement\n    explanation\n    llmVerdict\n    status\n    resolvedByUserId\n    appliedRevisionId\n    resolvedAt\n  }\n"): Documents["\n  fragment TypoSuggestionsDefaultFragment on TypoSuggestion {\n    _id\n    createdAt\n    documentId\n    collectionName\n    fieldName\n    voteId\n    reactor {\n      ...UsersMinimumInfo\n    }\n    authorId\n    author {\n      ...UsersMinimumInfo\n    }\n    quote\n    llmCanonicalQuote\n    proposedReplacement\n    narrowedQuote\n    narrowedReplacement\n    explanation\n    llmVerdict\n    status\n    resolvedByUserId\n    appliedRevisionId\n    resolvedAt\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UserMostValuablePostInfo on UserMostValuablePost {\n    _id\n    userId\n    postId\n    deleted\n  }\n"): Documents["\n  fragment UserMostValuablePostInfo on UserMostValuablePost {\n    _id\n    userId\n    postId\n    deleted\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UserRateLimitMutationFragment on UserRateLimit {\n    _id\n    schemaVersion\n    createdAt\n    legacyData\n    userId\n    type\n    intervalUnit\n    intervalLength\n    actionsPerInterval\n    endedAt\n  }\n"): Documents["\n  fragment UserRateLimitMutationFragment on UserRateLimit {\n    _id\n    schemaVersion\n    createdAt\n    legacyData\n    userId\n    type\n    intervalUnit\n    intervalLength\n    actionsPerInterval\n    endedAt\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UserRateLimitDisplay on UserRateLimit {\n    _id\n    user {\n      ...UsersMinimumInfo\n    }\n    userId\n    type\n    actionsPerInterval\n    intervalUnit\n    intervalLength\n    createdAt\n    endedAt\n    liftAtAverageKarma\n    liftAverageKarmaCount\n  }\n"): Documents["\n  fragment UserRateLimitDisplay on UserRateLimit {\n    _id\n    user {\n      ...UsersMinimumInfo\n    }\n    userId\n    type\n    actionsPerInterval\n    intervalUnit\n    intervalLength\n    createdAt\n    endedAt\n    liftAtAverageKarma\n    liftAverageKarmaCount\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UsersMinimumInfo on User {\n    _id\n    slug\n    createdAt\n    username\n    displayName\n    profileImageId\n    karma\n    afKarma\n    deleted\n    isAdmin\n    htmlBioExcerpt: htmlBio(maxLength: 1500)\n    postCount\n    commentCount\n    sequenceCount\n    afPostCount\n    afCommentCount\n    tagRevisionCount\n    reviewedByUserId\n  }\n"): Documents["\n  fragment UsersMinimumInfo on User {\n    _id\n    slug\n    createdAt\n    username\n    displayName\n    profileImageId\n    karma\n    afKarma\n    deleted\n    isAdmin\n    htmlBioExcerpt: htmlBio(maxLength: 1500)\n    postCount\n    commentCount\n    sequenceCount\n    afPostCount\n    afCommentCount\n    tagRevisionCount\n    reviewedByUserId\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UsersProfile on User {\n    ...UsersMinimumInfo\n    htmlBio\n    coauthoredPostCount\n    fullName\n    previousDisplayName\n    oldSlugs\n    groups\n    biography {\n      ...RevisionDisplay\n    }\n    organizerOfGroupIds\n    website\n    linkedinProfileURL\n    facebookProfileURL\n    blueskyProfileURL\n    twitterProfileURL\n    githubProfileURL\n    afSequenceCount\n    afSequenceDraftCount\n    sequenceDraftCount\n    moderationStyle\n    moderationGuidelines {\n      ...RevisionDisplay\n    }\n    bannedUserIds\n    location\n    googleLocation\n    mapLocation\n    mapLocationSet\n    mapMarkerText\n    htmlMapMarkerText\n    mongoLocation\n    shortformFeedId\n    petrovPressedButtonDate\n    petrovOptOut\n    sortDraftsBy\n    email\n    emails\n    banned\n    deleteContent\n    noindex\n    paymentEmail\n    paymentInfo\n    postingDisabled\n    allCommentingDisabled\n    commentingOnOtherUsersDisabled\n    conversationsDisabled\n    pinnedPostIds\n    hideProfileTopPosts\n    voteReceivedCount\n  }\n"): Documents["\n  fragment UsersProfile on User {\n    ...UsersMinimumInfo\n    htmlBio\n    coauthoredPostCount\n    fullName\n    previousDisplayName\n    oldSlugs\n    groups\n    biography {\n      ...RevisionDisplay\n    }\n    organizerOfGroupIds\n    website\n    linkedinProfileURL\n    facebookProfileURL\n    blueskyProfileURL\n    twitterProfileURL\n    githubProfileURL\n    afSequenceCount\n    afSequenceDraftCount\n    sequenceDraftCount\n    moderationStyle\n    moderationGuidelines {\n      ...RevisionDisplay\n    }\n    bannedUserIds\n    location\n    googleLocation\n    mapLocation\n    mapLocationSet\n    mapMarkerText\n    htmlMapMarkerText\n    mongoLocation\n    shortformFeedId\n    petrovPressedButtonDate\n    petrovOptOut\n    sortDraftsBy\n    email\n    emails\n    banned\n    deleteContent\n    noindex\n    paymentEmail\n    paymentInfo\n    postingDisabled\n    allCommentingDisabled\n    commentingOnOtherUsersDisabled\n    conversationsDisabled\n    pinnedPostIds\n    hideProfileTopPosts\n    voteReceivedCount\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UsersCurrent on User {\n    ...UsersMinimumInfo\n    oldSlugs\n    groups\n    organizerOfGroupIds\n    moderationStyle\n    moderationGuidelines {\n      ...RevisionDisplay\n    }\n    bannedUserIds\n    location\n    googleLocation\n    mapLocation\n    mapLocationSet\n    mapMarkerText\n    mongoLocation\n    shortformFeedId\n    sortDraftsBy\n    email\n    emails\n    banned\n    deleteContent\n    paymentEmail\n    paymentInfo\n    postingDisabled\n    allCommentingDisabled\n    commentingOnOtherUsersDisabled\n    conversationsDisabled\n\n    usernameUnset\n    taggingDashboardCollapsed\n\n    beta\n    acceptedTos\n    pageUrl\n    isReviewed\n    nullifyVotes\n    hideIntercom\n    hailboxOptIn\n    hideNavigationSidebar\n    hideCommunitySection\n    hasContinueReading\n    expandedFrontpageSections {\n      community\n      recommendations\n      quickTakes\n      quickTakesCommunity\n      popularComments\n    }\n    currentFrontpageFilter\n    frontpageSelectedTab\n    frontpageFilterSettings\n    ultraFeedSettings\n    hideFrontpageFilterSettingsDesktop\n    allPostsTimeframe\n    allPostsSorting\n    allPostsFilter\n    allPostsShowLowKarma\n    allPostsIncludeEvents\n    allPostsOpenSettings\n    draftsListSorting\n    draftsListShowArchived\n    draftsListShowShared\n    lastNotificationsCheck\n    hideCommentNotificationFilterSuggestion\n    bannedUserIds\n    bannedPersonalUserIds\n    moderationStyle\n    noKibitz\n    markDownPostEditor\n    hideElicitPredictions\n    hideAFNonMemberInitialWarning\n    commentSorting\n    location\n    googleLocation\n    mongoLocation\n    mapLocation\n    mapLocationSet\n    mapMarkerText\n    htmlMapMarkerText\n    nearbyEventsNotifications\n    nearbyEventsNotificationsLocation\n    nearbyEventsNotificationsRadius\n    nearbyPeopleNotificationThreshold\n    hideFrontpageMap\n    emailSubscribedToCurated\n    emailSubscribedToAiDigest\n    unsubscribeFromAll\n    whenConfirmationEmailSent\n    hideSubscribePoke\n    hideMeetupsPoke\n    hideHomeRHS\n    noCollapseCommentsFrontpage\n    noCollapseCommentsPosts\n    noSingleLineComments\n    justifiedText\n    showCommunityInRecentDiscussion\n    karmaChangeNotifierSettings\n    karmaChangeLastOpened\n    shortformFeedId\n    viewUnreviewedComments\n    recommendationSettings\n    theme\n\n    hasAnyBookmarks\n\n    hiddenPostsMetadata {\n      postId\n    }\n\n    auto_subscribe_to_my_posts\n    auto_subscribe_to_my_comments\n    autoSubscribeAsOrganizer\n    noExpandUnreadCommentsReview\n    hideFrontpageBookAd\n\n    abTestKey\n    abTestOverrides\n\n    sortDraftsBy\n    reactPaletteStyle\n\n    petrovPressedButtonDate\n    petrovLaunchCodeDate\n    petrovOptOut\n    lastUsedTimezone\n\n    acknowledgedNewUserGuidelines\n    notificationSubforumUnread\n    notificationRepliesToMyComments\n    subforumPreferredLayout\n    \n    hideFrontpageBook2020Ad\n\n    showDialoguesList\n    showMyDialogues\n    showMatches\n    showRecommendedPartners\n    hideActiveDialogueUsers\n\n    hideSunshineSidebar\n    postGlossariesPinned\n    generateJargonForDrafts\n    generateJargonForPublishedPosts\n    claudeLinkedAt\n  }\n"): Documents["\n  fragment UsersCurrent on User {\n    ...UsersMinimumInfo\n    oldSlugs\n    groups\n    organizerOfGroupIds\n    moderationStyle\n    moderationGuidelines {\n      ...RevisionDisplay\n    }\n    bannedUserIds\n    location\n    googleLocation\n    mapLocation\n    mapLocationSet\n    mapMarkerText\n    mongoLocation\n    shortformFeedId\n    sortDraftsBy\n    email\n    emails\n    banned\n    deleteContent\n    paymentEmail\n    paymentInfo\n    postingDisabled\n    allCommentingDisabled\n    commentingOnOtherUsersDisabled\n    conversationsDisabled\n\n    usernameUnset\n    taggingDashboardCollapsed\n\n    beta\n    acceptedTos\n    pageUrl\n    isReviewed\n    nullifyVotes\n    hideIntercom\n    hailboxOptIn\n    hideNavigationSidebar\n    hideCommunitySection\n    hasContinueReading\n    expandedFrontpageSections {\n      community\n      recommendations\n      quickTakes\n      quickTakesCommunity\n      popularComments\n    }\n    currentFrontpageFilter\n    frontpageSelectedTab\n    frontpageFilterSettings\n    ultraFeedSettings\n    hideFrontpageFilterSettingsDesktop\n    allPostsTimeframe\n    allPostsSorting\n    allPostsFilter\n    allPostsShowLowKarma\n    allPostsIncludeEvents\n    allPostsOpenSettings\n    draftsListSorting\n    draftsListShowArchived\n    draftsListShowShared\n    lastNotificationsCheck\n    hideCommentNotificationFilterSuggestion\n    bannedUserIds\n    bannedPersonalUserIds\n    moderationStyle\n    noKibitz\n    markDownPostEditor\n    hideElicitPredictions\n    hideAFNonMemberInitialWarning\n    commentSorting\n    location\n    googleLocation\n    mongoLocation\n    mapLocation\n    mapLocationSet\n    mapMarkerText\n    htmlMapMarkerText\n    nearbyEventsNotifications\n    nearbyEventsNotificationsLocation\n    nearbyEventsNotificationsRadius\n    nearbyPeopleNotificationThreshold\n    hideFrontpageMap\n    emailSubscribedToCurated\n    emailSubscribedToAiDigest\n    unsubscribeFromAll\n    whenConfirmationEmailSent\n    hideSubscribePoke\n    hideMeetupsPoke\n    hideHomeRHS\n    noCollapseCommentsFrontpage\n    noCollapseCommentsPosts\n    noSingleLineComments\n    justifiedText\n    showCommunityInRecentDiscussion\n    karmaChangeNotifierSettings\n    karmaChangeLastOpened\n    shortformFeedId\n    viewUnreviewedComments\n    recommendationSettings\n    theme\n\n    hasAnyBookmarks\n\n    hiddenPostsMetadata {\n      postId\n    }\n\n    auto_subscribe_to_my_posts\n    auto_subscribe_to_my_comments\n    autoSubscribeAsOrganizer\n    noExpandUnreadCommentsReview\n    hideFrontpageBookAd\n\n    abTestKey\n    abTestOverrides\n\n    sortDraftsBy\n    reactPaletteStyle\n\n    petrovPressedButtonDate\n    petrovLaunchCodeDate\n    petrovOptOut\n    lastUsedTimezone\n\n    acknowledgedNewUserGuidelines\n    notificationSubforumUnread\n    notificationRepliesToMyComments\n    subforumPreferredLayout\n    \n    hideFrontpageBook2020Ad\n\n    showDialoguesList\n    showMyDialogues\n    showMatches\n    showRecommendedPartners\n    hideActiveDialogueUsers\n\n    hideSunshineSidebar\n    postGlossariesPinned\n    generateJargonForDrafts\n    generateJargonForPublishedPosts\n    claudeLinkedAt\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UsersCurrentCommentRateLimit on User {\n    _id\n    rateLimitNextAbleToComment(postId: $postId)\n  }\n"): Documents["\n  fragment UsersCurrentCommentRateLimit on User {\n    _id\n    rateLimitNextAbleToComment(postId: $postId)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UsersCurrentPostRateLimit on User {\n    _id\n    rateLimitNextAbleToPost(eventForm: $eventForm)\n  }\n"): Documents["\n  fragment UsersCurrentPostRateLimit on User {\n    _id\n    rateLimitNextAbleToPost(eventForm: $eventForm)\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UserKarmaChanges on User {\n    _id\n    karmaChanges {\n      totalChange\n      updateFrequency\n      startDate\n      endDate\n      nextBatchDate\n      posts {\n        _id\n        scoreChange\n        postId\n        title\n        slug\n        addedReacts {\n          reactionType\n          userId\n          quote\n        }\n        collectionName\n      }\n      comments {\n        _id\n        scoreChange\n        commentId\n        description\n        postId\n        postTitle\n        postSlug\n        tagSlug\n        tagName\n        tagCommentType\n        addedReacts {\n          reactionType\n          userId\n          quote\n        }\n        collectionName\n      }\n      tagRevisions {\n        _id\n        scoreChange\n        tagId\n        tagSlug\n        tagName\n        addedReacts {\n          reactionType\n          userId\n          quote\n        }\n        collectionName\n      }\n    }\n  }\n"): Documents["\n  fragment UserKarmaChanges on User {\n    _id\n    karmaChanges {\n      totalChange\n      updateFrequency\n      startDate\n      endDate\n      nextBatchDate\n      posts {\n        _id\n        scoreChange\n        postId\n        title\n        slug\n        addedReacts {\n          reactionType\n          userId\n          quote\n        }\n        collectionName\n      }\n      comments {\n        _id\n        scoreChange\n        commentId\n        description\n        postId\n        postTitle\n        postSlug\n        tagSlug\n        tagName\n        tagCommentType\n        addedReacts {\n          reactionType\n          userId\n          quote\n        }\n        collectionName\n      }\n      tagRevisions {\n        _id\n        scoreChange\n        tagId\n        tagSlug\n        tagName\n        addedReacts {\n          reactionType\n          userId\n          quote\n        }\n        collectionName\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SunshineUsersList on User {\n    ...UsersMinimumInfo\n    karma\n    htmlBio\n    website\n    createdAt\n    email\n    emails\n    mailgunValidation {\n      email\n      status\n      validatedAt\n      httpStatus\n      error\n      isValid\n      risk\n      reason\n      didYouMean\n      isDisposableAddress\n      isRoleAddress\n      sourceUserId\n    }\n    commentCount\n    maxCommentCount\n    postCount\n    maxPostCount\n    shortformFeedId\n    voteCount\n    smallUpvoteCount\n    bigUpvoteCount\n    smallDownvoteCount\n    bigDownvoteCount\n    banned\n    reviewedByUserId\n    reviewedAt\n    signUpReCaptchaRating\n    mapLocation\n    mapMarkerText\n    htmlMapMarkerText\n    needsReview\n    sunshineNotes\n    sunshineFlagged\n    postingDisabled\n    allCommentingDisabled\n    commentingOnOtherUsersDisabled\n    conversationsDisabled\n    votingDisabled\n    snoozedUntilContentCount\n    nullifyVotes\n    deleteContent\n    \n    moderatorActions {\n      ...ModeratorActionDisplay\n    }\n    reviewGroup\n    pendingPostCount\n    pendingCommentCount\n    oldestPendingContentAt\n    usersContactedBeforeReview\n\n    voteReceivedCount\n    smallUpvoteReceivedCount\n    bigUpvoteReceivedCount\n    smallDownvoteReceivedCount\n    bigDownvoteReceivedCount\n\n    recentKarmaInfo\n    lastNotificationsCheck\n    \n    lastRemovedFromReviewQueueAt\n    rejectedContentCount\n    userRateLimits {\n      ...UserRateLimitDisplay\n    }\n  }\n"): Documents["\n  fragment SunshineUsersList on User {\n    ...UsersMinimumInfo\n    karma\n    htmlBio\n    website\n    createdAt\n    email\n    emails\n    mailgunValidation {\n      email\n      status\n      validatedAt\n      httpStatus\n      error\n      isValid\n      risk\n      reason\n      didYouMean\n      isDisposableAddress\n      isRoleAddress\n      sourceUserId\n    }\n    commentCount\n    maxCommentCount\n    postCount\n    maxPostCount\n    shortformFeedId\n    voteCount\n    smallUpvoteCount\n    bigUpvoteCount\n    smallDownvoteCount\n    bigDownvoteCount\n    banned\n    reviewedByUserId\n    reviewedAt\n    signUpReCaptchaRating\n    mapLocation\n    mapMarkerText\n    htmlMapMarkerText\n    needsReview\n    sunshineNotes\n    sunshineFlagged\n    postingDisabled\n    allCommentingDisabled\n    commentingOnOtherUsersDisabled\n    conversationsDisabled\n    votingDisabled\n    snoozedUntilContentCount\n    nullifyVotes\n    deleteContent\n    \n    moderatorActions {\n      ...ModeratorActionDisplay\n    }\n    reviewGroup\n    pendingPostCount\n    pendingCommentCount\n    oldestPendingContentAt\n    usersContactedBeforeReview\n\n    voteReceivedCount\n    smallUpvoteReceivedCount\n    bigUpvoteReceivedCount\n    smallDownvoteReceivedCount\n    bigDownvoteReceivedCount\n\n    recentKarmaInfo\n    lastNotificationsCheck\n    \n    lastRemovedFromReviewQueueAt\n    rejectedContentCount\n    userRateLimits {\n      ...UserRateLimitDisplay\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UserAltAccountsFragment on User {\n    ...SunshineUsersList\n    associatedClientIds {\n      clientId\n      firstSeenReferrer\n      firstSeenLandingPage\n      userIds\n    }\n    IPs\n  }\n"): Documents["\n  fragment UserAltAccountsFragment on User {\n    ...SunshineUsersList\n    associatedClientIds {\n      clientId\n      firstSeenReferrer\n      firstSeenLandingPage\n      userIds\n    }\n    IPs\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UserClientIdsInfo on User {\n    _id\n    slug\n    associatedClientIds {\n      clientId\n      firstSeenReferrer\n      firstSeenLandingPage\n      userIds\n    }\n    altAccountsDetected\n  }\n"): Documents["\n  fragment UserClientIdsInfo on User {\n    _id\n    slug\n    associatedClientIds {\n      clientId\n      firstSeenReferrer\n      firstSeenLandingPage\n      userIds\n    }\n    altAccountsDetected\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UsersMapEntry on User {\n    _id\n    displayName\n    username\n    fullName\n    slug\n    mapLocationLatLng {\n      lat\n      lng\n    }\n    mapLocationSet\n    htmlMapMarkerText\n  }\n"): Documents["\n  fragment UsersMapEntry on User {\n    _id\n    displayName\n    username\n    fullName\n    slug\n    mapLocationLatLng {\n      lat\n      lng\n    }\n    mapLocationSet\n    htmlMapMarkerText\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UsersEdit on User {\n    ...UsersProfile\n    ...UsersCurrent\n\n    biography {\n      ...RevisionEdit\n    }\n    # Moderation Guidelines editor information\n    moderationGuidelines {\n      ...RevisionEdit\n    }\n\n    # UI Settings\n    markDownPostEditor\n    hideElicitPredictions\n    hideAFNonMemberInitialWarning\n    hideIntercom\n    hailboxOptIn\n    commentSorting\n    currentFrontpageFilter\n    noCollapseCommentsPosts\n    noCollapseCommentsFrontpage\n    noSingleLineComments\n    justifiedText\n    hideCommunitySection\n    showCommunityInRecentDiscussion\n    beta\n    theme\n    narrationVoiceId\n    narrationNamePronunciation\n\n    # Emails\n    email\n    whenConfirmationEmailSent\n    emailSubscribedToCurated\n    emailSubscribedToAiDigest\n    unsubscribeFromAll\n\n    # Moderation\n    moderatorAssistance\n    collapseModerationGuidelines\n    bannedUserIds\n    bannedPersonalUserIds\n    noKibitz\n\n    # Ban & Purge\n    nullifyVotes\n    deleteContent\n    banned\n\n    # Linked OAuth providers (admin-only)\n    associatedOAuthServices\n\n    # Name\n    username\n    displayName\n    fullName\n\n    # Location\n    mongoLocation\n    googleLocation\n    location\n    \n    # Map Location (public)\n    mapLocation\n    \n    # Privacy settings\n    hideFromPeopleDirectory\n\n    # Admin & Review\n    reviewedByUserId\n\n    # Alignment Forum\n    reviewForAlignmentForumUserId\n    groups\n    afApplicationText\n    afSubmittedApplication\n\n    # Karma Settings\n    karmaChangeLastOpened\n    karmaChangeNotifierSettings\n\n    notificationShortformContent\n    notificationCommentsOnSubscribedPost\n    notificationRepliesToMyComments\n    commentNotificationFilter\n    notificationRepliesToSubscribedComments\n    notificationSubscribedUserPost\n    notificationSubscribedUserComment\n    notificationSubscribedTagPost\n    notificationSubscribedSequencePost\n    notificationPostsInGroups\n    notificationPrivateMessage\n    notificationSharedWithMe\n    notificationAlignmentSubmissionApproved\n    notificationEventInRadius\n    notificationRSVPs\n    notificationCommentsOnDraft\n    notificationPostsNominatedReview\n    notificationGroupAdministration\n    notificationSubforumUnread\n    notificationNewMention\n    notificationTypoSuggestions\n    notificationNewDialogueChecks\n    notificationYourTurnMatchForm\n    notificationDialogueMessages\n    notificationPublishedDialogueMessages\n\n    hideFrontpageMap\n    hideTaggingProgressBar\n    hideFrontpageBookAd\n    hideFrontpageBook2020Ad\n\n    deleted\n    permanentDeletionRequestedAt\n\n    twitterProfileURLAdmin\n  }\n"): Documents["\n  fragment UsersEdit on User {\n    ...UsersProfile\n    ...UsersCurrent\n\n    biography {\n      ...RevisionEdit\n    }\n    # Moderation Guidelines editor information\n    moderationGuidelines {\n      ...RevisionEdit\n    }\n\n    # UI Settings\n    markDownPostEditor\n    hideElicitPredictions\n    hideAFNonMemberInitialWarning\n    hideIntercom\n    hailboxOptIn\n    commentSorting\n    currentFrontpageFilter\n    noCollapseCommentsPosts\n    noCollapseCommentsFrontpage\n    noSingleLineComments\n    justifiedText\n    hideCommunitySection\n    showCommunityInRecentDiscussion\n    beta\n    theme\n    narrationVoiceId\n    narrationNamePronunciation\n\n    # Emails\n    email\n    whenConfirmationEmailSent\n    emailSubscribedToCurated\n    emailSubscribedToAiDigest\n    unsubscribeFromAll\n\n    # Moderation\n    moderatorAssistance\n    collapseModerationGuidelines\n    bannedUserIds\n    bannedPersonalUserIds\n    noKibitz\n\n    # Ban & Purge\n    nullifyVotes\n    deleteContent\n    banned\n\n    # Linked OAuth providers (admin-only)\n    associatedOAuthServices\n\n    # Name\n    username\n    displayName\n    fullName\n\n    # Location\n    mongoLocation\n    googleLocation\n    location\n    \n    # Map Location (public)\n    mapLocation\n    \n    # Privacy settings\n    hideFromPeopleDirectory\n\n    # Admin & Review\n    reviewedByUserId\n\n    # Alignment Forum\n    reviewForAlignmentForumUserId\n    groups\n    afApplicationText\n    afSubmittedApplication\n\n    # Karma Settings\n    karmaChangeLastOpened\n    karmaChangeNotifierSettings\n\n    notificationShortformContent\n    notificationCommentsOnSubscribedPost\n    notificationRepliesToMyComments\n    commentNotificationFilter\n    notificationRepliesToSubscribedComments\n    notificationSubscribedUserPost\n    notificationSubscribedUserComment\n    notificationSubscribedTagPost\n    notificationSubscribedSequencePost\n    notificationPostsInGroups\n    notificationPrivateMessage\n    notificationSharedWithMe\n    notificationAlignmentSubmissionApproved\n    notificationEventInRadius\n    notificationRSVPs\n    notificationCommentsOnDraft\n    notificationPostsNominatedReview\n    notificationGroupAdministration\n    notificationSubforumUnread\n    notificationNewMention\n    notificationTypoSuggestions\n    notificationNewDialogueChecks\n    notificationYourTurnMatchForm\n    notificationDialogueMessages\n    notificationPublishedDialogueMessages\n\n    hideFrontpageMap\n    hideTaggingProgressBar\n    hideFrontpageBookAd\n    hideFrontpageBook2020Ad\n\n    deleted\n    permanentDeletionRequestedAt\n\n    twitterProfileURLAdmin\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UsersWithReviewInfo on User {\n    ...UsersMinimumInfo\n    reviewVoteCount\n    email\n  }\n"): Documents["\n  fragment UsersWithReviewInfo on User {\n    ...UsersMinimumInfo\n    reviewVoteCount\n    email\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UsersProfileEdit on User {\n    _id\n    slug\n    displayName\n    profileImageId\n    biography {\n      ...RevisionEdit\n    }\n    organizerOfGroupIds\n    organizerOfGroups {\n      ...localGroupsBase\n    }\n    programParticipation\n    mapLocation\n    website\n    linkedinProfileURL\n    facebookProfileURL\n    blueskyProfileURL\n    twitterProfileURL\n    githubProfileURL\n  }\n"): Documents["\n  fragment UsersProfileEdit on User {\n    _id\n    slug\n    displayName\n    profileImageId\n    biography {\n      ...RevisionEdit\n    }\n    organizerOfGroupIds\n    organizerOfGroups {\n      ...localGroupsBase\n    }\n    programParticipation\n    mapLocation\n    website\n    linkedinProfileURL\n    facebookProfileURL\n    blueskyProfileURL\n    twitterProfileURL\n    githubProfileURL\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UsersCrosspostInfo on User {\n    _id\n    username\n    slug\n    fmCrosspostUserId\n  }\n"): Documents["\n  fragment UsersCrosspostInfo on User {\n    _id\n    username\n    slug\n    fmCrosspostUserId\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment SuggestAlignmentUser on User {\n    ...UsersMinimumInfo\n    afKarma\n    afPostCount\n    afCommentCount\n    reviewForAlignmentForumUserId\n    groups\n    afApplicationText\n    afSubmittedApplication\n  }\n"): Documents["\n  fragment SuggestAlignmentUser on User {\n    ...UsersMinimumInfo\n    afKarma\n    afPostCount\n    afCommentCount\n    reviewForAlignmentForumUserId\n    groups\n    afApplicationText\n    afSubmittedApplication\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UsersMergeSearchResult on User {\n    ...UsersMinimumInfo\n    email\n    emails\n    associatedOAuthServices\n  }\n"): Documents["\n  fragment UsersMergeSearchResult on User {\n    ...UsersMinimumInfo\n    email\n    emails\n    associatedOAuthServices\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagRelVotes on Vote {\n    _id\n    userId\n    voteType\n    power\n    documentId\n    votedAt\n    isUnvote\n    tagRel {\n      ...WithVoteTagRel\n    }\n  }\n"): Documents["\n  fragment TagRelVotes on Vote {\n    _id\n    userId\n    voteType\n    power\n    documentId\n    votedAt\n    isUnvote\n    tagRel {\n      ...WithVoteTagRel\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment TagVotingActivity on Vote {\n    ...TagRelVotes\n    tagRel {\n      ...TagRelFragment\n    }\n  }\n"): Documents["\n  fragment TagVotingActivity on Vote {\n    ...TagRelVotes\n    tagRel {\n      ...TagRelFragment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UserVotes on Vote {\n    _id\n    userId\n    voteType\n    power\n    cancelled\n    documentId\n    votedAt\n    isUnvote\n    collectionName\n  }\n"): Documents["\n  fragment UserVotes on Vote {\n    _id\n    userId\n    voteType\n    power\n    cancelled\n    documentId\n    votedAt\n    isUnvote\n    collectionName\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment UserVotesWithDocument on Vote {\n    ...UserVotes\n    comment {\n      ...CommentsListWithParentMetadata\n    }\n    post {\n      ...PostsListWithVotes\n    }\n  }\n"): Documents["\n  fragment UserVotesWithDocument on Vote {\n    ...UserVotes\n    comment {\n      ...CommentsListWithParentMetadata\n    }\n    post {\n      ...PostsListWithVotes\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query getCurrentUser {\n    currentUser {\n      ...UsersCurrent\n    }\n  }\n"): Documents["\n  query getCurrentUser {\n    currentUser {\n      ...UsersCurrent\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  mutation createLWEventwithNewEvents($data: CreateLWEventDataInput!) {\n    createLWEvent(data: $data) {\n      data {\n        ...newEventFragment\n      }\n    }\n  }\n"): Documents["\n  mutation createLWEventwithNewEvents($data: CreateLWEventDataInput!) {\n    createLWEvent(data: $data) {\n      data {\n        ...newEventFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query Lightcone2024FundraiserStripeAmounts {\n      Lightcone2024FundraiserStripeAmounts\n    }\n  "): Documents["\n    query Lightcone2024FundraiserStripeAmounts {\n      Lightcone2024FundraiserStripeAmounts\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query Lightcone2025FundraiserAirtableAmounts {\n      Lightcone2025FundraiserAirtableAmounts\n    }\n  "): Documents["\n    query Lightcone2025FundraiserAirtableAmounts {\n      Lightcone2025FundraiserAirtableAmounts\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment FeedPostFragment on FeedPost {\n    _id\n    postMetaInfo\n    post {\n      ...UltraFeedPost\n    }\n  }\n"): Documents["\n  fragment FeedPostFragment on FeedPost {\n    _id\n    postMetaInfo\n    post {\n      ...UltraFeedPost\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment FeedCommentThreadFragment on FeedCommentThread {\n    _id\n    commentMetaInfos\n    postSources\n    postMetaInfo\n    post {\n      ...UltraFeedPost\n    }\n    comments {\n      ...UltraFeedComment\n    }\n  }\n"): Documents["\n  fragment FeedCommentThreadFragment on FeedCommentThread {\n    _id\n    commentMetaInfos\n    postSources\n    postMetaInfo\n    post {\n      ...UltraFeedPost\n    }\n    comments {\n      ...UltraFeedComment\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment FeedSpotlightFragment on FeedSpotlightItem {\n    _id\n    spotlight {\n      ...SpotlightDisplay\n    }\n    post {\n      ...UltraFeedPost\n    }\n    spotlightMetaInfo {\n      sources\n      servedEventId\n      rankingMetadata\n    }\n  }\n"): Documents["\n  fragment FeedSpotlightFragment on FeedSpotlightItem {\n    _id\n    spotlight {\n      ...SpotlightDisplay\n    }\n    post {\n      ...UltraFeedPost\n    }\n    spotlightMetaInfo {\n      sources\n      servedEventId\n      rankingMetadata\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment FeedSubscriptionSuggestionsFragment on FeedSubscriptionSuggestions {\n    _id\n    suggestedUsers {\n      ...UsersMinimumInfo\n    }\n  }\n"): Documents["\n  fragment FeedSubscriptionSuggestionsFragment on FeedSubscriptionSuggestions {\n    _id\n    suggestedUsers {\n      ...UsersMinimumInfo\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  fragment FeedMarkerFragment on FeedMarker {\n    _id\n    markerType\n    timestamp\n  }\n"): Documents["\n  fragment FeedMarkerFragment on FeedMarker {\n    _id\n    markerType\n    timestamp\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostsForAutocompleteQuery($input: MultiPostInput) {\n    posts(input: $input) {\n      results {\n        ...PostsForAutocomplete\n      }\n    }\n  }\n"): Documents["\n  query multiPostsForAutocompleteQuery($input: MultiPostInput) {\n    posts(input: $input) {\n      results {\n        ...PostsForAutocomplete\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentsForAutocompleteQuery($input: MultiCommentInput) {\n    comments(input: $input) {\n      results {\n        ...CommentsForAutocomplete\n      }\n    }\n  }\n"): Documents["\n  query multiCommentsForAutocompleteQuery($input: MultiCommentInput) {\n    comments(input: $input) {\n      results {\n        ...CommentsForAutocomplete\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiCommentsForAutocompleteWithParentsQuery($input: MultiCommentInput) {\n    comments(input: $input) {\n      results {\n        ...CommentsForAutocompleteWithParents\n      }\n    }\n  }\n"): Documents["\n  query multiCommentsForAutocompleteWithParentsQuery($input: MultiCommentInput) {\n    comments(input: $input) {\n      results {\n        ...CommentsForAutocompleteWithParents\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query AiDigestEmailPosts($postIds: [String!]) {\n    posts(\n      selector: { default: { exactPostIds: $postIds } }\n      limit: 20\n      enableTotal: false\n    ) {\n      results {\n        ...AiDigestEmailPost\n      }\n    }\n  }\n\n"): Documents["\n  query AiDigestEmailPosts($postIds: [String!]) {\n    posts(\n      selector: { default: { exactPostIds: $postIds } }\n      limit: 20\n      enableTotal: false\n    ) {\n      results {\n        ...AiDigestEmailPost\n      }\n    }\n  }\n\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query AiDigestEmailComments($commentIds: [String!]) {\n    comments(\n      selector: { default: { commentIds: $commentIds } }\n      limit: 20\n      enableTotal: false\n    ) {\n      results {\n        ...AiDigestEmailComment\n      }\n    }\n  }\n\n"): Documents["\n  query AiDigestEmailComments($commentIds: [String!]) {\n    comments(\n      selector: { default: { commentIds: $commentIds } }\n      limit: 20\n      enableTotal: false\n    ) {\n      results {\n        ...AiDigestEmailComment\n      }\n    }\n  }\n\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query EmailComment2($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentsListWithParentMetadata\n      }\n    }\n  }\n"): Documents["\n  query EmailComment2($documentId: String) {\n    comment(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...CommentsListWithParentMetadata\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query EmailComment1($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagPreviewFragment\n      }\n    }\n  }\n"): Documents["\n  query EmailComment1($documentId: String) {\n    tag(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...TagPreviewFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query EmailComment($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n"): Documents["\n  query EmailComment($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsList\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n    query EmailFooterRecommendationsQuery($count: Int, $algorithm: JSON) {\n      Recommendations(count: $count, algorithm: $algorithm) {\n        ...PostsListWithVotesAndSequence\n      }\n    }\n  "): Documents["\n    query EmailFooterRecommendationsQuery($count: Int, $algorithm: JSON) {\n      Recommendations(count: $count, algorithm: $algorithm) {\n        ...PostsListWithVotesAndSequence\n      }\n    }\n  "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query EmailUsernameByID($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"): Documents["\n  query EmailUsernameByID($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query EventUpdatedEmail($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsBase\n      }\n    }\n  }\n"): Documents["\n  query EventUpdatedEmail($documentId: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsBase\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query NewDialogueMessagesEmail1($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"): Documents["\n  query NewDialogueMessagesEmail1($documentId: String) {\n    user(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...UsersMinimumInfo\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query NewDialogueMessagesEmail($documentId: String, $version: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsRevision\n      }\n    }\n  }\n"): Documents["\n  query NewDialogueMessagesEmail($documentId: String, $version: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsRevision\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostNominatedEmail($documentId: String, $version: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsRevision\n      }\n    }\n  }\n"): Documents["\n  query PostNominatedEmail($documentId: String, $version: String) {\n    post(input: { selector: { documentId: $documentId } }) {\n      result {\n        ...PostsRevision\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostPostsEmailQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean, $version: String) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsRevision\n        ...PostPodcastEpisode\n      }\n      totalCount\n    }\n  }\n"): Documents["\n  query multiPostPostsEmailQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean, $version: String) {\n    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {\n      results {\n        ...PostsRevision\n        ...PostPodcastEpisode\n      }\n      totalCount\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query PostMetadata($postId: String) {\n    post(selector: { _id: $postId }) {\n      result {\n        _id\n        title\n        slug\n        isEvent\n        groupId\n        canonicalSource\n        socialPreviewData {\n          _id\n          imageUrl\n          text\n        }\n        customHighlight {\n          plaintextDescription\n        }\n        contentsExcerpt {\n          _id\n          plaintextDescription\n        }\n        user {\n          _id\n          displayName\n        }\n        coauthors {\n          _id\n          displayName\n        }\n        coauthorUserIds\n        shortform\n        noIndex\n        rejected\n        baseScore\n        createdAt\n      }\n    }\n  }\n"): Documents["\n  query PostMetadata($postId: String) {\n    post(selector: { _id: $postId }) {\n      result {\n        _id\n        title\n        slug\n        isEvent\n        groupId\n        canonicalSource\n        socialPreviewData {\n          _id\n          imageUrl\n          text\n        }\n        customHighlight {\n          plaintextDescription\n        }\n        contentsExcerpt {\n          _id\n          plaintextDescription\n        }\n        user {\n          _id\n          displayName\n        }\n        coauthors {\n          _id\n          displayName\n        }\n        coauthorUserIds\n        shortform\n        noIndex\n        rejected\n        baseScore\n        createdAt\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query SequenceMetadata($sequenceId: String) {\n    sequence(selector: { _id: $sequenceId }) {\n      result {\n        _id\n        title\n        bannerImageId\n        gridImageId\n        noindex\n        contents {\n          plaintextDescription\n        }\n      }\n    }\n  }\n"): Documents["\n  query SequenceMetadata($sequenceId: String) {\n    sequence(selector: { _id: $sequenceId }) {\n      result {\n        _id\n        title\n        bannerImageId\n        gridImageId\n        noindex\n        contents {\n          plaintextDescription\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query CommentPermalinkMetadata($commentId: String) {\n    comment(selector: { _id: $commentId }) {\n      result {\n        _id\n        postId\n        user {\n          displayName\n        }\n        contents {\n          plaintextMainText\n        }\n        deleted\n      }\n    }\n  }\n"): Documents["\n  query CommentPermalinkMetadata($commentId: String) {\n    comment(selector: { _id: $commentId }) {\n      result {\n        _id\n        postId\n        user {\n          displayName\n        }\n        contents {\n          plaintextMainText\n        }\n        deleted\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query TagMetadata($tagSlug: String) {\n    tags(selector: { tagBySlug: { slug: $tagSlug } }) {\n      results {\n        _id\n        name\n        slug\n        noindex\n        description {\n          _id\n          plaintextDescription\n        }\n      }\n    }\n  }\n"): Documents["\n  query TagMetadata($tagSlug: String) {\n    tags(selector: { tagBySlug: { slug: $tagSlug } }) {\n      results {\n        _id\n        name\n        slug\n        noindex\n        description {\n          _id\n          plaintextDescription\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query UserMetadata($slug: String) {\n    users(selector: { usersProfile: { slug: $slug } }) {\n      results {\n        _id\n        displayName\n        username\n        slug\n        profileImageId\n        postCount\n        commentCount\n        karma\n        noindex\n      }\n    }\n  }\n"): Documents["\n  query UserMetadata($slug: String) {\n    users(selector: { usersProfile: { slug: $slug } }) {\n      results {\n        _id\n        displayName\n        username\n        slug\n        profileImageId\n        postCount\n        commentCount\n        karma\n        noindex\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query singleDraftPostForLLMQuery($input: SinglePostInput, $version: String) {\n    post(input: $input) {\n      result {\n        ...PostsEditQueryFragment\n      }\n    }\n  }\n"): Documents["\n  query singleDraftPostForLLMQuery($input: SinglePostInput, $version: String) {\n    post(input: $input) {\n      result {\n        ...PostsEditQueryFragment\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query singlePublishedPostForLLMQuery($input: SinglePostInput) {\n    post(input: $input) {\n      result {\n        ...PostsPage\n      }\n    }\n  }\n"): Documents["\n  query singlePublishedPostForLLMQuery($input: SinglePostInput) {\n    post(input: $input) {\n      result {\n        ...PostsPage\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query multiPostsForLLMQuery($input: MultiPostInput) {\n    posts(input: $input) {\n      results {\n        ...PostsPage\n      }\n    }\n  }\n"): Documents["\n  query multiPostsForLLMQuery($input: MultiPostInput) {\n    posts(input: $input) {\n      results {\n        ...PostsPage\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n      query GetReviewWinners {\n        GetAllReviewWinners {\n          ...PostsTopItemInfo\n        }\n      }\n    "): Documents["\n      query GetReviewWinners {\n        GetAllReviewWinners {\n          ...PostsTopItemInfo\n        }\n      }\n    "];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query postWithMarkdownForCoverImage($input: SinglePostInput) {\n    post(input: $input) {\n      result {\n        _id\n        title\n        contents {\n          markdown\n        }\n      }\n    }\n  }\n"): Documents["\n  query postWithMarkdownForCoverImage($input: SinglePostInput) {\n    post(input: $input) {\n      result {\n        _id\n        title\n        contents {\n          markdown\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query postsWithMarkdownForCoverImage($input: MultiPostInput) {\n    posts(input: $input) {\n      results {\n        _id\n        title\n        contents {\n          markdown\n        }\n      }\n    }\n  }\n"): Documents["\n  query postsWithMarkdownForCoverImage($input: MultiPostInput) {\n    posts(input: $input) {\n      results {\n        _id\n        title\n        contents {\n          markdown\n        }\n      }\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query DisplaySpotlightQuery {\n    currentSpotlight {\n      ...SpotlightDisplay\n    }\n  }\n"): Documents["\n  query DisplaySpotlightQuery {\n    currentSpotlight {\n      ...SpotlightDisplay\n    }\n  }\n"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "\n  query CommentsForEmbeddings($selector: CommentSelector) {\n    comments(selector: $selector) {\n      results {\n        _id\n        postedAt\n        contents {\n          _id\n          html\n        }\n        user {\n          _id\n          displayName\n          username\n          fullName\n        }\n        post {\n          _id\n          title\n        }\n      }\n    }\n  }\n"): Documents["\n  query CommentsForEmbeddings($selector: CommentSelector) {\n    comments(selector: $selector) {\n      results {\n        _id\n        postedAt\n        contents {\n          _id\n          html\n        }\n        user {\n          _id\n          displayName\n          username\n          fullName\n        }\n        post {\n          _id\n          title\n        }\n      }\n    }\n  }\n"];

export function gql(source: string) {
  return getGqlDocument(source, fragmentSources);
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;