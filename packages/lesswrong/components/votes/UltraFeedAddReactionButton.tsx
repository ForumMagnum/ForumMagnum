import React, { useState, useRef } from 'react';
import classNames from 'classnames';
import { useTracking } from "../../lib/analyticsEvents";
import { useNamesAttachedReactionsVoting } from './lwReactions/NamesAttachedReactionsVoteOnComment';
import { VotingProps } from './votingProps';
import LWTooltip from "../common/LWTooltip";
import PopperCard from "../common/PopperCard";
import LWClickAwayListener from "../common/LWClickAwayListener";
import UltraFeedReactionsPalette from './UltraFeedReactionsPalette';
import { AddReactionIcon } from '../icons/AddReactionIcon';

const UltraFeedAddReactionButton = ({voteProps, hideOnMobileIfReactions}: {
  voteProps: VotingProps<VoteableTypeClient>,
  hideOnMobileIfReactions?: boolean,
}) => {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLElement|null>(null);
  const { captureEvent } = useTracking();

  const { getCurrentUserReactionVote, toggleReaction } = useNamesAttachedReactionsVoting(voteProps);

  const handleToggleReaction = (name: string, quote: string) => {
    setOpen(false)
    toggleReaction(name, quote)
  }

  return <LWTooltip
    disabled={open}
    inlineBlock={false}
    title={<>Add reaction</>}
  >
    <span
      ref={buttonRef}
      onClick={ev => {
        setOpen(true)
        !open && captureEvent("ultraFeedReactPaletteOpened", {open: true})
      }}
      className={classNames(
        "react-hover-style relative top-0 mr-1.5 ml-3 flex cursor-pointer items-center text-ultra-feed-dim opacity-70 hover:opacity-100 max-md:ml-1.5 max-md:opacity-100 [&_.react-hover-style]:filter-[opacity(1)] [&_svg]:size-[18px] [&_svg]:filter-[opacity(1)] max-md:[&_svg]:size-[21px]",
        hideOnMobileIfReactions && "max-md:hidden",
      )}
    >
      <AddReactionIcon />
      <PopperCard
        open={open} 
        anchorEl={buttonRef.current}
        placement="bottom-end"
        allowOverflow={true}
      >
        <LWClickAwayListener onClickAway={() => {
          setOpen(false)
          captureEvent("ultraFeedReactPaletteClosed", {open: false})
        }}>
          <div className="w-[300px] pt-3">
            <UltraFeedReactionsPalette
              getCurrentUserReactionVote={getCurrentUserReactionVote}
              toggleReaction={handleToggleReaction}
            />
          </div>
        </LWClickAwayListener>
      </PopperCard>
    </span>
  </LWTooltip>
}

export default UltraFeedAddReactionButton;
