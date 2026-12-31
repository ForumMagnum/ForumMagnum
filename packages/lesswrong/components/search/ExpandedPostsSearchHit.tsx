import React, { useState } from 'react';
import type { Hit } from 'react-instantsearch-core';
import { postGetPageUrl } from '../../lib/collections/posts/helpers';
import FormatDate from "../common/FormatDate";
import UserNameDeleted from "../users/UserNameDeleted";
import SearchResultRow from "./SearchResultRow";
import SearchHighlight, { SearchSnippet } from "./SearchHighlight";
import { SearchAuthorName, SearchPostTitle } from "./SearchHoverLinks";

const SNIPPET_CLASSES = "mt-1 font-serif text-[14px] leading-[22px] wrap-anywhere text-grey-700";

const ExpandedPostsSearchHit = ({hit, icon, compact}: {
  hit: Hit<any>,
  icon?: React.ReactNode,
  compact?: boolean,
}) => {
  const post: SearchPost = hit
  const [hovered, setHovered] = useState(false);

  return <SearchResultRow href={postGetPageUrl(post)} label={post.title ?? "Post"} icon={icon} compact={compact} className="max-w-[600px] cursor-pointer py-0.5 pr-11 max-md:pr-0" onPointerEnter={() => setHovered(true)}>
    <div className="mb-0.5 font-serif text-[16.9px] leading-6 font-normal text-normal">
      <SearchPostTitle postId={post._id} href={postGetPageUrl(post)}>
        <SearchHighlight hit={hit} attribute="title">{post.title}</SearchHighlight>
      </SearchPostTitle>
    </div>
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-[3px] font-sans text-[13px] text-grey-600">
      {post.authorSlug ? <SearchAuthorName userId={post.userId} slug={post.authorSlug} load={hovered}>
        <SearchHighlight hit={hit} attribute="authorDisplayName">{post.authorDisplayName}</SearchHighlight>
      </SearchAuthorName> : <UserNameDeleted />}
      <span>{post.baseScore ?? 0} karma</span>
      <span>{post.commentCount ?? 0} comment{post.commentCount === 1 ? "" : "s"}</span>
      <FormatDate date={post.postedAt} />
    </div>
    <div className={SNIPPET_CLASSES}>
      <SearchSnippet className={SNIPPET_CLASSES} attribute="body" hit={hit} />
    </div>
  </SearchResultRow>
}

export default ExpandedPostsSearchHit;


