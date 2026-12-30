import React from 'react';
import type { EmojiReactName, QuoteLocator, UserReactInfo, VoteOnReactionType } from '../../../lib/voting/namesAttachedReactions';
import { getNormalizedReactionsListFromVoteProps } from '@/lib/voting/reactionDisplayHelpers';
import { useNamesAttachedReactionsVoting } from './NamesAttachedReactionsVoteOnComment';
import sumBy from 'lodash/sumBy';
import type { VotingProps } from '../votingProps';
import type { ContentItemBodyImperative } from '../../contents/contentBodyUtil';
import ReactOrAntireactVote from "./ReactOrAntireactVote";
import UsersWhoReacted from "./UsersWhoReacted";

const ReactionQuotesHoverInfo = ({react, quote, voteProps, commentBodyRef}: {
  react: EmojiReactName,
  quote: QuoteLocator,
  voteProps: VotingProps<VoteableTypeClient>,
  commentBodyRef?: React.RefObject<ContentItemBodyImperative|null>|null,
}) => {
  const normalizedReactions = getNormalizedReactionsListFromVoteProps(voteProps);

  const reactionsOfType: UserReactInfo[] = normalizedReactions?.reacts?.[react] ?? [];
  const reactionsToQuote = reactionsOfType.filter(r => r.quotes?.[0] === quote);

  const { getCurrentUserReactionVote, setCurrentUserReaction } = useNamesAttachedReactionsVoting(voteProps);

  function handleHoverQuote (quote: string) {
    // TODO
  }

  function handleLeaveQuote () {
    // TODO
  }

  if (!reactionsToQuote.length) return null

  const netQuoteReactionCount = sumBy(reactionsToQuote, (reaction) => reaction.reactType==="disagreed"?-1:1)
  const setCurrentUserQuoteReaction = (reactionName: EmojiReactName, reaction: VoteOnReactionType) => setCurrentUserReaction(reactionName, reaction, quote);

  return <div>
    <div key={quote} className="border-t border-grey-alpha/10 py-2 pr-2 pl-3 hover:bg-panel-darken04">
      <div className="relative flex items-center justify-between" onMouseEnter={() => handleHoverQuote(quote)} onMouseLeave={() => handleLeaveQuote()}>
        <div className="max-w-[205px] truncate">
          <div className="mb-1.5 max-h-[2em] overflow-hidden text-ellipsis">
            {quote.trim()}
          </div>
          <div className="text-[12px] text-grey-500">
            <UsersWhoReacted reactions={reactionsToQuote} />
          </div>
        </div>
        <ReactOrAntireactVote
          reactionName={react}
          currentUserReaction={getCurrentUserReactionVote(react, quote)}
          netReactionCount={netQuoteReactionCount}
          quote={quote}
          setCurrentUserReaction={setCurrentUserQuoteReaction}
        />
      </div>
    </div>
  </div>
}


export default ReactionQuotesHoverInfo;


