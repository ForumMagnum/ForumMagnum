import { useForumType } from '@/components/hooks/useForumType';
import React, { Ref } from 'react';
import classNames from 'classnames';
import { useVote } from './withVote';
import { useVoteButtonsDisabled } from './useVoteButtonsDisabled';
import { VotingSystem } from '@/lib/voting/votingSystemTypes';
import { isFriendlyUI } from '../../themes/forumTheme';
import { TooltipRef, TooltipSpan } from '../common/FMTooltip';
import OverallVoteButton from "./OverallVoteButton";
import { Typography } from "../common/Typography";

const VOTE_SCORE_CLASSES = "PostsVoteDefault-voteScore relative z-posts-vote text-grey-500";
const TOOLTIP_CLASSES = "ml-0 bg-panel-default! pt-0 text-[1rem] text-grey-500 transition-opacity duration-150 ease-[cubic-bezier(0.4,0,1,1)]";

const PostsVoteDefault = ({
  post,
  useHorizontalLayout,
  votingSystem,
  isFooter,
}: {
  post: PostsWithVotes,
  /** if true, display the vote arrows to the left & right of the score */
  useHorizontalLayout?: boolean,
  votingSystem?: VotingSystem<PostsWithVotes>,
  isFooter?: boolean,
}) => {
  const { isAF } = useForumType();
  const voteProps = useVote(post, "Posts", votingSystem);

  const {fail, reason: whyYouCantVote} = useVoteButtonsDisabled();
  const canVote = !fail;

  let tooltipPlacement: "left"|"right"|"top" = isFriendlyUI() ? "left" : "right";
  if (useHorizontalLayout) {
    tooltipPlacement = "top";
  }

  return (
    <div className={classNames(
      useHorizontalLayout ? "flex flex-row-reverse items-center justify-end" : "PostsVoteDefault-voteBlock w-[50px]",
      // Inline line boxes differ between browsers; size these rows to the arrows.
      isFooter && !useHorizontalLayout && "flex flex-col items-center gap-0.5",
    )}>
      <TooltipRef
        title={whyYouCantVote ?? "Click-and-hold for strong vote (click twice on mobile)"}
        placement={tooltipPlacement}
        popperClassName={TOOLTIP_CLASSES}
      >
        {(ref: Ref<HTMLDivElement>) => <div ref={ref}className={classNames(
          !useHorizontalLayout && (isFooter ? "m-0 flex" : "-mb-[21px]"),
          useHorizontalLayout && "-mt-2",
        )}>
          <OverallVoteButton
            orientation="up"
            color="secondary"
            upOrDown="Upvote"
            enabled={canVote}
            {...voteProps}
          />
        </div>}
      </TooltipRef>
      <div className={classNames(
        useHorizontalLayout ? "mx-3 my-0" : "type-content-numerals",
        !useHorizontalLayout && (isFooter ? "m-0" : "mx-[15%] mb-[15%]"),
        !useHorizontalLayout && !isAF && !isFooter && "mt-[25%]",
        !useHorizontalLayout && isAF && !isFooter && "mt-[15%]",
      )}>
        <TooltipSpan
          title={`${voteProps.voteCount} ${voteProps.voteCount === 1 ? "Vote" : "Votes"}`}
          placement={tooltipPlacement}
          popperClassName={TOOLTIP_CLASSES}
          hideOnTouchScreens
        >
          <Typography
            variant="headline"
            className={classNames(VOTE_SCORE_CLASSES, isFooter ? "text-[18px] font-medium" : "text-[55%]")}
          >
            {voteProps.baseScore}
          </Typography>
        </TooltipSpan>

        {!!post.af && !!post.afBaseScore && !isAF &&
          <TooltipSpan
            title="AI Alignment Forum karma"
            placement={tooltipPlacement}
            popperClassName={TOOLTIP_CLASSES}
          >
            <Typography
              variant="headline"
              className={classNames(VOTE_SCORE_CLASSES, "mb-0.5 text-[35%]", isFooter && "font-medium")}>
              Ω {post.afBaseScore}
            </Typography>
          </TooltipSpan>
        }
      </div>
      <TooltipRef
        title={whyYouCantVote ?? "Click-and-hold for strong vote (click twice on mobile)"}
        placement={tooltipPlacement}
        popperClassName={TOOLTIP_CLASSES}
      >
        {(ref: Ref<HTMLDivElement>) => <div ref={ref} className={classNames(
          !useHorizontalLayout && (isFooter ? "mx-0 -mt-[3px] mb-0 flex" : "-mt-7"),
          useHorizontalLayout && "-mt-1.5",
        )}>
          <OverallVoteButton
            orientation="down"
            color="error"
            upOrDown="Downvote"
            enabled={canVote}
            {...voteProps}
          />
        </div>}
      </TooltipRef>
    </div>
  );
}

export default PostsVoteDefault;
