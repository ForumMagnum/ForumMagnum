import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { useVote } from './withVote';
import { useVoteButtonsDisabled } from './useVoteButtonsDisabled';
import { VotingSystem } from '@/lib/voting/votingSystemTypes';
import { TooltipSpan } from '../common/FMTooltip';
import OverallVoteButton from "./OverallVoteButton";
import { Typography } from "../common/Typography";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { getClassName } from '@/lib/jssStyles';
import type { VoteArrowIconSolidStyles } from '@/components/votes/VoteArrowIconSolid';

const voteArrowIconSolidRootClass = getClassName<VoteArrowIconSolidStyles>("VoteArrowIconSolid", "root");

const styles = defineStyles("LWPostsPageTopHeaderVote", (theme: ThemeType) => ({
  voteBlockHorizontal: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'flex-end',
    alignItems: 'center',
    opacity: .76,
    borderRadius: 4,
  },
  upvoteHorizontal: {
    marginBottom: 2,
    [`& .${voteArrowIconSolidRootClass}`]: {
      color: theme.palette.grey[800]
    },
  },
  downvoteHorizontal: {
    [`& .${voteArrowIconSolidRootClass}`]: {
      color: theme.palette.grey[800]
    },
  },
  voteScoresHorizontal: {
    margin: theme.isLW ? '-2px 8px' : '-4px 8px'
  },
  voteScore: {
    color: theme.palette.grey[600],
    fontFamily: theme.palette.fonts.sansSerifStack,
    position: 'relative',
    zIndex: theme.zIndexes.postsVote,
    fontSize: '1rem',
    fontVariantNumeric: 'lining-nums'
  },
  tooltip: {
    color: theme.palette.grey[500],
    fontSize: '1rem',
    backgroundColor: theme.palette.panelBackground.default,
    transition: 'opacity 150ms cubic-bezier(0.4, 0, 1, 1) 0ms',
    marginLeft: 0,
  },
}));

export type LWPostsPageTopHeaderVoteStyles = typeof styles;

const LWPostsPageTopHeaderVote = ({post, votingSystem}: {
  post: PostsWithVotes,
  votingSystem: VotingSystem<PostsWithVotes>,
}) => {
  const { isAF } = useForumType();
  const classes = useStyles(styles);
  const voteProps = useVote(post, "Posts", votingSystem);

  const {fail, reason: whyYouCantVote} = useVoteButtonsDisabled();
  const canVote = !fail;

  // Can't do top, since in context this always has tags above it
  const tooltipPlacement = 'bottom' as const;

  const tooltipText = <div>
    <div>{`${voteProps.voteCount} ${voteProps.voteCount === 1 ? "vote" : "votes"}`}</div>
    {post.af && !isAF && <div><em>{post.afBaseScore} karma on AlignmentForum</em></div>}
  </div>

  return (
    <div className={classes.voteBlockHorizontal}>
      <TooltipSpan
        title={whyYouCantVote ?? "Click-and-hold for strong vote (click twice on mobile)"}
        placement={tooltipPlacement}
        styling="tooltip"
        distance={16}
        popperClassName={classes.tooltip}
      >
        <div className={classes.upvoteHorizontal}>
          <OverallVoteButton
            orientation="up"
            color="secondary"
            upOrDown="Upvote"
            enabled={canVote}
            solidArrow
            {...voteProps}
          />
        </div>
      </TooltipSpan>
      <div className={classes.voteScoresHorizontal}>
        <TooltipSpan
          title={tooltipText}
          placement={tooltipPlacement}
          styling="tooltip"
          distance={16}
          popperClassName={classes.tooltip}
        >
          {/* Have to make sure to wrap this in a div because Tooltip requires
            * a child that takes refs */}
          <div>
            <Typography
              variant="headline"
              className={classes.voteScore}
            >
              {voteProps.baseScore}
            </Typography>
          </div>
        </TooltipSpan>
      </div>
      <TooltipSpan
        title={whyYouCantVote ?? "Click-and-hold for strong vote (click twice on mobile)"}
        placement={tooltipPlacement}
        styling="tooltip"
        distance={16}
        popperClassName={classes.tooltip}
      >
        <div className={classes.downvoteHorizontal}>
          <OverallVoteButton
            orientation="down"
            color="error"
            upOrDown="Downvote"
            enabled={canVote}
            solidArrow
            {...voteProps}
          />
        </div>
      </TooltipSpan>
    </div>
  );
}

export default LWPostsPageTopHeaderVote;


