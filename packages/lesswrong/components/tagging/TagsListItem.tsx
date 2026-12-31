import React from 'react';
import { useHover } from '../common/withHover';
import { Link } from '../../lib/reactRouterWrapper';
import { tagGetUrl } from '../../lib/collections/tags/helpers';
import PopperCard from "../common/PopperCard";
import TagPreview from "./TagPreview";

const TagsListItem = ({tag, postCount=3}: {
  tag: TagPreviewFragment,
  postCount?: number,
}) => {
  const { hover, anchorEl, eventHandlers } = useHover();

  return <div {...eventHandlers} className="mb-2 [break-inside:avoid-column] pt-[3px] pr-3 pl-1.5 type-body2 text-[1.1rem] leading-[1.1em] type-content-numerals">
    <PopperCard 
      open={hover} 
      anchorEl={anchorEl} 
      placement="right-start"
    >
      <div className="max-sm:hidden"><TagPreview tag={tag} postCount={postCount}/></div>
    </PopperCard>
    <Link to={tagGetUrl(tag)}>
      {tag.name} { tag.needsReview }
    </Link>
    <span className="relative mr-2 ml-1 text-[0.9em] text-grey-500">
      {tag.wikiOnly ? "(wiki)" : `(${tag.postCount||0})`}
    </span>
  </div>;
}

export default TagsListItem;


