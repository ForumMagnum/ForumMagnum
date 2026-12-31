import { useForumType } from '@/components/hooks/useForumType';
import type { ForumTypeString } from '@/lib/instanceSettings';
import React, { FC, PropsWithChildren } from 'react';
import classNames from 'classnames';
import { useCurrentUserId } from "../common/withUser";
import { useLocation } from '../../lib/routeUtil';
import { Link } from '../../lib/reactRouterWrapper';
import { postGetPageUrl } from '../../lib/collections/posts/helpers';
import { getCommunityPath } from '@/lib/pathConstants';
import { InteractionWrapper } from '../common/useClickableCell';
import { PostsItemIcons, CuratedIcon } from "./PostsItemIcons";
import ForumIcon from "../common/ForumIcon";
import { amaTagIdSetting, openThreadTagIdSetting, startHerePostIdSetting } from '@/lib/instanceSettings';
import QuestionAnswerIcon from '@/lib/vendor/@material-ui/icons/src/QuestionAnswer';
import ArrowForwardIcon from '@/lib/vendor/@material-ui/icons/src/ArrowForward';
import AllInclusiveIcon from '@/lib/vendor/@material-ui/icons/src/AllInclusive';
import { useIsOnGrayBackground } from '../hooks/useIsOnGrayBackground';

// For a container that shouldn't have a dimmed title inside while it's hovered
export const undimReadTitleOnHoverClass = "group/undim-read-title";

const tagSettingIcons = new Map([
  [amaTagIdSetting, QuestionAnswerIcon], 
  [openThreadTagIdSetting, AllInclusiveIcon],
]);

const idSettingIcons = new Map([
  [startHerePostIdSetting, ArrowForwardIcon],
]);

const postIcon = (post: PostsBase|PostsListBase, forumType: ForumTypeString) => {
  const matchingIdSetting = Array.from(idSettingIcons.keys()).find(idSetting => post._id === idSetting.get(forumType))
  if (matchingIdSetting) {
    return idSettingIcons.get(matchingIdSetting);
  }
  const tagSettingIconKeys = Array.from(tagSettingIcons.keys())
  //Sometimes this function will be called with fragments that don't have the tag array, in that case assume that the tag array is empty
  const postTags = ('tags' in post) ? (post as PostsListBase).tags : []
  if (!postTags) return null
  const matchingTagSetting = tagSettingIconKeys.find(tagSetting => (postTags).find(tag => tag._id === tagSetting.get(forumType)));
  if (matchingTagSetting) {
    return tagSettingIcons.get(matchingTagSetting);
  }
  return null;
}

const DefaultWrapper: FC<PropsWithChildren<{}>> = ({children}) => <>{children}</>;

const PostsTitle = ({post, postLink, sticky, read, showDraftTag=true, wrap=false, showIcons=true, isLink=true, curatedIconLeft=true, strikethroughTitle=false, Wrapper=DefaultWrapper, linkEventProps, className}: {
  post: PostsBase|PostsListBase,
  postLink?: string,
  sticky?: boolean,
  read?: boolean,
  showDraftTag?: boolean,
  wrap?: boolean,
  showIcons?: boolean,
  isLink?: boolean,
  curatedIconLeft?: boolean
  strikethroughTitle?: boolean
  Wrapper?: FC<PropsWithChildren<{}>>,
  linkEventProps?: Record<string, string>,
  className?: string,
}) => {
  const { forumType } = useForumType();
  const currentUserId = useCurrentUserId();
  const { pathname } = useLocation();
  const shared = post.draft && (post.userId !== currentUserId) && post.shareWithUsers
  const isOnGrayBackground = useIsOnGrayBackground();

  const shouldRenderEventsTag = (pathname !== getCommunityPath()) && (pathname !== '/pastEvents') && (pathname !== '/upcomingEvents') &&
    !pathname.includes('/events') && !pathname.includes('/groups') && !pathname.includes('/community');

  const url = postLink || postGetPageUrl(post)

  const Icon = postIcon(post, forumType);

  const title = <span>
    {sticky && <span className="relative top-0.5 pr-2.5 text-grey-500">
      <ForumIcon icon="Pin" className="[--icon-size:1.2rem]" />
    </span>}
    {Icon && <Icon className="relative -top-0.5 w-auto pr-2 align-middle text-grey-alpha/55"/>}

    {post.draft && showDraftTag && <span className="mr-2">[Draft]</span>}
    {post.isFuture && <span className="mr-2">[Pending]</span>}
    {post.rejected && <span className="mr-2">[Rejected]</span>}
    {post.unlisted && <span className="mr-2">[Unlisted]</span>}
    {shared && <span className="mr-2">[Shared]</span>}
    {post.isEvent && shouldRenderEventsTag && <span className="mr-2">[Event]</span>}

    <Wrapper>{post.title}</Wrapper>
  </span>

  return (
    <span className={classNames(
      "relative z-3 mr-2 items-center truncate font-serif text-[16.9px] leading-[1.7rem] max-sm:leading-[1.8rem]",
      read ? "text-dim55 group-hover/undim-read-title:text-normal" : "text-normal",
      wrap ? "whitespace-normal" : "max-sm:[white-space:unset]",
      isOnGrayBackground && !read && "dark:text-grey-alpha",
      strikethroughTitle && "line-through",
      className,
    )}>
      {showIcons && curatedIconLeft && post.curatedDate && <span className="relative -top-px mr-1">
        <InteractionWrapper className="inline-block">
          <CuratedIcon hasColor />
        </InteractionWrapper>
      </span>}
      <span>
        {isLink ? <Link to={url} doOnDown={true} eventProps={linkEventProps}>{title}</Link> : title }
      </span>
      {showIcons && <span className="max-sm:hidden">
        <InteractionWrapper className="inline-block">
          <PostsItemIcons 
            post={post} 
            hideCuratedIcon={curatedIconLeft} 
          />
        </InteractionWrapper>
      </span>}
    </span>
  )
}

export default PostsTitle;


