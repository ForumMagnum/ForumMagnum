import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import PostsItemMetaInfo from "../posts/PostsItemMetaInfo";
import GroupLinks from "./GroupLinks";

export const POSTS_ITEM_LIKE_CLASSES = "group/posts-item-like relative flex items-center border-b-2 border-grey-alpha/5 bg-panel-default p-3 font-serif type-content-numerals max-md:flex-wrap max-[400px]:ml-0 max-[400px]:pl-0 dark:border-b dark:border-grey-alpha/20 [&_a]:hover:text-dim40 [&_a]:hover:no-underline";
export const POSTS_ITEM_LIKE_TITLE_CLASSES = "mr-4 grow truncate text-[1.4rem] leading-[1.4rem] font-normal no-underline max-md:mb-3 max-md:w-full";

const LocalGroupsItem = ({group}: {
  group: localGroupsHomeFragment,
}) => {
  if (!group) { return null }

  return (
    <div className={POSTS_ITEM_LIKE_CLASSES}>
      <Link to={`/groups/${group._id}`}  className={POSTS_ITEM_LIKE_TITLE_CLASSES}>{group.name}</Link>
      <div  className="mr-2 text-dim40">
        <PostsItemMetaInfo>{ group.location }</PostsItemMetaInfo>
      </div>
      <div className="min-w-[132px]">
        <GroupLinks document={group} />
      </div>
    </div>
  )
}

export default LocalGroupsItem;


