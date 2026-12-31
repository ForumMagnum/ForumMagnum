import React, { useState } from 'react';
import type { Hit } from 'react-instantsearch-core';
import { postGetPageUrl } from '../../lib/collections/posts/helpers';
import { tagGetCommentLink } from '../../lib/collections/tags/helpers';
import TagIcon from '@/lib/vendor/@material-ui/icons/src/LocalOffer';
import FormatDate from "../common/FormatDate";
import UserNameDeleted from "../users/UserNameDeleted";
import SearchResultRow from "./SearchResultRow";
import SearchHighlight, { SearchSnippet } from "./SearchHighlight";
import { SearchAuthorName, SearchPostTitle } from "./SearchHoverLinks";

const TITLE_CLASSES = "flex items-center gap-x-1.5 font-serif text-[16.9px] leading-6 font-normal text-normal";
const SNIPPET_CLASSES = "mt-[5px] font-sans text-[14px] leading-[21px] wrap-anywhere text-grey-700";

const ExpandedCommentsSearchHit = ({hit, icon, compact}: {
  hit: Hit<any>,
  icon?: React.ReactNode,
  compact?: boolean,
}) => {
  const comment: SearchComment = hit
  const [hovered, setHovered] = useState(false);
  
  let url = "";
  if (comment.postId && comment.postSlug) {
    url = `${postGetPageUrl({
      _id: comment.postId ?? "",
      slug: comment.postSlug ?? "",
      isEvent: comment.postIsEvent,
      groupId: comment.postGroupId,
    })}#${comment._id}`
  } else if (comment.tagSlug && comment.tagCommentType) {
    url = tagGetCommentLink({tagSlug: comment.tagSlug, commentId: comment._id, tagCommentType: comment.tagCommentType})
  }

  return <SearchResultRow href={url} label={comment.postTitle ?? comment.tagName ?? "Comment"} icon={icon} compact={compact} className="max-w-[600px] cursor-pointer py-0.5 pr-11" onPointerEnter={() => setHovered(true)}>
    <div>
      {comment.postTitle && <div className={TITLE_CLASSES}>
        {comment.postId ? <SearchPostTitle postId={comment.postId} href={url}>{comment.postTitle}</SearchPostTitle> : comment.postTitle}
      </div>}
      {!comment.postTitle && comment.tagName && <div className={TITLE_CLASSES}>
        <TagIcon className="text-[14px] text-grey-600" />
        {comment.tagName}
      </div>}
      <div className="mt-0.5 flex flex-wrap items-baseline gap-x-4 gap-y-[3px] font-sans text-[13px] text-grey-600">
        {comment.authorSlug ? <SearchAuthorName userId={comment.userId} slug={comment.authorSlug} load={hovered}>
          <SearchHighlight hit={hit} attribute="authorDisplayName">{comment.authorDisplayName}</SearchHighlight>
        </SearchAuthorName> : <UserNameDeleted />}
        <span>{comment.baseScore ?? 0} karma</span>
        <FormatDate date={comment.createdAt} />
      </div>
      <div className={SNIPPET_CLASSES}>
        <SearchSnippet className={SNIPPET_CLASSES} attribute="body" hit={hit} />
      </div>
    </div>
  </SearchResultRow>
}

export default ExpandedCommentsSearchHit;


