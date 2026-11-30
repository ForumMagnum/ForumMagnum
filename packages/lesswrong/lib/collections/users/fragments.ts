import { gql } from "@/lib/generated/gql-codegen";

/**
 * Fragment for every user loaded, including authors of posts/comments, etc.
 * A typical pageload will include a lot of these, so try to keep fields on
 * this fragment to a minimum. Includes information that will appear in a
 * hover-preview f the user.
 */
export const UsersMinimumInfo = gql(`
  fragment UsersMinimumInfo on User {
    _id
    slug
    createdAt
    username
    displayName
    profileImageId
    karma
    afKarma
    deleted
    isAdmin
    htmlBio
    postCount
    commentCount
    sequenceCount
    afPostCount
    afCommentCount
    tagRevisionCount
    reviewedByUserId
  }
`)

/**
 * Fragment for a user on their user-profile page.
 */
export const UsersProfile = gql(`
  fragment UsersProfile on User {
    ...UsersMinimumInfo
    coauthoredPostCount
    fullName
    previousDisplayName
    oldSlugs
    groups
    biography {
      ...RevisionDisplay
    }
    organizerOfGroupIds
    website
    linkedinProfileURL
    facebookProfileURL
    blueskyProfileURL
    twitterProfileURL
    githubProfileURL
    afSequenceCount
    afSequenceDraftCount
    sequenceDraftCount
    moderationStyle
    moderationGuidelines {
      ...RevisionDisplay
    }
    bannedUserIds
    location
    googleLocation
    mapLocation
    mapLocationSet
    mapMarkerText
    htmlMapMarkerText
    mongoLocation
    shortformFeedId
    petrovPressedButtonDate
    petrovOptOut
    sortDraftsBy
    email
    emails
    banned
    deleteContent
    noindex
    paymentEmail
    paymentInfo
    postingDisabled
    allCommentingDisabled
    commentingOnOtherUsersDisabled
    conversationsDisabled
    pinnedPostIds
    hideProfileTopPosts
    voteReceivedCount
  }
`)

/**
 * Fragment for the logged-in current user. This is the first thing loaded on
 * every pageload; it should avoid using any fields that cause database
 * queries or would otherwise be slow. Consider instead putting fields in
 * UsersProfile or UsersEdit instead.
 */
export const UsersCurrent = gql(`
  fragment UsersCurrent on User {
    ...UsersMinimumInfo
    oldSlugs
    groups
    organizerOfGroupIds
    moderationStyle
    moderationGuidelines {
      ...RevisionDisplay
    }
    bannedUserIds
    location
    googleLocation
    mapLocation
    mapLocationSet
    mapMarkerText
    mongoLocation
    shortformFeedId
    sortDraftsBy
    email
    emails
    banned
    deleteContent
    paymentEmail
    paymentInfo
    postingDisabled
    allCommentingDisabled
    commentingOnOtherUsersDisabled
    conversationsDisabled

    usernameUnset
    taggingDashboardCollapsed

    beta
    acceptedTos
    pageUrl
    isReviewed
    nullifyVotes
    hideIntercom
    hailboxOptIn
    hideNavigationSidebar
    hideCommunitySection
    hasContinueReading
    expandedFrontpageSections {
      community
      recommendations
      quickTakes
      quickTakesCommunity
      popularComments
    }
    currentFrontpageFilter
    frontpageSelectedTab
    frontpageFilterSettings
    ultraFeedSettings
    hideFrontpageFilterSettingsDesktop
    allPostsTimeframe
    allPostsSorting
    allPostsFilter
    allPostsShowLowKarma
    allPostsIncludeEvents
    allPostsOpenSettings
    draftsListSorting
    draftsListShowArchived
    draftsListShowShared
    lastNotificationsCheck
    hideCommentNotificationFilterSuggestion
    bannedUserIds
    bannedPersonalUserIds
    moderationStyle
    noKibitz
    showHideKarmaOption
    markDownPostEditor
    hideElicitPredictions
    hideAFNonMemberInitialWarning
    commentSorting
    location
    googleLocation
    mongoLocation
    mapLocation
    mapLocationSet
    mapMarkerText
    htmlMapMarkerText
    nearbyEventsNotifications
    nearbyEventsNotificationsLocation
    nearbyEventsNotificationsRadius
    nearbyPeopleNotificationThreshold
    hideFrontpageMap
    emailSubscribedToCurated
    emailSubscribedToAiDigest
    unsubscribeFromAll
    whenConfirmationEmailSent
    hideSubscribePoke
    hideMeetupsPoke
    hideHomeRHS
    noCollapseCommentsFrontpage
    noCollapseCommentsPosts
    noSingleLineComments
    showCommunityInRecentDiscussion
    karmaChangeNotifierSettings
    karmaChangeLastOpened
    shortformFeedId
    viewUnreviewedComments
    recommendationSettings
    theme

    hasAnyBookmarks

    hiddenPostsMetadata {
      postId
    }

    auto_subscribe_to_my_posts
    auto_subscribe_to_my_comments
    autoSubscribeAsOrganizer
    noExpandUnreadCommentsReview
    hideFrontpageBookAd

    abTestKey
    abTestOverrides

    sortDraftsBy
    reactPaletteStyle

    petrovPressedButtonDate
    petrovLaunchCodeDate
    petrovOptOut
    lastUsedTimezone

    acknowledgedNewUserGuidelines
    notificationSubforumUnread
    notificationRepliesToMyComments
    subforumPreferredLayout
    
    hideFrontpageBook2020Ad

    showDialoguesList
    showMyDialogues
    showMatches
    showRecommendedPartners
    hideActiveDialogueUsers

    hideSunshineSidebar
    postGlossariesPinned
    generateJargonForDrafts
    generateJargonForPublishedPosts
    claudeLinkedAt
  }
`)

export const ActiveRateLimitInfo = gql(`
  fragment ActiveRateLimitInfo on ActiveRateLimit {
    description
    rateLimitMessage
    endsAt
  }
`)

/**
 * Fragment containing rate-limit information (ie, whether the user is rate limited and when
 * they're next eligible to comment). Separated from `UsersCurrent` because figuring that out can
 * involve some DB queries that we don't want to have to finish in serial before the rest of the
 * page can start loading.
 */
export const UsersCurrentCommentRateLimit = gql(`
  fragment UsersCurrentCommentRateLimit on User {
    _id
    rateLimitNextAbleToComment(postId: $postId)
    activeCommentRateLimits(postId: $postId) {
      ...ActiveRateLimitInfo
    }
  }
`)

export const UsersCurrentPostRateLimit = gql(`
  fragment UsersCurrentPostRateLimit on User {
    _id
    rateLimitNextAbleToPost(eventForm: $eventForm)
  }
`)

export const UserKarmaChanges = gql(`
  fragment UserKarmaChanges on User {
    _id
    karmaChanges {
      totalChange
      updateFrequency
      startDate
      endDate
      nextBatchDate
      posts {
        _id
        scoreChange
        postId
        title
        slug
        addedReacts {
          reactionType
          userId
          quote
        }
        collectionName
      }
      comments {
        _id
        scoreChange
        commentId
        description
        postId
        postTitle
        postSlug
        tagSlug
        tagName
        tagCommentType
        addedReacts {
          reactionType
          userId
          quote
        }
        collectionName
      }
      tagRevisions {
        _id
        scoreChange
        tagId
        tagSlug
        tagName
        addedReacts {
          reactionType
          userId
          quote
        }
        collectionName
      }
    }
  }
`)

export const SunshineUsersList = gql(`
  fragment SunshineUsersList on User {
    ...UsersMinimumInfo
    karma
    htmlBio
    website
    createdAt
    email
    emails
    mailgunValidation {
      email
      status
      validatedAt
      httpStatus
      error
      isValid
      risk
      reason
      didYouMean
      isDisposableAddress
      isRoleAddress
      sourceUserId
    }
    commentCount
    maxCommentCount
    postCount
    maxPostCount
    shortformFeedId
    voteCount
    smallUpvoteCount
    bigUpvoteCount
    smallDownvoteCount
    bigDownvoteCount
    banned
    reviewedByUserId
    reviewedAt
    signUpReCaptchaRating
    mapLocation
    mapMarkerText
    htmlMapMarkerText
    needsReview
    sunshineNotes
    sunshineFlagged
    postingDisabled
    allCommentingDisabled
    commentingOnOtherUsersDisabled
    conversationsDisabled
    votingDisabled
    snoozedUntilContentCount
    nullifyVotes
    deleteContent
    
    moderatorActions {
      ...ModeratorActionDisplay
    }
    reviewGroup
    pendingPostCount
    pendingCommentCount
    oldestPendingContentAt
    usersContactedBeforeReview

    voteReceivedCount
    smallUpvoteReceivedCount
    bigUpvoteReceivedCount
    smallDownvoteReceivedCount
    bigDownvoteReceivedCount

    recentKarmaInfo
    lastNotificationsCheck
    
    lastRemovedFromReviewQueueAt
    rejectedContentCount
    userRateLimits {
      ...UserRateLimitDisplay
    }
  }
`)

export const UserAltAccountsFragment = gql(`
  fragment UserAltAccountsFragment on User {
    ...SunshineUsersList
    associatedClientIds {
      clientId
      firstSeenReferrer
      firstSeenLandingPage
      userIds
    }
    IPs
  }
`)

// Client-ID/alt-account info is expensive to resolve, so it is excluded from
// SunshineUsersList (which is loaded in bulk for the moderation queue) and
// fetched lazily per-user when an individual moderation profile is opened.
export const UserClientIdsInfo = gql(`
  fragment UserClientIdsInfo on User {
    _id
    slug
    associatedClientIds {
      clientId
      firstSeenReferrer
      firstSeenLandingPage
      userIds
    }
    altAccountsDetected
  }
`)

/**
 * Fragment used for the map markers on /community. This is a much-larger-than-
 * usual number of users, so keep this fragment minimal.
 */
export const UsersMapEntry = gql(`
  fragment UsersMapEntry on User {
    _id
    displayName
    username
    fullName
    slug
    mapLocationLatLng {
      lat
      lng
    }
    mapLocationSet
    htmlMapMarkerText
  }
`)


export const UsersEdit = gql(`
  fragment UsersEdit on User {
    ...UsersProfile
    ...UsersCurrent

    biography {
      ...RevisionEdit
    }
    # Moderation Guidelines editor information
    moderationGuidelines {
      ...RevisionEdit
    }

    # UI Settings
    markDownPostEditor
    hideElicitPredictions
    hideAFNonMemberInitialWarning
    hideIntercom
    hailboxOptIn
    commentSorting
    currentFrontpageFilter
    noCollapseCommentsPosts
    noCollapseCommentsFrontpage
    noSingleLineComments
    hideCommunitySection
    showCommunityInRecentDiscussion
    beta
    theme
    narrationVoiceId
    narrationNamePronunciation

    # Emails
    email
    whenConfirmationEmailSent
    emailSubscribedToCurated
    emailSubscribedToAiDigest
    unsubscribeFromAll

    # Moderation
    moderatorAssistance
    collapseModerationGuidelines
    bannedUserIds
    bannedPersonalUserIds
    noKibitz
    showHideKarmaOption

    # Ban & Purge
    nullifyVotes
    deleteContent
    banned

    # Linked OAuth providers (admin-only)
    associatedOAuthServices

    # Name
    username
    displayName
    fullName

    # Location
    mongoLocation
    googleLocation
    location
    
    # Map Location (public)
    mapLocation
    
    # Privacy settings
    hideFromPeopleDirectory

    # Admin & Review
    reviewedByUserId

    # Alignment Forum
    reviewForAlignmentForumUserId
    groups
    afApplicationText
    afSubmittedApplication

    # Karma Settings
    karmaChangeLastOpened
    karmaChangeNotifierSettings

    notificationShortformContent
    notificationCommentsOnSubscribedPost
    notificationRepliesToMyComments
    commentNotificationFilter
    notificationRepliesToSubscribedComments
    notificationSubscribedUserPost
    notificationSubscribedUserComment
    notificationSubscribedTagPost
    notificationSubscribedSequencePost
    notificationPostsInGroups
    notificationPrivateMessage
    notificationSharedWithMe
    notificationAlignmentSubmissionApproved
    notificationEventInRadius
    notificationRSVPs
    notificationCommentsOnDraft
    notificationPostsNominatedReview
    notificationGroupAdministration
    notificationSubforumUnread
    notificationNewMention
    notificationTypoSuggestions
    notificationNewDialogueChecks
    notificationYourTurnMatchForm
    notificationDialogueMessages
    notificationPublishedDialogueMessages

    hideFrontpageMap
    hideTaggingProgressBar
    hideFrontpageBookAd
    hideFrontpageBook2020Ad

    deleted
    permanentDeletionRequestedAt

    twitterProfileURLAdmin
  }
`)

export const UsersWithReviewInfo = gql(`
  fragment UsersWithReviewInfo on User {
    ...UsersMinimumInfo
    reviewVoteCount
    email
  }
`)

export const UsersProfileEdit = gql(`
  fragment UsersProfileEdit on User {
    _id
    slug
    displayName
    profileImageId
    biography {
      ...RevisionEdit
    }
    organizerOfGroupIds
    organizerOfGroups {
      ...localGroupsBase
    }
    programParticipation
    mapLocation
    website
    linkedinProfileURL
    facebookProfileURL
    blueskyProfileURL
    twitterProfileURL
    githubProfileURL
  }
`)

export const UsersCrosspostInfo = gql(`
  fragment UsersCrosspostInfo on User {
    _id
    username
    slug
    fmCrosspostUserId
  }
`)

export const SuggestAlignmentUser = gql(`
  fragment SuggestAlignmentUser on User {
    ...UsersMinimumInfo
    afKarma
    afPostCount
    afCommentCount
    reviewForAlignmentForumUserId
    groups
    afApplicationText
    afSubmittedApplication
  }
`)

/**
 * Admin-only fragment used by the account-merge UI to display candidate source
 * accounts. Includes email (admin-readable) so an admin can disambiguate
 * between similarly-named accounts.
 */
export const UsersMergeSearchResult = gql(`
  fragment UsersMergeSearchResult on User {
    ...UsersMinimumInfo
    email
    emails
    associatedOAuthServices
  }
`)
