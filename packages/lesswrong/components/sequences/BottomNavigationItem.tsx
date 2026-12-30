import classNames from 'classnames';
import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { postGetCommentCount, postGetPageUrl } from '../../lib/collections/posts/helpers';
import { useUpdateContinueReading } from './useUpdateContinueReading';
import { Link } from '../../lib/reactRouterWrapper';
import LoginToTrack from "./LoginToTrack";

const BottomNavigationItem = ({direction, post, sequence}: {
  direction: "Previous"|"Next",
  post: NonNullable<PostSequenceNavigation['nextPost']> | NonNullable<PostSequenceNavigation['prevPost']>,
  sequence: HasIdType|null,
}) => {
  const { forumType } = useForumType();
  const updateContinueReading = useUpdateContinueReading(post._id, sequence?._id);
  const commentCount = postGetCommentCount(post, forumType) || "No"
  const url = postGetPageUrl(post, sequence?._id);
  
  return (
    <span>
      <Link onClick={() => updateContinueReading()} to={url}>
        <div className={classNames(
          "pt-7 font-serif visited:text-dim hover:text-dim focus:text-dim max-[715px]:w-full",
          direction==="Previous" && "text-right max-[715px]:text-left",
        )}>
          <div className="mb-[0.5em] text-[1.2rem] font-semibold">{direction}:</div>
          <div className="mt-0 mb-[0.5em] text-[1.4rem] font-medium">{post.title}</div>
          <div className="text-[12px] text-dim">
            <span className="pr-2.5">{commentCount} comments</span>
            <span className="pr-2.5">{post.baseScore} karma</span>
          </div>
        </div>
      </Link>
      {direction==="Next" && <span className={classNames(
        "top-2",
        // TODO: figure out more elegant way of doing this without weird CSS rituals
        "relative",
      )}>
        <LoginToTrack />
      </span>}
    </span>
  )
};

export default BottomNavigationItem


