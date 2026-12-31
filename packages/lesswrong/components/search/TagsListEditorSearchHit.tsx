import React from 'react';
import type { Hit } from 'react-instantsearch-core';
import MetaInfo from "../common/MetaInfo";

const TagsListEditorSearchHit = ({hit}: {
  hit: Hit<any>,
}) => {
  const tag = (hit as SearchTag);

  return (
    <div className="cursor-pointer">
      <MetaInfo>
        {tag.name}
      </MetaInfo>
      <MetaInfo>
        {tag.postCount ?? 0} posts
      </MetaInfo>
    </div>
  )
}


export default TagsListEditorSearchHit;


