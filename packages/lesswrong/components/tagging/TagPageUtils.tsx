import React from "react";
import LWTooltip from "../common/LWTooltip";

export const tagPostTerms = (tag: Pick<TagBasicInfo, "_id"|"name">): PostsViewTerms => {
  return ({
    filterSettings: {tags:[{tagId: tag._id, tagName: tag.name, filterMode: "Required"}]},
    view: "tagRelevance",
    tagId: tag._id,
  })
}

export const RelevanceLabel = () => (
  <LWTooltip
    title='"Relevance" represents how related the tag is to the post it is tagging. You can vote on relevance below, or by hovering over tags on post pages.'
    placement="bottom-end"
  >
    Relevance
  </LWTooltip>
);
