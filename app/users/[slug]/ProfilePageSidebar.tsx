import { useForumType } from '@/components/hooks/useForumType';
import React, { useState, Suspense } from "react";
import { defineStyles, useStyles } from "@/components/hooks/useStyles";
import { PROFILE_PAGE_READ_MORE_LINK_CLASSES } from "./profileStyles";
import { useCurrentUser } from "@/components/common/withUser";
import { getCollapsedBioHtml } from "./userProfilePageUtil";
import UsersNameWithModal from "@/components/ultraFeed/UsersNameWithModal";
import UserNotifyDropdown from "@/components/notifications/UserNotifyDropdown";
import NewConversationButton from "@/components/messaging/NewConversationButton";
import UserMetaInfo from "@/components/users/UserMetaInfo";
import classNames from "classnames";
import ContentStyles from "@/components/common/ContentStyles";
import { ContentItemBody } from "@/components/contents/ContentItemBody";
import ProfileDiamondSections from "./ProfileDiamondSections";
import { userGetDisplayName } from "@/lib/collections/users/helpers";

const profilePageSidebarUnsharedStyles = defineStyles("ProfilePageSidebarUnshared", (theme: ThemeType) => ({
  sidebarAuthorBioContent: {
    // Normalize typography across all rendered block types in bio HTML.
    "& p, & ul, & ol, & li, & blockquote, & pre, & h1, & h2, & h3, & h4, & h5, & h6, & table, & th, & td": {
      fontFamily: "var(--lw-font-sans)",
      fontSize: 14,
      lineHeight: 1.6,
      color: theme.palette.text.dim55,
      fontWeight: 400,
    },
    "& p": {
      marginTop: 0,
      marginBottom: 12,
    },
    "& p:last-child": {
      marginBottom: 0,
    },
    "& ul, & ol": {
      marginTop: 0,
      marginBottom: 12,
      paddingLeft: 20,
    },
    "& li": {
      marginBottom: 4,
    },
    "& li:last-child": {
      marginBottom: 0,
    },
  },
}));

const SIDEBAR_AUTHOR_BIO_CLASSES = "m-0 font-sans text-[14px] leading-[1.6] font-normal text-dim55";
const SIDEBAR_SUBSCRIBE_CLASSES = "inline-block cursor-pointer text-[14px] font-normal text-primary-main hover:opacity-67";
const SIDEBAR_MORE_CLASSES = "inline-block cursor-pointer text-[14px] font-normal text-primary-main no-underline hover:opacity-67";

export function ProfilePageSidebar({user, bioNoFollow}: {
  user: UsersProfile
  bioNoFollow: boolean
}) {
  const classes = useStyles(profilePageSidebarUnsharedStyles);
  const userId = user._id;
  const currentUser = useCurrentUser();

  const [bioExpanded, setBioExpanded] = useState(false);
  const bioHtml = user?.htmlBio ?? "";
  const hasBio = !!bioHtml;
  const collapsedBioHtml = getCollapsedBioHtml(bioHtml);
  const displayBioHtml = bioExpanded ? bioHtml : collapsedBioHtml;
  const showBioExpand = !!bioHtml && collapsedBioHtml !== bioHtml;

  const isOwnProfile = !!currentUser && user && currentUser._id === user._id;
  const canSubscribeToUser = !isOwnProfile;
  const canMessageUser = !!currentUser && !isOwnProfile;

  return <aside className="sticky top-20 flex-[0_0_300px] self-start max-[631px]:hidden">
    <div className="flex items-baseline justify-between border-b border-[light-dark(rgba(140,110,70,.14),--alpha(var(--lw-color-grey-alpha)/28%))] pb-1.5">
      <h4 className="m-0 text-[12px] leading-[1.1] font-normal tracking-[0.8px] text-normal uppercase max-[631px]:hidden">
        <UsersNameWithModal
          user={user}
          className="text-inherit no-underline hover:opacity-67"
          tooltipPlacement="bottom-start"
        />
      </h4>
      <div className="flex items-baseline gap-2 text-[12px] font-normal text-dim">
        {canSubscribeToUser && <UserNotifyDropdown
          user={user}
          popperPlacement="bottom-start"
          className={SIDEBAR_SUBSCRIBE_CLASSES}
        />}
        {canMessageUser && <NewConversationButton user={user} currentUser={currentUser}>
          <a className={SIDEBAR_MORE_CLASSES}>Message</a>
        </NewConversationButton>}
      </div>
    </div>

    <div className="mt-2">
      {!hasBio && <div className="text-dim [&>div]:flex-wrap [&>div]:gap-x-0 [&>div]:gap-y-1 [&>div>div]:mr-3.5!">
        <UserMetaInfo user={user} hidePostCount hideCommentCount omegaAlignment="inline" />
      </div>}

      {hasBio && <>
        <div className={classNames(
          "overflow-hidden transition-[max-height] ease-standard",
          bioExpanded ? "max-h-[2000px] duration-600" : "max-h-[400px] duration-500",
        )}>
          <ContentStyles contentType="post" className={classes.sidebarAuthorBioContent}>
            <ContentItemBody
              className={SIDEBAR_AUTHOR_BIO_CLASSES}
              dangerouslySetInnerHTML={{ __html: displayBioHtml }}
              nofollow={bioNoFollow}
            />
          </ContentStyles>
        </div>
        {showBioExpand && (
          <div className="mt-[5px] text-left">
            <a 
              href="#" 
              className={PROFILE_PAGE_READ_MORE_LINK_CLASSES}
              onClick={(e) => {
                e.preventDefault();
                setBioExpanded(!bioExpanded);
              }}
            >
              {bioExpanded ? "See less" : "See more"}
            </a>
          </div>
        )}
      </>}
    </div>
    <Suspense>
      <ProfileDiamondSections
        key={userId}
        userId={userId}
      />
    </Suspense>
  </aside>
}

export function ProfilePageMobileBio({user, bioNoFollow}: {
  user: UsersProfile,
  bioNoFollow: boolean
}) {
  const { forumType } = useForumType();
  const classes = useStyles(profilePageSidebarUnsharedStyles);
  const currentUser = useCurrentUser();

  const [bioExpanded, setBioExpanded] = useState(false);
  const bioHtml = user?.htmlBio ?? "";
  const collapsedBioHtml = getCollapsedBioHtml(bioHtml);
  const displayBioHtml = bioExpanded ? bioHtml : collapsedBioHtml;
  const showBioExpand = !!bioHtml && collapsedBioHtml !== bioHtml;

  const isOwnProfile = !!currentUser && user && currentUser._id === user._id;
  const canSubscribeToUser = !isOwnProfile;
  const canMessageUser = !!currentUser && !isOwnProfile;

  if (!bioHtml && !user) return null;

  return <div className="mx-0 mt-0 mb-[30px] hidden border-b border-[light-dark(rgba(140,110,70,.14),--alpha(var(--lw-color-grey-alpha)/28%))] px-0 py-[30px] max-[631px]:block">
    <div className="mb-2.5 flex items-baseline justify-between gap-3">
      <h4 className="m-0 text-[13px] font-normal tracking-[0.8px] text-normal uppercase">{userGetDisplayName(user, forumType)}</h4>
      <div className="m-0 flex items-center gap-3">
        {canSubscribeToUser ? (
          <UserNotifyDropdown
            user={user}
            popperPlacement="bottom-start"
            className={SIDEBAR_SUBSCRIBE_CLASSES}
          />
        ) : (
          <span className={SIDEBAR_SUBSCRIBE_CLASSES}>Subscribe</span>
        )}
        {canMessageUser ? (
          <NewConversationButton user={user} currentUser={currentUser}>
            <a className={SIDEBAR_MORE_CLASSES}>Message</a>
          </NewConversationButton>
        ) : (
          <span className={SIDEBAR_MORE_CLASSES}>Message</span>
        )}
      </div>
    </div>
    {bioHtml && <ContentStyles contentType="post" className={classes.sidebarAuthorBioContent}>
      <ContentItemBody
        className={SIDEBAR_AUTHOR_BIO_CLASSES}
        dangerouslySetInnerHTML={{ __html: displayBioHtml }}
        nofollow={bioNoFollow}
      />
    </ContentStyles>}
    {showBioExpand && <div className="mt-3 text-left">
      <a
        href="#"
        className={PROFILE_PAGE_READ_MORE_LINK_CLASSES}
        onClick={(e) => {
          e.preventDefault();
          setBioExpanded(!bioExpanded);
        }}
      >
        {bioExpanded ? "See less" : "See more"}
      </a>
    </div>}
    {user && <div className="mt-3 text-dim [&>div]:flex-wrap [&>div]:gap-x-0 [&>div]:gap-y-1 [&>div>div]:mr-3.5!">
      <UserMetaInfo user={user} />
    </div>}
  </div>
}