import React from 'react';
import FormatDate, { ExpandedDate } from '../../common/FormatDate';
import moment from 'moment';
import { useCurrentTime } from '../../../lib/utils/timeUtil';
import PostsRevisionSelector from "./PostsRevisionSelector";
import LWTooltip from "../../common/LWTooltip";

const DATE_CLASSES = "cursor-default [font-size:inherit] text-inherit";

const PostsPageDate = ({ post, hasMajorRevision }: {
  post: PostsBase,
  hasMajorRevision: boolean,
}) => {
  const now = moment(useCurrentTime())
  const tooltip = (<div>
    <div>Posted on <ExpandedDate date={post.postedAt}/></div>
    
    {post.curatedDate && <div>
      Curated on <ExpandedDate date={post.curatedDate}/>
    </div>}
  </div>);

  if (hasMajorRevision) {
    return (
      <span className={DATE_CLASSES}>
        <PostsRevisionSelector format="Do MMM YYYY" post={post}/>
      </span>
    )
  }
  
  return <LWTooltip title={tooltip} placement="bottom">
    <span className={DATE_CLASSES}>
      <FormatDate date={post.postedAt} format={"Do MMM YYYY"} tooltip={false} />
    </span>
  </LWTooltip>
}

export default PostsPageDate;


