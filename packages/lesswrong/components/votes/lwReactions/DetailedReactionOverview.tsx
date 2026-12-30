import React, { useMemo } from 'react';
import type { EmojiReactName, QuoteLocator, UserReactInfo, VoteOnReactionType, NamesAttachedReactionsList } from '../../../lib/voting/namesAttachedReactions';
import { getNormalizedReactionsListFromVoteProps } from '@/lib/voting/reactionDisplayHelpers';
import { namesAttachedReactions as masterReactionList } from '../../../lib/voting/reactions';
import type { VotingProps } from '../votingProps';
import { useNamesAttachedReactionsVoting } from './NamesAttachedReactionsVoteOnComment';
import sumBy from 'lodash/sumBy';
import ReactionIcon from "../ReactionIcon";
import ReactOrAntireactVote from "./ReactOrAntireactVote";
import LWTooltip from "../../common/LWTooltip";
import { slugify } from '@/lib/utils/slugify';
import UsersWhoReacted from './UsersWhoReacted';

interface DisplayableReactionItem {
  id: string;
  reactionName: EmojiReactName;
  reactionLabel: string;
  iconComponent: React.ReactNode;
  quote: QuoteLocator | null;
  netCount: number;
  currentUserVote: VoteOnReactionType | null;
  reactions: UserReactInfo[];
}

interface DetailedReactionOverviewProps {
  voteProps: VotingProps<VoteableTypeClient>;
}

const DetailedReactionOverview = ({ voteProps }: DetailedReactionOverviewProps) => {
  const { getCurrentUserReactionVote, setCurrentUserReaction } = useNamesAttachedReactionsVoting(voteProps);

  const normalizedReactionsList = getNormalizedReactionsListFromVoteProps(voteProps);

  const displayItems: DisplayableReactionItem[] = useMemo(() => {
    const allUsedReactsMap: NamesAttachedReactionsList = normalizedReactionsList?.reacts ?? {};
    
    const reactionDetailsMap = Object.fromEntries(
      masterReactionList
        .filter(r => !r.deprecated)
        .map(r => [r.name, r])
    );

    return Object.entries(allUsedReactsMap).flatMap(([reactionName, instancesOfThisType]) => {
      const reactionDetail = reactionDetailsMap[reactionName as EmojiReactName];
      
      if (!reactionDetail || !instancesOfThisType) return [];

      const items: DisplayableReactionItem[] = [];

      const wholeDocInstances = instancesOfThisType.filter(r => !r.quotes || r.quotes.length === 0);
      if (wholeDocInstances.length > 0) {
        items.push({
          id: reactionName,
          reactionName: reactionName as EmojiReactName,
          reactionLabel: reactionDetail.label,
          iconComponent: <ReactionIcon react={reactionName as EmojiReactName} />,
          quote: null,
          netCount: sumBy(wholeDocInstances, r => r.reactType === "disagreed" ? -1 : 1),
          currentUserVote: getCurrentUserReactionVote(reactionName as EmojiReactName, null),
          reactions: wholeDocInstances,
        });
      }

      const quoteInstances = instancesOfThisType.filter(r => r.quotes && r.quotes.length > 0);
      const groupedByQuote = quoteInstances.reduce<Record<string, UserReactInfo[]>>((acc, qi) => {
        const quoteStr = qi.quotes![0];
        if (!acc[quoteStr]) {
          acc[quoteStr] = [];
        }
        acc[quoteStr].push(qi);
        return acc;
      }, {});

      const quoteItems = Object.entries(groupedByQuote).map(([quote, reactions]) => {
        const quoteLocator = quote as QuoteLocator;
        return {
          id: `${reactionName}-${slugify(quoteLocator)}`,
          reactionName: reactionName as EmojiReactName,
          reactionLabel: reactionDetail.label,
          iconComponent: <ReactionIcon react={reactionName as EmojiReactName} />,
          quote: quoteLocator,
          netCount: sumBy(reactions, r => r.reactType === "disagreed" ? -1 : 1),
          currentUserVote: getCurrentUserReactionVote(reactionName as EmojiReactName, quoteLocator),
          reactions: reactions,
        };
      });

      return [...items, ...quoteItems];
    });
  }, [normalizedReactionsList, getCurrentUserReactionVote]);
  
  return (
    <div className="max-h-[400px] max-w-[450px] overflow-y-auto">
      {displayItems.length === 0 && <p>No reactions yet.</p>}
      {displayItems.map((item) => (
        <div key={item.id} className="px-0 py-1.5 last:border-b-0">
          <div className="flex items-center justify-between">
            <div className="mr-2 flex min-w-0 grow items-center pl-1">
              {item.iconComponent}
              <div className="ml-2 flex flex-col overflow-hidden">
                {item.quote ? (
                  <LWTooltip title={`${item.reactionLabel} on: "${item.quote}"`} placement="top-start">
                    <span className="line-clamp-2 text-[0.9em] text-ellipsis text-primary">{item.quote}</span>
                  </LWTooltip>
                ) : (
                  <LWTooltip title={item.reactionLabel} placement="top-start">
                    <span className="line-clamp-2 font-bold text-ellipsis text-primary">{item.reactionLabel}</span>
                  </LWTooltip>
                )}
              </div>
            </div>
            <div className="shrink-0">
              <ReactOrAntireactVote
                reactionName={item.reactionName}
                quote={item.quote}
                netReactionCount={item.netCount}
                currentUserReaction={item.currentUserVote}
                setCurrentUserReaction={(name, vote) => setCurrentUserReaction(name, vote, item.quote)}
              />
            </div>
          </div>
          {item.reactions && item.reactions.length > 0 && (
            <div className="mt-1 pl-[30px] text-[12px] text-grey-500">
              <UsersWhoReacted reactions={item.reactions} />
            </div>
          )}
        </div>
      ))}
    </div>
  );

};

export default DetailedReactionOverview;
