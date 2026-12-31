import { useForumType } from '@/components/hooks/useForumType';
import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import { userHasSubscribeTabFeed } from '@/lib/betas';
import { useCurrentUser } from '../common/withUser';
import ContentStyles, { useCommentBodyClassName } from "../common/ContentStyles";
import SmallPostRow from "../posts/SmallPostRow";
import FollowUserButton from "./FollowUserButton";
import UserMetaInfo from "./UserMetaInfo";
import { useRecentPostsByUser } from "./useRecentPostsByUser";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import { userGetProfileUrl } from '@/lib/collections/users/helpers';
import { Link } from '@/lib/reactRouterWrapper';

const UserTooltipProfileQuery = gql(`
  query userTooltipProfileQuery($documentId: String) {
    user(input: { selector: { documentId: $documentId } }) {
      result {
        _id
        voteReceivedCount
        htmlBio
      }
    }
  }
`);

const BIO_MAX_HEIGHT = 200;

export const LWUserTooltipContent = ({hideFollowButton=false, user}: {
  hideFollowButton?: boolean,
  user: UsersMinimumInfo,
}) => {
  const { forumType } = useForumType();
  const commentBodyClassName = useCommentBodyClassName();
  const currentUser = useCurrentUser();

  const { displayName } = user;

  const { data: profileData } = useQuery(UserTooltipProfileQuery, {
    variables: { documentId: user._id },
  });
  const profile = profileData?.user?.result;
  const enrichedUser = profile
    ? { ...user, voteReceivedCount: profile.voteReceivedCount }
    : user;
  const htmlBio = profile?.htmlBio ?? user.htmlBioExcerpt;

  const bioId = useId();
  const bioRef = useRef<HTMLDivElement>(null);
  const [bioExpanded, setBioExpanded] = useState(false);
  const [bioNeedsExpansion, setBioNeedsExpansion] = useState(false);

  useLayoutEffect(() => {
    const bio = bioRef.current;
    if (!bio) return;

    const measureBio = () => {
      setBioNeedsExpansion(bio.getBoundingClientRect().height > BIO_MAX_HEIGHT);
    };
    measureBio();
    const observer = new ResizeObserver(measureBio);
    observer.observe(bio);
    return () => observer.disconnect();
  }, [htmlBio]);

  const { posts, loading } = useRecentPostsByUser({ userId: user._id, limit: 3 });
  // postCount only counts owned, approved, non-draft, non-rejected posts.
  // userPosts includes coauthors and has different visibility filters, so this
  // is an estimate, particularly for users with fewer than three visible posts.
  const placeholderPostCount = Math.min(3, Math.max(0, user.postCount));
  const showPosts = posts ? posts.some(post => !!post) : loading && placeholderPostCount > 0;

  return (
    <div className={classNames(
      "LWUserTooltipContent-root flex w-[350px] max-w-none flex-col overflow-y-auto bg-panel-default p-4 type-post text-[14px] leading-[19.5px] font-[450] text-primary shadow-lw-tag-hover-over *:shrink-0",
      // Allow room for the tooltip's padding and a gap at the viewport edges.
      "max-h-[calc(100vh_-_64px)]",
    )}>
      <div className="flex max-w-[400px] flex-col">
        <div className="mt-1 text-[1.7rem] font-normal text-grey-A400">
          <Link to={userGetProfileUrl(user)}>{displayName}</Link>
        </div>
        <div className="mt-2 flex flex-row flex-wrap items-center justify-between gap-1 text-[1.1rem] text-grey-600">
          <UserMetaInfo user={enrichedUser} className="min-w-0 flex-wrap gap-y-1" />
          {!hideFollowButton && userHasSubscribeTabFeed(currentUser, forumType) && <FollowUserButton user={user} />}
        </div>
      </div>

      {htmlBio && <div className="mt-2 leading-[1.3rem]">
        <div id={bioId} className={classNames(!bioExpanded && "max-h-[200px] overflow-hidden")}>
          <ContentStyles contentType='postHighlight'>
            <div ref={bioRef} className={classNames("mt-0 flow-root", commentBodyClassName)} dangerouslySetInnerHTML={{__html: htmlBio}} />
          </ContentStyles>
        </div>
        {bioNeedsExpansion && <button
          type="button"
          className="mt-1 block cursor-pointer border-none bg-transparent p-0 type-comment text-[13px] text-dim hover:text-primary"
          aria-expanded={bioExpanded}
          aria-controls={bioId}
          onClick={() => setBioExpanded(!bioExpanded)}
        >
          {bioExpanded ? "Show less" : "Show more"}
        </button>}
      </div>}
      {showPosts && <div className="mt-2 overflow-hidden border-t border-grey-alpha/8 pt-2">
        {posts ? posts.map((post) => post && <SmallPostRow key={post._id} post={post} />
        ) : Array.from({length: placeholderPostCount}, (_, index) =>
          <div key={index} className={classNames(
            "flex items-center before:h-3.5 before:w-full before:animate-[postPlaceholderPulse_1.8s_ease-in-out_infinite] before:rounded-sm before:bg-grey-alpha/8 motion-reduce:before:animate-none",
            // Match SmallPostRow's line height and its 2px top/bottom margins.
            "h-[calc(19.8px_+_4px)]",
          )} aria-hidden="true" />
        )}
      </div>}
    </div>
);
}

export default LWUserTooltipContent;
