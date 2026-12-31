import { useForumType } from '@/components/hooks/useForumType';
import React, { useState } from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { postGetCommentCountStr, postGetPageUrl } from '../../lib/collections/posts/helpers';
import MetaInfo from "../common/MetaInfo";
import FormatDate from "../common/FormatDate";
import PostsTitle from "../posts/PostsTitle";
import SmallSideVote from "../votes/SmallSideVote";
import PostActionsButton from "../dropdowns/posts/PostActionsButton";
import ContentStyles from "../common/ContentStyles";
import LinkPostMessage from "../posts/LinkPostMessage";
import { RejectedContentControls } from "./RejectedContentControls";
import ForumIcon from "../common/ForumIcon";

const ROW_CLASSES = "flex flex-wrap items-center justify-between";

export const SunshineNewUserPostItem = ({post}: {
  post: SunshinePostsList,
}) => {
  const { forumType } = useForumType();
  const [isCollapsed, setIsCollapsed] = useState(!!post.rejected);

  return <div className="my-4 text-[1.1em]">
    <div className="mb-2 flex w-full flex-wrap items-center justify-between bg-grey-200 pl-2">
      <ForumIcon className="mr-2 inline-flex cursor-pointer items-center text-grey-600 hover:text-grey-800" icon={isCollapsed ? "ThickChevronRight" : "ThickChevronDown"} onClick={() => setIsCollapsed(!isCollapsed)} />
      <RejectedContentControls contentWrapper={{ collectionName: 'Posts', document: post }} />
    </div>
    <div className={ROW_CLASSES}>
      <div className={ROW_CLASSES}>
        <Link to={postGetPageUrl(post)}>
          <PostsTitle post={post} showIcons={false} wrap />
          {(post.status !== 2) && <MetaInfo>[Spam] {post.status}</MetaInfo>}
        </Link>
        <span className="mr-2.5">
          <SmallSideVote document={post} collectionName="Posts" />
        </span>
        <MetaInfo>
          <FormatDate date={post.postedAt} />
        </MetaInfo>
        <MetaInfo>
          <Link to={`${postGetPageUrl(post)}#comments`}>
            {postGetCommentCountStr(post, forumType)}
          </Link>
        </MetaInfo>
        <PostActionsButton post={post} />
      </div>
    </div>
    {!post.draft && !isCollapsed && <div className="mt-3 text-[1rem]">
      <LinkPostMessage post={post} />
      <ContentStyles contentType="postHighlight">
        <div dangerouslySetInnerHTML={{ __html: (post.contents?.html || "") }} />
      </ContentStyles>
    </div>}
  </div>
}
