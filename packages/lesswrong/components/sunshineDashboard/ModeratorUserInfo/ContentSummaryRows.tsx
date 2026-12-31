import classNames from 'classnames';
import React, { useState } from 'react';
import sortBy from 'lodash/sortBy';
import MessageIcon from '@/lib/vendor/@material-ui/icons/src/Message'
import DescriptionIcon from '@/lib/vendor/@material-ui/icons/src/Description'
import LWTooltip from "../../common/LWTooltip";
import PostKarmaWithPreview from "../PostKarmaWithPreview";
import CommentKarmaWithPreview from "../CommentKarmaWithPreview";
import Loading from "../../vulcan-core/Loading";
import Row from "../../common/Row";
import { maybeDate } from '@/lib/utils/dateUtils';

const AVERAGE_CLASSES = "ml-[7px] text-[0.9rem] text-grey-500";

export const ContentSummaryRows = ({comments, posts, user, loading}: {
  comments: CommentsListWithParentMetadata[],
  posts: SunshinePostsList[],
  user: SunshineUsersList,
  loading: boolean
}) => {
  const [contentSort, setContentSort] = useState<'baseScore' | 'postedAt'>("postedAt")
  const [contentDisplay, setContentDisplay] = useState<'titles' | 'karma'>("karma")

  const commentKarmaPreviews = comments ? sortBy(comments, contentSort) : []
  const postKarmaPreviews = posts ? sortBy(posts, contentSort) : []
  
  const hiddenPostCount = user.maxPostCount - user.postCount
  const hiddenCommentCount = user.maxCommentCount - user.commentCount

  const getAverageBaseScore = (list: Array<SunshinePostsList|CommentsListWithParentMetadata>) => { 
    const average = list.reduce((sum, item) => (item.baseScore ?? 0) + sum, 0) / list.length
    return average.toFixed(1) 
  }

  const averagePostKarma = posts?.length ? 
    <LWTooltip title="average karma">
      <span className={AVERAGE_CLASSES}>
        {getAverageBaseScore(posts)}
      </span>
    </LWTooltip>
  : null
  const averageCommentKarma = comments?.length ? 
    <LWTooltip title="average karma">
      <span className={AVERAGE_CLASSES}>
        {getAverageBaseScore(comments)}
      </span>
    </LWTooltip>
  : null

  return <div>
    <Row>
      <div>
        Sort by:{" "}
        <span className={classNames(
          "ml-1.5 cursor-pointer",
          contentSort === "baseScore" ? "text-grey-900" : "text-grey-600",
        )} onClick={() => setContentSort("baseScore")}>
          karma
        </span>
        <span className={classNames(
          "ml-1.5 cursor-pointer",
          contentSort === "postedAt" ? "text-grey-900" : "text-grey-600",
        )} onClick={() => setContentSort("postedAt")}>
          postedAt
        </span>
      </div>
      <div>
        Display as{" "}
        <span className={classNames(
          "ml-1.5 cursor-pointer",
          contentDisplay === "karma" ? "text-grey-900" : "text-grey-600",
        )} onClick={() => setContentDisplay("karma")}>
          karma
        </span>
        <span className={classNames(
          "ml-1.5 cursor-pointer",
          contentDisplay === "titles" ? "text-grey-900" : "text-grey-600",
        )} onClick={() => setContentDisplay("titles")}>
          titles
        </span>
      </div>
    </Row>

    {loading && <Loading/>}

    <div className={classNames(
      "flex-wrap items-center",
      contentDisplay === "titles" ? "mt-2 block overflow-hidden" : "flex",
    )}>
      <LWTooltip title="Post count">
        <span>
          { user.postCount || 0 }
          <DescriptionIcon className="relative top-[3px] h-4 text-grey-700"/>
        </span>
      </LWTooltip>
      {postKarmaPreviews.map(post => <PostKarmaWithPreview key={post._id} post={post} reviewedAt={maybeDate(user.reviewedAt) ?? undefined} displayTitle={contentDisplay === "titles"}/>)}
      { hiddenPostCount ? <span> ({hiddenPostCount} drafted or rejected)</span> : null}
      {averagePostKarma}
    </div>

    <div className={classNames(
      "flex-wrap items-center",
      contentDisplay === "titles" ? "mt-2 block overflow-hidden" : "flex",
    )}>
      <LWTooltip title="Comment count">
        <span>
          { user.commentCount || 0 }
          <MessageIcon className="relative top-[3px] h-[13px] text-grey-500"/>
        </span>
      </LWTooltip>
      {commentKarmaPreviews.map(comment => <CommentKarmaWithPreview key={comment._id} reviewedAt={maybeDate(user.reviewedAt) ?? undefined} comment={comment} displayTitle={contentDisplay === "titles"}/>)}
      { hiddenCommentCount ? <span> ({hiddenCommentCount} deleted or rejected)</span> : null}
      {averageCommentKarma}
      </div>
  </div>;
}

export default ContentSummaryRows;


