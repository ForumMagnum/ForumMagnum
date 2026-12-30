import React from 'react';
import ModeCommentIcon from '@/lib/vendor/@material-ui/icons/src/ModeComment';
import classNames from 'classnames';
import type { TooltipPlacement } from "@/components/common/TooltipGroup";
import { usePostsUserAndCoauthors } from './usePostsUserAndCoauthors';
import UsersName from "../users/UsersName";
import UsersNameWithModal from "../ultraFeed/UsersNameWithModal";
import UserNameDeleted from "../users/UserNameDeleted";
import UserCommentMarkers from "../users/UserCommentMarkers";

const PostsUserAndCoauthors = ({post, abbreviateIfLong=false, simple=false, tooltipPlacement="left", newPromotedComments, showMarkers, useUltraFeedModal=false, compact=false, showSubscribedIcon=false}: {
  post: PostsList | SunshinePostsList,
  abbreviateIfLong?: boolean,
  simple?: boolean,
  tooltipPlacement?: TooltipPlacement,
  newPromotedComments?: boolean,
  showMarkers?: boolean,
  useUltraFeedModal?: boolean,
  compact?: boolean,
  showSubscribedIcon?: boolean,
}) => {
  const {isAnon, topCommentAuthor, authors} = usePostsUserAndCoauthors(post);
  const UserNameComponent = useUltraFeedModal ? UsersNameWithModal : UsersName;
  if (isAnon)
    return <UserNameDeleted/>;

  return <div className={classNames(
    abbreviateIfLong ? "overflow-clip text-right text-ellipsis" : "inline",
    abbreviateIfLong && (compact ? "max-w-[200px]" : "max-w-[310px] max-sm:max-w-40"),
  )}>
    {authors.map((author, i) =>
      <React.Fragment key={author._id}>
        {i > 0 ? ", " : ""}
        <UserNameComponent 
          user={author} 
          simple={simple} 
          tooltipPlacement={tooltipPlacement}
          {...(useUltraFeedModal && { showSubscribedIcon })}
        />
        {showMarkers &&
          <UserCommentMarkers user={author} className="ml-1" />
        }
      </React.Fragment>
    )
    }
    {topCommentAuthor && <span className={classNames(
      "text-[0.95rem]",
      newPromotedComments ? "text-primary-main" : "text-grey-500",
    )}>
      {", "}<ModeCommentIcon className={classNames(
        "relative top-0.5 mr-1 ml-0.5 size-3",
        newPromotedComments ? "text-primary-main" : "text-grey-340",
      )}/>
      <UserNameComponent 
        user={topCommentAuthor || undefined} 
        simple={simple} 
        tooltipPlacement={tooltipPlacement}
        {...(useUltraFeedModal && { showSubscribedIcon })}
      />
    </span>}
  </div>;
};

export default PostsUserAndCoauthors


