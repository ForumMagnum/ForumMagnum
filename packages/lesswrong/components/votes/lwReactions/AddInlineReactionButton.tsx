import React, { useRef, useState } from "react";
import { useNamesAttachedReactionsVoting } from "./NamesAttachedReactionsVoteOnComment";
import { VotingProps } from "../votingProps";
import { QuoteLocator } from "../../../lib/voting/namesAttachedReactions";
import classNames from "classnames";
import LWTooltip from "../../common/LWTooltip";
import ForumIcon from "../../common/ForumIcon";
import ReactionsPalette from "../ReactionsPalette";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles('AddInlineReactionButton', (theme: ThemeType) => ({
  container: {
    position: "relative",
  },
  tooltip: {
    height: 38,
  },
  icon: {
    borderRadius: 8,
    padding: '7px 8px',
    // Icons have 24 px font size; gives it enough room for padding while still maintaing proper icon size
    width: '1.666em',
    height: '1.666em',
  },
  enabled: {
    cursor: "pointer",
    "&:hover": {
      background: theme.palette.panelBackground.darken08,
    },
  },
  disabled: {
    opacity: .25
  },
  palette: {
    fontFamily: theme.typography.commentStyle.fontFamily,
    backgroundColor: theme.palette.background.pageActiveAreaBackground,
    boxShadow: theme.shadows[2],
    paddingTop: 12,
    maxWidth: 350,
    position: "absolute",
    left: 0,
    top: -30,
  }
}))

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
  const classes = useStyles(styles);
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

  return <span className={classNames(classes.container, wrapperClassName)}>
    <LWTooltip
      disabled={open}
      title={<InlineReactionTooltip disabled={disabled}/>}
      className={classes.tooltip}
    >
      <span
        ref={buttonRef}
      >
        {/* This needs to trigger on mouse down, not on click, because in Safari
          * (specifically), clicking outside of a text selection deselects on
          * press, which makes the button disappear.
          */}
        {!open && <ForumIcon icon="AddReaction" onMouseDown={handleOpen} className={classNames(classes.icon, disabled ? classes.disabled : classes.enabled, iconClassName)}/>}
      </span>
    </LWTooltip>
    {open && <div className={classNames(classes.palette, paletteClassName)}>
      <ReactionsPalette
        getCurrentUserReactionVote={getCurrentUserReactionVote}
        toggleReaction={handleToggleReaction}
        quote={quote} 
      />
    </div>}
  </span>
}

export default AddInlineReactionButton;


