import React, { useRef, useState } from "react";
import { useNamesAttachedReactionsVoting } from "./NamesAttachedReactionsVoteOnComment";
import { VotingProps } from "../votingProps";
import { QuoteLocator } from "../../../lib/voting/namesAttachedReactions";
import classNames from "classnames";
import LWTooltip from "../../common/LWTooltip";
import ForumIcon from "../../common/ForumIcon";
import ReactionsPalette from "../ReactionsPalette";

export const InlineReactionTooltip = ({disabled}: {
  disabled?: boolean,
}) => {
  return <div>
    <p>Click to react to the selected text</p>
    {disabled && <p><em>You need to select a unique snippet.<br/>Please select more text until the snippet is unique</em></p>}
  </div>
}

const AddInlineReactionButton = ({voteProps, quote, disabled, wrapperClassName, iconClassName, paletteClassName}: {
  voteProps: VotingProps<VoteableTypeClient>,
  quote: QuoteLocator|null,
  disabled?: boolean,
  wrapperClassName?: string,
  iconClassName?: string,
  paletteClassName?: string,
}) => {
  const [open,setOpen] = useState(false);
  const buttonRef = useRef<HTMLElement|null>(null);
  const { getCurrentUserReactionVote, toggleReaction } = useNamesAttachedReactionsVoting(voteProps);
  
  const handleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!disabled) {
      setOpen(true)
    }
  }

  const handleToggleReaction = (reaction: string, quote: QuoteLocator) => {
    setOpen(false)
    toggleReaction(reaction, quote)
  }

  return <span className={classNames("relative", wrapperClassName)}>
    <LWTooltip
      disabled={open}
      title={<InlineReactionTooltip disabled={disabled}/>}
      className="h-[38px]"
    >
      <span
        ref={buttonRef}
      >
        {/* This needs to trigger on mouse down, not on click, because in Safari
          * (specifically), clicking outside of a text selection deselects on
          * press, which makes the button disappear.
          */}
        {!open && <ForumIcon icon="AddReaction" onMouseDown={handleOpen} className={classNames(
          "rounded-[8px] px-2 py-[7px]",
          // Icons have 24 px font size; gives it enough room for padding while still maintaing proper icon size
          "size-[1.666em]",
          disabled ? "opacity-25" : "cursor-pointer hover:bg-panel-darken08",
          iconClassName,
        )}/>}
      </span>
    </LWTooltip>
    {open && <div className={classNames(
      "absolute -top-[30px] left-0 max-w-[350px] bg-page-active-area-background pt-3 font-sans shadow-[0_1px_5px_0_light-dark(rgba(0,0,0,0.2),rgba(255,255,255,0.2)),0_2px_2px_0_light-dark(rgba(0,0,0,0.14),rgba(255,255,255,0.14)),0_3px_1px_-2px_light-dark(rgba(0,0,0,0.12),rgba(255,255,255,0.12))]",
      paletteClassName,
    )}>
      <ReactionsPalette
        getCurrentUserReactionVote={getCurrentUserReactionVote}
        toggleReaction={handleToggleReaction}
        quote={quote} 
      />
    </div>}
  </span>
}

export default AddInlineReactionButton;


