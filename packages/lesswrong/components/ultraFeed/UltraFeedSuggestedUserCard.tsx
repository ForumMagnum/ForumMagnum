import React, { useCallback, useRef } from 'react';
import classNames from 'classnames';
import FollowUserButton from "../users/FollowUserButton";
import UserMetaInfo from "../users/UserMetaInfo";
import { userGetProfileUrl } from '../../lib/collections/users/helpers';
import ContentStyles, { useCommentBodyClassName } from "../common/ContentStyles";
import { useRecentPostsByUser } from "../users/useRecentPostsByUser";
import Loading from "../vulcan-core/Loading";
import SmallPostRow from '../posts/SmallPostRow';
import { AnalyticsContext } from '../../lib/analyticsEvents';
import { useCurrentUserId } from '../common/withUser';
import { useNavigate } from '../../lib/routeUtil';

const ROOT_CLASSES = "box-border flex h-[152px] min-h-[140px] w-full cursor-pointer flex-col overflow-hidden rounded-[8px] border border-grey-300 bg-panel-default p-4 text-[14px] leading-[19.5px] font-[450] text-primary transition-shadow duration-200 hover:shadow-default";

const UltraFeedSuggestedUserCard = ({ 
  user, 
  onFollowToggle
}: {
  user: UsersMinimumInfo;
  onFollowToggle?: (user: UsersMinimumInfo) => void;
}) => {
  const commentBodyClassName = useCommentBodyClassName();
  const followButtonRef = useRef<HTMLDivElement>(null);
  const currentUserId = useCurrentUserId();
  const navigate = useNavigate();
  
  const { htmlBioExcerpt, displayName } = user;
  const profileUrl = userGetProfileUrl(user);
  const hasBio = !!(htmlBioExcerpt && htmlBioExcerpt.trim().length > 0);
  
  const { posts, loading: postsLoading } = useRecentPostsByUser({ userId: user._id, limit: 2, skip: hasBio });

  const handleFollowClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    // if user is logged out, the FollowUserButton will open a login popup modal
    if (currentUserId) {
      onFollowToggle?.(user);
    }
  }, [currentUserId, user, onFollowToggle]);

  const handleCardClick = useCallback((e: React.MouseEvent) => {
    // Check if the click was on a nested link or button - if so, let it handle the navigation
    const target = e.target as HTMLElement;
    if (target.closest('a, button')) {
      return;
    }
    navigate(profileUrl);
  }, [navigate, profileUrl]);

  if (!user?._id) {
    return <div className={classNames(ROOT_CLASSES, "type-post")}>User not found</div>;
  }

  
  return (
    <AnalyticsContext pageElementContext="suggestedUserCard" userIdDisplayed={user._id}>
      <div className={classNames(ROOT_CLASSES, "type-post")} onClick={handleCardClick}>
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="min-w-0 flex-auto cursor-pointer truncate text-[1.8rem] leading-[1.2] font-normal text-inherit no-underline hover:opacity-70">
            {displayName}
          </div>
          <div 
            ref={followButtonRef}
            className="shrink-0"
            onClick={handleFollowClick}
          >
            <FollowUserButton 
              user={user} 
              styleVariant="ultraFeed"
            />
          </div>
        </div>
        
        <div className="mb-2 text-[0.9rem] text-grey-600 [&_.UserMetaInfo-info]:mr-3">
          <UserMetaInfo 
            user={user} 
          />
        </div>
        
        {hasBio && (
          <ContentStyles className="mb-2 text-[0.9rem] leading-[1.2rem]" contentType='postHighlight'>
            <div 
              className={classNames("mt-0 line-clamp-2 text-ellipsis [&_p]:m-0 [&_p]:first:mt-0", commentBodyClassName)}
              dangerouslySetInnerHTML={{__html: htmlBioExcerpt}}
            />
          </ContentStyles>
        )}
        
        {!hasBio && postsLoading && (
          <div className="flex flex-1 items-center justify-center">
            <Loading />
          </div>
        )}
        
        {!hasBio && posts && posts.length > 0 && (
          <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden border-t border-grey-300 pt-1">
            {posts.map((post) => post && (
              <div key={post._id} className="relative tw-table h-auto w-full table-fixed overflow-hidden">
                <SmallPostRow post={post} />
              </div>
            ))}
          </div>
        )}
      </div>
    </AnalyticsContext>
  );

};

export default UltraFeedSuggestedUserCard;


