import React, { useState } from 'react';
import sortBy from 'lodash/sortBy';
import classNames from 'classnames';
import filter from 'lodash/filter';
import LWTooltip from "../common/LWTooltip";
import { TAG_CHIP_CLASSES } from '@/components/tagging/tagChipStyles';

type TagWithCount = TagBasicInfo & {count: number}

// This is designed to be used with list of posts, to show a list of all the tags currently
// included among that list of posts, and allow users to filter the post list to only show 
// those tags.
export const PostsTagsList = (
  {posts, currentFilter, handleFilter, expandedMinCount = 3, defaultMax = 6, afterChildren}: {
    posts: PostsListWithoutExcerpt[] | null,
    currentFilter: string | null, // the current tag being filtered on the post list
    handleFilter: (filter: string) => void, // function to update which tag is being filtered
    expandedMinCount?: number // when showing more tags, this is the number
    // of posts each tag needs to have to be included
    defaultMax?: number // default number of tags to show
    afterChildren?: React.ReactNode,
  }) => {
  const allTags = posts?.flatMap(post => post.tags) ?? []
  const uniqueTags = [...new Set(allTags)]
  const tagsWithCount: TagWithCount[] = uniqueTags.map(tag => ({
    ...tag,
    count: allTags.filter(t => t._id === tag._id).length
  }))

  const [max, setMax] = useState<number>(defaultMax)
  const sortedTagsWithCount = sortBy(tagsWithCount, tag => -tag.count)
  const slicedTags = sortedTagsWithCount.slice(0,max)

  const expandedNumberOfTags = filter(tagsWithCount, tag => tag.count >= expandedMinCount).length

  const tagButtonTooltip = (tag: TagWithCount) => {
    if (currentFilter === tag._id) return `Show posts of all tags`
    return `Filter posts to only show posts tagged '${tag.name}'`
  }

  const tagButton = (tag: TagWithCount) => <LWTooltip key={tag._id} title={tagButtonTooltip(tag)}><div className={classNames(
    TAG_CHIP_CLASSES,
    "my-0.5 mr-0.5 border-grey-200 pr-2 pl-2.5",
    currentFilter === tag._id ? "bg-grey-400 text-grey-0" : "bg-page-active-area-background text-slightly-intense2",
  )} onClick={()=>handleFilter(tag._id)}>
    {tag.name} <span className="ml-1.5 type-body2 text-[1rem] text-grey-500">{tag.count}</span>
  </div></LWTooltip>

  if (!posts?.length) return null

  return <div className="my-1 flex flex-wrap items-center">
    {slicedTags.map(tag => tagButton(tag))}
    {afterChildren}
    {(max === defaultMax) && <LWTooltip title={`Show ${expandedNumberOfTags - defaultMax} more tags`}><a className="ml-1.5 type-body2 text-[1rem] text-grey-500" onClick={() => setMax(expandedNumberOfTags)}>More</a></LWTooltip>}
    {(max !== defaultMax) && <a  className="ml-1.5 type-body2 text-[1rem] text-grey-500" onClick={() => setMax(defaultMax)}>Fewer</a>}
  </div>;
}

export default PostsTagsList;


