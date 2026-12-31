import React from 'react';
import { QuoteLocator, VoteOnReactionType } from '../../../lib/voting/namesAttachedReactions';
import classNames from 'classnames';
import UpArrowIcon from '@/lib/vendor/@material-ui/icons/src/KeyboardArrowUp';

const ReactOrAntireactVote = ({reactionName, quote, netReactionCount, currentUserReaction, setCurrentUserReaction}: {
  reactionName: string
  quote: QuoteLocator|null,
  netReactionCount: number
  currentUserReaction: VoteOnReactionType|null
  setCurrentUserReaction: (reactionName: string, reaction: VoteOnReactionType|null, quote: QuoteLocator|null) => void
}) => {
  const onClick = (reaction: "reacted"|"disagreed") => {
    if (reaction === "reacted") {
      if (currentUserReaction === "created" || currentUserReaction === "seconded") {
        setCurrentUserReaction(reactionName, null, quote);
      } else {
        setCurrentUserReaction(reactionName, "seconded", quote);
      }
    } else {
      if (currentUserReaction === "disagreed") {
        setCurrentUserReaction(reactionName, null, quote);
      } else {
        setCurrentUserReaction(reactionName, "disagreed", quote);
      }
    }
  }

  return <div className="min-w-[55px]">
    <ReactionVoteArrow
      orientation="left"
      onClick={() => onClick("disagreed")}
      className={classNames(currentUserReaction==="disagreed" && "text-error-main")}
    />
    <span className="inline-block align-middle">
      {netReactionCount}
    </span>
    <ReactionVoteArrow
      orientation="right"
      onClick={() => onClick("reacted")}
      className={classNames((currentUserReaction==="created"||currentUserReaction==="seconded") && "text-primary-main")}
    />
  </div>
}

const ReactionVoteArrow = ({orientation, onClick, className}: {
  orientation: "left"|"right",
  onClick: () => void,
  className?: string,
}) => {
  return <span className="text-grey-400">
    <UpArrowIcon
      onClick={onClick}
      className={classNames(
        "size-6 cursor-pointer p-0 align-middle [font-size:inherit]",
        className,
        orientation==="left" && "-mr-1 -rotate-90",
        orientation==="right" && "-ml-1 -rotate-270",
      )}
    />
  </span>
}


export default ReactOrAntireactVote;


