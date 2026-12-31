import React, { useRef } from 'react';
import type { NamesAttachedReactionsMessageBottomProps } from '@/lib/voting/votingSystemTypes';
import { reactionsListToDisplayedNumbers, getNormalizedReactionsListFromVoteProps } from '@/lib/voting/reactionDisplayHelpers';
import { useCurrentUserId } from '../../common/withUser';
import { AddReactionButton, HoverableReactionIcon } from './NamesAttachedReactionsVoteOnComment';
import classNames from 'classnames';
import AddInlineReactionButton from './AddInlineReactionButton';

const NamesAttachedReactionsMessageBottom = ({
  voteProps,
  invertColors = false,
  isCurrentUser = false,
  showReactionButton = false,
  selection,
}: NamesAttachedReactionsMessageBottomProps) => {
  const currentUserId = useCurrentUserId();
  const reactionRowRef = useRef<HTMLDivElement | null>(null);

  const reactionsList = getNormalizedReactionsListFromVoteProps(voteProps);
  const visibleReactionsDisplay = reactionsListToDisplayedNumbers(reactionsList?.reacts ?? null, currentUserId);

  const nonQuoteReactions = visibleReactionsDisplay.filter(r => !reactionsList?.reacts?.[r.react]?.every(r => r.quotes?.length));

  const reactionRowContainerClass = classNames(
    isCurrentUser ? "bg-grey-200" : "bg-grey-700",
    nonQuoteReactions.length === 1 ? "rounded-[50%]" : "flex rounded-[13px]",
  );

  return (
    <>
      {nonQuoteReactions.length > 0 && (
        <div className="absolute right-2 -bottom-2.5 z-reactions-footer flex items-center" ref={reactionRowRef}>
          <div className={reactionRowContainerClass}>
            {nonQuoteReactions.map(({ react, numberShown }) => (
              <HoverableReactionIcon
                key={react}
                reactionRowRef={reactionRowRef}
                react={react}
                numberShown={numberShown}
                voteProps={voteProps}
                invertColors={!invertColors}
                quote={null}
                style="message"
                footerReactionClassName="flex! size-5! cursor-pointer items-center justify-center rounded-full leading-none"
              />
            ))}
          </div>
        </div>
      )}

      <div
        className={classNames(
          "absolute -top-2.5 -right-2.5 z-reactions-footer flex size-6 items-center justify-center rounded-full bg-paper transition-opacity duration-200 ease-in-out",
          showReactionButton ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        {selection
          ? <AddInlineReactionButton  
              voteProps={voteProps}
              quote={selection.text}
              disabled={selection.disabled}
              wrapperClassName="h-5"
              iconClassName="size-5! rounded-full p-0! opacity-15! hover:bg-transparent"
              paletteClassName={isCurrentUser ? "top-0 -right-2.5 left-auto" : "top-0 right-auto -left-2.5!"}
            />
          : <AddReactionButton title="Add reaction" voteProps={voteProps} />
        }
      </div>
    </>
  );
};

export default NamesAttachedReactionsMessageBottom;
