import React from 'react';
import LWTooltip from '@/components/common/LWTooltip';
import ReactionIcon from '@/components/votes/ReactionIcon';
import UsersName from '../UsersName';
import type { ReactionChange } from '@/server/collections/users/karmaChangesGraphQL';

export const NewReactions = ({ reactionChanges }: {
  reactionChanges: ReactionChange[]|null|undefined;
}) => {
  if (!reactionChanges || !reactionChanges.length) {
    return null;
  }
  const distinctReactionTypes = new Set<string>();
  for (let reactionChange of reactionChanges) {
    distinctReactionTypes.add(reactionChange.reactionType);
  }

  return <span className="ml-1.5">
    {[...distinctReactionTypes.keys()].map(reactionType => {
      let disableTooltip = false;

      return <span
        className="ml-0.5"
        key={reactionType}
      >
        <LWTooltip
          title={reactionChanges.filter(r => r.reactionType === reactionType)
            .map((r, i) => <>
              {i > 0 && <>{", "}</>}
              <UsersName documentId={r.userId ?? undefined} />
            </>)}
          disabled={disableTooltip}
        >
          <ReactionIcon react={reactionType} />
        </LWTooltip>
      </span>;
    })}
  </span>;
};
