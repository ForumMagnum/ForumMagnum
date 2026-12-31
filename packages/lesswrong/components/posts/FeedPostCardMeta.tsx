import { useForumType } from '@/components/hooks/useForumType';
import React, { useRef } from "react";
import { InteractionWrapper } from "../common/useClickableCell";
import classNames from "classnames";
import { postGetCommentCountStr, postGetLink, postGetLinkTarget, postGetPageUrl } from "../../lib/collections/posts/helpers";
import { Link } from "../../lib/reactRouterWrapper";
import TruncatedAuthorsList from "./TruncatedAuthorsList";
import ForumIcon from "../common/ForumIcon";
import LWTooltip from "../common/LWTooltip";
import FormatDate from "../common/FormatDate";

const INFO_CLASSES = "mr-1 flex text-[1.1rem] text-nowrap text-grey-600";

const FeedPostCardMeta = ({post, className}: {
  post: PostsList | SunshinePostsList,
  useEventStyles?: boolean,
  className?: string,
}) => {
  const { isAF, forumType } = useForumType();
  const authorExpandContainer = useRef(null);
  // TODO: Think about styling for events

  const baseScore = (isAF ? post.afBaseScore : post.baseScore) ?? 0
  const showAfScore = !isAF && post.af && !post.shortform && !post.isEvent;
  const afBaseScore = showAfScore ? post.afBaseScore : null

  const separatorElement = <span className="ml-1 font-semibold opacity-80">·</span>

  const linkPostMessage = <div>
    This is a linkpost for <a
      href={postGetLink(post)}
      target={postGetLinkTarget(post)}
    >{post.url}</a>
  </div>

  const linkPostIcon =  post.url && <span className={classNames(INFO_CLASSES, "type-comment")}>
    <LWTooltip title={linkPostMessage} placement="left">
      <a href={postGetLink(post)}><ForumIcon icon="Link" className="opacity-90 [--icon-size:1.2rem]"/></a>
    </LWTooltip>
  </span>

  const dateElement = post.postedAt && !post.isEvent && <div className={classNames(INFO_CLASSES, "type-comment")}>
        <FormatDate date={post.postedAt}/>
        {(post.url || (post.commentCount > 0)) && separatorElement}
      </div>
  
  const baseScoreElement = !post.shortform && !post.isEvent && <span className={classNames(
    INFO_CLASSES,
    "type-comment",
  )}>
    <LWTooltip title={<div>
      This post has { baseScore } karma<br/>
      ({ post.voteCount} votes)
    </div>}>
      <span className="inline-block text-center">
        <span>{ baseScore }</span>
      </span>
    </LWTooltip>
    {separatorElement}
  </span>

  const afScoreElement = showAfScore && <span className={classNames(INFO_CLASSES, "type-comment")}>
    <LWTooltip title={<div>
      { afBaseScore } karma on alignmentforum.org
    </div>}>
      <span>Ω { afBaseScore }</span>
    </LWTooltip>
    {separatorElement}
  </span>

  const authorsListElement = <InteractionWrapper className="mr-1.5 flex items-center hover:opacity-100">
    <TruncatedAuthorsList
      post={post}
      expandContainer={authorExpandContainer}
      className="text-[1.1rem]"
    />
    {separatorElement}
  </InteractionWrapper>

  const commentCountElement = (post.commentCount > 0) && <span className={classNames(
    INFO_CLASSES,
    "type-comment max-[501px]:hidden",
  )}>
    <Link to={`${postGetPageUrl(post)}#comments`}>
      {postGetCommentCountStr(post, forumType)}
    </Link>
    {post.url && separatorElement}
  </span>

  return (
    <div
      className={classNames("flex w-full items-start justify-start text-grey-600", className)}
      ref={authorExpandContainer}
    >
      {baseScoreElement}
      {afScoreElement}
      {authorsListElement}
      {dateElement}
      {commentCountElement}
      {linkPostIcon}
    </div>
  );
}

export default FeedPostCardMeta;


