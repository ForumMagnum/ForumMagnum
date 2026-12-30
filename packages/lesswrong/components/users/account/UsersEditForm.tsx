import { useMessages } from '@/components/common/withMessages';
import React, { useCallback } from 'react';
import { EditableUser, getUserEmail, userCanEditUser, userCanSeeAdminSettingsTab } from '@/lib/collections/users/helpers';
import { useCurrentUser } from '@/components/common/withUser';
import { useMutation } from '@apollo/client/react';
import { useQuery } from "@/lib/crud/useQuery"
import classNames from 'classnames';
import Loading from "../../vulcan-core/Loading";
import ErrorAccessDenied from "../../common/ErrorAccessDenied";
import { gql } from "@/lib/generated/gql-codegen";
import { toEditableUser, useAutoSavedUserSettings } from './useAutoSavedUserSettings';
import type { SettingsTabId } from './settingsTabTypes';
import AccountSettingsTab from './AccountSettingsTab';
import ProfileSettingsTab from './ProfileSettingsTab';
import PreferencesSettingsTab from './PreferencesSettingsTab';
import NotificationsSettingsTab from './NotificationsSettingsTab';
import ModerationSettingsTab from './ModerationSettingsTab';
import AdminSettingsTab from './AdminSettingsTab';

const GetUserBySlugQuery = gql(`
  query UsersEditFormGetUserBySlug($slug: String!) {
    GetUserBySlug(slug: $slug) {
      ...UsersEdit
    }
  }
`);

const FIELD_TO_TAB: Record<string, SettingsTabId> = {
  displayName: 'account',
  email: 'account',
  deleted: 'account',
  pinnedPostIds: 'profile',
  hideProfileTopPosts: 'profile',
  biography: 'profile',
  fullName: 'profile',
  narrationVoiceId: 'profile',
  narrationNamePronunciation: 'profile',
  commentSorting: 'preferences',
  sortDraftsBy: 'preferences',
  hideFrontpageMap: 'preferences',
  hideFrontpageBook2020Ad: 'preferences',
  noKibitz: 'preferences',
  beta: 'preferences',
  hideIntercom: 'preferences',
  hailboxOptIn: 'preferences',
  markDownPostEditor: 'preferences',
  hideElicitPredictions: 'preferences',
  hideAFNonMemberInitialWarning: 'preferences',
  noSingleLineComments: 'preferences',
  noCollapseCommentsPosts: 'preferences',
  noCollapseCommentsFrontpage: 'preferences',
  justifiedText: 'preferences',
  hideCommunitySection: 'preferences',
  showCommunityInRecentDiscussion: 'preferences',
  postGlossariesPinned: 'preferences',
  googleLocation: 'preferences',
  mapLocation: 'preferences',
  hideFromPeopleDirectory: 'preferences',
  auto_subscribe_to_my_posts: 'notifications',
  auto_subscribe_to_my_comments: 'notifications',
  autoSubscribeAsOrganizer: 'notifications',
  notificationCommentsOnSubscribedPost: 'notifications',
  notificationShortformContent: 'notifications',
  notificationRepliesToMyComments: 'notifications',
  commentNotificationFilter: 'notifications',
  notificationRepliesToSubscribedComments: 'notifications',
  notificationSubscribedUserPost: 'notifications',
  notificationSubscribedUserComment: 'notifications',
  notificationPostsInGroups: 'notifications',
  notificationSubscribedTagPost: 'notifications',
  notificationSubscribedSequencePost: 'notifications',
  notificationPrivateMessage: 'notifications',
  notificationSharedWithMe: 'notifications',
  notificationAlignmentSubmissionApproved: 'notifications',
  notificationEventInRadius: 'notifications',
  notificationRSVPs: 'notifications',
  notificationGroupAdministration: 'notifications',
  notificationCommentsOnDraft: 'notifications',
  notificationSubforumUnread: 'notifications',
  notificationNewMention: 'notifications',
  notificationTypoSuggestions: 'notifications',
  notificationDialogueMessages: 'notifications',
  notificationPublishedDialogueMessages: 'notifications',
  notificationAddedAsCoauthor: 'notifications',
  karmaChangeNotifierSettings: 'notifications',
  whenConfirmationEmailSent: 'notifications',
  emailSubscribedToCurated: 'notifications',
  unsubscribeFromAll: 'notifications',
  moderationGuidelines: 'moderation',
  moderationStyle: 'moderation',
  moderatorAssistance: 'moderation',
  collapseModerationGuidelines: 'moderation',
  bannedUserIds: 'moderation',
  bannedPersonalUserIds: 'moderation',
  previousDisplayName: 'admin',
  slug: 'admin',
  twitterProfileURLAdmin: 'admin',
  noindex: 'admin',
  sunshineFlagged: 'admin',
  needsReview: 'admin',
  sunshineSnoozed: 'admin',
  snoozedUntilContentCount: 'admin',
  reviewedByUserId: 'admin',
  reviewedAt: 'admin',
  shortformFeedId: 'admin',
  viewUnreviewedComments: 'admin',
  defaultToCKEditor: 'admin',
  signUpReCaptchaRating: 'admin',
  abTestKey: 'admin',
  hideSunshineSidebar: 'admin',
  postingDisabled: 'admin',
  allCommentingDisabled: 'admin',
  commentingOnOtherUsersDisabled: 'admin',
  conversationsDisabled: 'admin',
  nullifyVotes: 'admin',
  deleteContent: 'admin',
  banned: 'admin',
  paymentEmail: 'admin',
  paymentInfo: 'admin',
  isAdmin: 'admin',
  groups: 'admin',
};

export function getSettingsTabForField(fieldName: string | null | undefined): SettingsTabId | null {
  if (!fieldName) return null;
  return FIELD_TO_TAB[fieldName] ?? null;
}

const UsersSettingsForm = ({
  initialData,
  currentUser,
  isCurrentUser,
  requestPasswordReset,
  accountManagement,
  activeTab,
  refetchUser,
}: {
  initialData: EditableUser;
  currentUser: UsersCurrent;
  isCurrentUser: boolean;
  requestPasswordReset: () => void;
  accountManagement: React.ReactNode | null;
  activeTab: SettingsTabId;
  refetchUser: () => Promise<UsersEdit | null | undefined>;
}) => {
  const { settings, updateSettings, bind, saveStatus } = useAutoSavedUserSettings(initialData, refetchUser);

  const showAdminTab = userCanSeeAdminSettingsTab(currentUser);

  const tabProps = {
    settings,
    updateSettings,
    bind,
    currentUser,
    isCurrentUser,
    fieldWrapperClass: "my-3.5",
  };

  return (
    <div>
      <div className={classNames(
        "pointer-events-none fixed bottom-6 left-1/2 z-intercom-button -translate-x-1/2 rounded-[16px] border border-grey-alpha/15 bg-panel-default px-3.5 py-1.5 text-[13px] text-grey-700 shadow-ea-card transition-opacity duration-200",
        saveStatus === 'idle' ? "opacity-0" : "opacity-100",
      )}>
        {saveStatus === 'saving' ? 'Saving…' : 'Saved'}
      </div>

      <div className={activeTab === 'account' ? "block" : "hidden"}>
        <AccountSettingsTab
          {...tabProps}
          requestPasswordReset={requestPasswordReset}
          accountManagement={accountManagement}
        />
      </div>

      <div className={activeTab === 'profile' ? "block" : "hidden"}>
        <ProfileSettingsTab {...tabProps} />
      </div>

      <div className={activeTab === 'preferences' ? "block" : "hidden"}>
        <PreferencesSettingsTab {...tabProps} />
      </div>

      <div className={activeTab === 'notifications' ? "block" : "hidden"}>
        <NotificationsSettingsTab {...tabProps} />
      </div>

      <div className={activeTab === 'moderation' ? "block" : "hidden"}>
        <ModerationSettingsTab {...tabProps} />
      </div>

      {showAdminTab && (
        <div className={activeTab === 'admin' ? "block" : "hidden"}>
          <AdminSettingsTab {...tabProps} />
        </div>
      )}
    </div>
  );
};

const UsersEditForm = ({ terms, accountManagement, activeSettingsTab }: {
  terms: { slug: string },
  accountManagement?: React.ReactNode | null,
  activeSettingsTab: SettingsTabId,
}) => {
  const currentUser = useCurrentUser();
  const { flash } = useMessages();
  const [mutate] = useMutation(gql(`
    mutation resetPassword($email: String) {
      resetPassword(email: $email)
    }
  `), { errorPolicy: 'all' })
  const userHasEditAccess = userCanEditUser(currentUser, terms);

  const { data: userBySlugData, loading: loadingUser, refetch } = useQuery(GetUserBySlugQuery, {
    variables: { slug: terms.slug },
    skip: !userHasEditAccess,
  });

  const userBySlug = userBySlugData?.GetUserBySlug;

  const refetchUser = useCallback(async () => {
    const { data } = await refetch();
    return data?.GetUserBySlug;
  }, [refetch]);

  if (!userHasEditAccess || !currentUser) {
    return <ErrorAccessDenied />;
  }
  const isCurrentUser = (terms.slug === currentUser?.slug)

  const requestPasswordReset = async () => {
    const { data } = await mutate({ variables: { email: getUserEmail(currentUser) } })
    if (!data?.resetPassword) {
      flash({ messageString: "Password reset may have failed.  Try it and see; ping us on Intercom if you can't get it working." });
      return;
    }
    flash(data?.resetPassword)
  }

  return (
    <div>
      {loadingUser && !userBySlug && <Loading />}
      {userBySlug && (
        <UsersSettingsForm
          // Keyed so that navigating between different users' settings pages
          // fully resets local settings state, drafts, and the save queue
          key={userBySlug._id}
          initialData={toEditableUser(userBySlug)}
          currentUser={currentUser}
          isCurrentUser={isCurrentUser}
          requestPasswordReset={requestPasswordReset}
          accountManagement={accountManagement ?? null}
          activeTab={activeSettingsTab}
          refetchUser={refetchUser}
        />
      )}
    </div>
  );
};

export default UsersEditForm;
