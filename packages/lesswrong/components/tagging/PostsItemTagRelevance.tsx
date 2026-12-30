import React from 'react';
import { useForumType } from '@/components/hooks/useForumType';
import { useVote } from '../votes/withVote';
import { useVoteButtonsDisabled } from '../votes/useVoteButtonsDisabled';
import classNames from 'classnames';
import { TooltipSpan } from '../common/FMTooltip';
import OverallVoteButton from "../votes/OverallVoteButton";
import PostsItem2MetaInfo from "../posts/PostsItem2MetaInfo";

const PostsItemTagRelevance = ({tagRel}: {
  tagRel: WithVoteTagRel,
}) => {
  const { isAF } = useForumType();
  const voteProps = useVote(tagRel, "TagRels");
  const {fail, reason: whyYouCantVote} = useVoteButtonsDisabled();
  const canVote = !fail;
  
  const tooltip = <div>
    <div>{tagRel.baseScore} Relevance</div>
    <div>({tagRel.voteCount} {tagRel.voteCount === 1 ? "vote" : "votes"})</div>
    {!canVote && whyYouCantVote}
  </div>

  return <PostsItem2MetaInfo className="absolute top-[51%] right-[calc(100%_-_2px)] -mt-2.5 w-[30px] text-center">
    <TooltipSpan title={tooltip} placement="left-end"><>
      <div className={classNames(
        "text-[25px]",
        // these interact with whether the vote icons are solid or hollow (i.e. different components). Not ideally set up, so nb.
        "absolute left-2.5",
        isAF ? "top-2.5" : "top-2",
      )}>
        <OverallVoteButton
          orientation="down"
          color="error"
          upOrDown="Downvote"
          solidArrow={true}
          enabled={canVote}
          {...voteProps}
        />
      </div>
      
      <div className="w-full text-[11px]">
        {voteProps.baseScore}
      </div>
    
      <div className={classNames(
        "text-[25px]",
        // these interact with whether the vote icons are solid or hollow (i.e. different components). Not ideally set up, so nb.
        "absolute left-2.5",
        isAF ? "-top-[15px]" : "-top-[17px]",
      )}>
        <OverallVoteButton
          orientation="up"
          color="secondary"
          upOrDown="Upvote"
          solidArrow={true}
          enabled={canVote}
          {...voteProps}
        />
      </div>
    </></TooltipSpan>
  </PostsItem2MetaInfo>
}

export default PostsItemTagRelevance;


