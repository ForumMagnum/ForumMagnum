import React, { useContext, useRef } from 'react';
import { QuoteLocator, NamesAttachedReactionsList } from '@/lib/voting/namesAttachedReactions';
import { getNormalizedReactionsListFromVoteProps } from '@/lib/voting/reactionDisplayHelpers';
import classNames from 'classnames';
import { HoveredReactionListContext, InlineReactVoteContext, SetHoveredReactionContext } from './HoveredReactionContextProvider';
import sumBy from 'lodash/sumBy';
import { useHover } from '@/components/common/withHover';
import { defaultInlineReactsMode, type InlineReactsMode, SideItemVisibilityContext } from '@/components/dropdowns/posts/SetSideItemVisibility';
import ReactionIcon from "../ReactionIcon";
import InlineReactHoverInfo from "./InlineReactHoverInfo";
import { SideItem } from "../../contents/SideItems";
import LWTooltip from "../../common/LWTooltip";
import SideItemLine from "../../contents/SideItemLine";
import { useLocation } from '@/lib/routeUtil';
import LWPopper from '@/components/common/LWPopper';

export const InlineReactHoverableHighlight = ({quote, reactions, isSplitContinuation=false, children, invertColors=false}: {
  quote: QuoteLocator,
  reactions: NamesAttachedReactionsList,
  isSplitContinuation?: boolean
  children: React.ReactNode,
  invertColors?: boolean,
}) => {
  const quotedTextAnchorRef = useRef<HTMLSpanElement>(null);
  
  const hoveredReactions = useContext(HoveredReactionListContext);
  const voteProps = useContext(InlineReactVoteContext);

  const isHovered = hoveredReactions
    && Object.keys(reactions).some(reaction =>
      hoveredReactions.find(r=>r.reactionName===reaction && (r.quote === quote || r.quote === null))
    );

  const setHoveredReaction = useContext(SetHoveredReactionContext);

  function updateHoveredReactions(isHovered: boolean) {
    for (const [reactionName, documentReactionInfo] of Object.entries(reactions)) {
      if (documentReactionInfo) {
        for (const { quotes } of documentReactionInfo) {
          const [reactQuote] = quotes ?? [];
          if (quote === reactQuote) {
            setHoveredReaction?.({ isHovered, quote: reactQuote, reactionName });
          }
        }
      }
    }
  }

  const hoverEnterLeaveEventHandlers = {
    onEnter: () => updateHoveredReactions(true),
    onLeave: () => updateHoveredReactions(false)
  };
  const { eventHandlers: sideItemLineEventHandlers, hover: sideItemLineHover } = useHover(hoverEnterLeaveEventHandlers);
  const { eventHandlers: iconsEventHandlers } = useHover(hoverEnterLeaveEventHandlers);
  
  const visibilityMode = useContext(SideItemVisibilityContext)?.inlineReactsMode ?? defaultInlineReactsMode;
  let sideItemIsVisible = getSideItemVisibility(visibilityMode, reactions);
  
  // In the DM inbox, inline reacts can be rendered just fine, since they aren't actually "side" items that'd be off-screen
  const { pathname } = useLocation();
  const isInbox = pathname.startsWith("/inbox");

  if (!voteProps) {
    return <>{children}</>
  }

  const normalizedReactions = getNormalizedReactionsListFromVoteProps(voteProps)?.reacts ?? {};
  // In netPositive mode, hide the icons of reactions on this span that have
  // been anti-reacted down to zero or below, even if other reactions on the
  // same span are positive. (They're still listed in the hover info.)
  const reactionsUsed = Object.keys(normalizedReactions).filter(react =>
    normalizedReactions[react]?.some(r=>r.quotes?.includes(quote))
    && (visibilityMode !== "netPositive" || quoteReactHasPositiveScore(reactions, react))
  );
  
  return <>
    <span ref={quotedTextAnchorRef} className={classNames(
      isHovered && (invertColors ? "bg-grey-alpha/40" : "bg-grey-alpha/10"),
    )}>
      {!isSplitContinuation && sideItemIsVisible && <SideItem options={{format: "icon"}}>
        {!isInbox && <span {...sideItemLineEventHandlers}>
          <SideItemLine colorClass="bg-panel-review-gold"/>
        </span>}

        <span {...iconsEventHandlers} className={classNames(
          "ml-1 px-1 opacity-50",
          !isInbox && "hidden sm:inline-block",
        )}>
          {reactionsUsed.map(r => <span key={r}>
            <LWTooltip
              title={<InlineReactHoverInfo
                quote={quote}
                reactions={reactions}
                voteProps={voteProps}
              />}
              placement="bottom-start"
              tooltip={false}
              flip={true}
              inlineBlock={false}
              clickable={true}
            >
              <ReactionIcon react={r}/>
            </LWTooltip>
          </span>)}
        </span>
      </SideItem>}
      {children}
    </span>

    {sideItemLineHover && <LWPopper
      anchorEl={quotedTextAnchorRef.current}
      open={sideItemLineHover}
      placement="bottom-start"
      flip
    >
      <InlineReactHoverInfo
        quote={quote}
        reactions={reactions}
        voteProps={voteProps}
      />
    </LWPopper>}
  </>;
}

function getSideItemVisibility(visibilityMode: InlineReactsMode, reactions: NamesAttachedReactionsList) {
  // (reactions is already filtered by quote, we don't have to filter it again for this)
  const anyPositive = atLeastOneQuoteReactHasPositiveScore(reactions);

  switch(visibilityMode) {
    case "hidden":      return false;
    case "netPositive": return anyPositive;
    case "all":         return true;
  }
}

function atLeastOneQuoteReactHasPositiveScore(reactions: NamesAttachedReactionsList): boolean {
  if (!reactions) {
    return false;
  }
  
  return Object.keys(reactions).some(react => quoteReactHasPositiveScore(reactions, react));
}

function quoteReactHasPositiveScore(reactions: NamesAttachedReactionsList, react: string): boolean {
  const netReaction = sumBy(reactions[react], r => r.reactType==="disagreed" ? -1 : 1);
  return netReaction > 0;
}

export default InlineReactHoverableHighlight;


