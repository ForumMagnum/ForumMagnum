import React from 'react';
import type { EmojiReactName, UserReactInfo } from '../../../lib/voting/namesAttachedReactions';
import { VotingProps } from '../votingProps';
import { getNamesAttachedReactionsByName } from '../../../lib/voting/reactions';
import { useNamesAttachedReactionsVoting } from './NamesAttachedReactionsVoteOnComment';
import filter from 'lodash/filter';
import sumBy from 'lodash/sumBy';
import UsersWhoReacted from "./UsersWhoReacted";
import ReactOrAntireactVote from "./ReactOrAntireactVote";
import ReactionDescription from "./ReactionDescription";
import ReactionIcon from "../ReactionIcon";

const ReactionHoverTopRow = ({reactionName, userReactions, showNonInlineVoteButtons, voteProps}: {
  reactionName: EmojiReactName
  userReactions: UserReactInfo[],
  showNonInlineVoteButtons: boolean,
  voteProps: VotingProps<VoteableTypeClient>,
}) => {
  const nonInlineReactions = filter(userReactions, r => !(r.quotes?.length));
  const nonInlineNetReactionCount = sumBy(nonInlineReactions, r => r.reactType==="disagreed"?-1:1);
  const { getCurrentUserReactionVote, setCurrentUserReaction } = useNamesAttachedReactionsVoting(voteProps);

  return <div className="flex cursor-pointer items-center rounded-[4px] py-2 pr-2 pl-3 hover:bg-panel-darken04">
    <ReactionIcon react={reactionName} size={30}/>
    <div className="max-w-[205px] grow pl-2.5">
      <span className="mr-2.5 mb-1 inline-block min-w-[70px] align-middle">
        {getNamesAttachedReactionsByName(reactionName).label}
      </span>
      
      <ReactionDescription
        reaction={getNamesAttachedReactionsByName(reactionName)}
        className="mb-2 text-[11px] [&_em]:hidden"
      />
      <UsersWhoReacted reactions={nonInlineReactions} wrap showTooltip={false}/>
    </div>
    {showNonInlineVoteButtons && <ReactOrAntireactVote
      reactionName={reactionName}
      quote={null}
      netReactionCount={nonInlineNetReactionCount}
      currentUserReaction={getCurrentUserReactionVote(reactionName, null)}
      setCurrentUserReaction={setCurrentUserReaction}
    />}
  </div>
}

export default ReactionHoverTopRow;

