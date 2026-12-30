import React, { useState} from 'react';
import { EmojiReactName, QuoteLocator, VoteOnReactionType } from '../../lib/voting/namesAttachedReactions';
import { NamesAttachedReactionType } from '../../lib/voting/reactions';
import classNames from 'classnames';
import type { Placement as PopperPlacementType } from "popper.js"
import ReactionIcon from "./ReactionIcon";
import LWTooltip from "../common/LWTooltip";
import ReactionDescription from "./lwReactions/ReactionDescription";
import { getCuratedActiveReactions } from '../../lib/voting/curatedReactionsList';

const ReactTooltip = ({ reaction }: { reaction: NamesAttachedReactionType }) => {
  return <div className="flex items-center justify-between pr-2">
   <div className="mr-3 p-2 [&_img]:[--reaction-opacity:1]!">
      <ReactionIcon inverted={true} react={reaction.name} size={40}/>
    </div>
    <div>
      <span className="text-[15px]">{reaction.label}</span>
      <ReactionDescription reaction={reaction} />
    </div>
  </div>
}

interface ListReactButtonProps {
  getCurrentUserReactionVote: (name: EmojiReactName, quote: QuoteLocator|null) => VoteOnReactionType|null;
  toggleReaction: (reactionName: string, quote: QuoteLocator|null) => void;
  reaction: NamesAttachedReactionType;
  placement?: PopperPlacementType;
  size?: number;
  quote: QuoteLocator|null;
}

const ListReactButton: React.FC<ListReactButtonProps> = ({
  getCurrentUserReactionVote,
  toggleReaction,
  reaction,
  placement = "left",
  size = 18,
  quote
}) => {
    const currentUserVote = getCurrentUserReactionVote(reaction.name, quote);
    return <LWTooltip
      key={reaction.name} placement={placement}
      title={<ReactTooltip reaction={reaction} />}
    >
      <div className="mb-px flex w-[140px] cursor-pointer items-center hover:bg-panel-darken04"
        onClick={_ev => toggleReaction(reaction.name, quote)}
        key={reaction.name}
      >
        <span className={classNames(
          "m-px p-[3px]",
          (currentUserVote==="created" || currentUserVote==="seconded") && "rounded-[6px] bg-panel-darken10",
          currentUserVote==="disagreed" && "rounded-[6px] bg-selected-anti-reaction",
        )}>
          <ReactionIcon react={reaction.name} size={size}/>
        </span>
        <span className="mx-2.5 flex grow items-center justify-between align-middle text-[13px] whitespace-pre-wrap">
          {reaction.label}
        </span>
      </div>
    </LWTooltip>
}

const UltraFeedReactionsPalette = ({
  getCurrentUserReactionVote,
  toggleReaction,
}: {
  getCurrentUserReactionVote: (name: EmojiReactName, quote: QuoteLocator | null) => VoteOnReactionType | null;
  toggleReaction: (reactionName: string, quote: QuoteLocator | null) => void;
}) => {
  const [searchText,setSearchText] = useState("");
  
  const reactionsToShow = getCuratedActiveReactions(searchText);

  return <div>
    <input
      type="text" className="mb-2 w-full rounded-sm border border-grey-alpha/10 bg-panel-default p-1 focus:border focus:border-grey-alpha/20"
      value={searchText}
      placeholder="Search reactions"
      onChange={(ev) => {
        setSearchText(ev.currentTarget.value)
      }}
    />
    <div className="mt-2 flex max-h-[260px] w-full flex-wrap justify-around gap-y-0.5 overflow-y-scroll">
      {reactionsToShow.map((reaction, idx) => {
        // Slightly alternate tooltip placement to avoid obscuring UI
        const placement: PopperPlacementType = (idx % 2 === 0) ? "left" : "right";
        return <ListReactButton
          getCurrentUserReactionVote={getCurrentUserReactionVote}
          toggleReaction={toggleReaction}
          reaction={reaction}
          placement={placement}
          size={18}
          quote={null}
          key={idx}
        />;
      })}
    </div>
  </div>
}


export default UltraFeedReactionsPalette; 
