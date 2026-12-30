import React, { useRef, useState } from "react";
import classNames from "classnames";
import { VotingProps } from "../votes/votingProps";
import { getNormalizedReactionsListFromVoteProps, reactionsListToDisplayedNumbers } from "@/lib/voting/reactionDisplayHelpers";
import { useCurrentUser } from "../common/withUser";
import ReactionIcon from "../votes/ReactionIcon";
import UltraFeedReactionsPalette from "../votes/UltraFeedReactionsPalette";
import ReactionsPalette from "../votes/ReactionsPalette";
import { useNamesAttachedReactionsVoting } from "../votes/lwReactions/NamesAttachedReactionsVoteOnComment";
import LWPopper from "../common/LWPopper";
import LWClickAwayListener from "../common/LWClickAwayListener";
import DetailedReactionOverview from "../votes/lwReactions/DetailedReactionOverview";
import { Card } from "@/components/widgets/Paper";
import { AddReactionIcon } from '../icons/AddReactionIcon';
import HoverOver from "../common/HoverOver";

const REACTS_AND_COUNT_CLASSES = "top-px flex cursor-pointer items-center rounded-[4px] px-1.5 py-0.5 text-[15.08px] leading-none text-ultra-feed-dim transition-[background-color] duration-200 ease-in-out hover:opacity-100";
const OVERVIEW_POPPER_CARD_CLASSES = "w-[374px] rounded-[2px]! p-0 font-sans max-md:w-[304px]";

interface CondensedFooterReactionsSharedProps {
  allowReactions: boolean;
  voteProps: VotingProps<VoteableTypeClient>;
  topIcon: React.ReactNode | null;
  totalReactionCount: number;
  currentUser: UsersCurrent | null;
  toggleReactionMain: (name: string, quote: string | null) => void;
  getCurrentUserReactionVoteMain: ReturnType<typeof useNamesAttachedReactionsVoting>['getCurrentUserReactionVote'];
}

const CondensedFooterReactionsDesktop = ({
  voteProps,
  topIcon,
  totalReactionCount,
  toggleReactionMain,
  getCurrentUserReactionVoteMain,
  allowReactions,
}: CondensedFooterReactionsSharedProps) => {
  const paletteAnchorEl = useRef<HTMLDivElement>(null);
  
  const [showPalettePopup, setShowPalettePopup] = useState(false);

  const handleToggleReactionWithClosePalette = (name: string, quote: string | null) => {
    toggleReactionMain(name, quote);
    setShowPalettePopup(false);
  };

  const overviewContent = (
    <Card className={OVERVIEW_POPPER_CARD_CLASSES}>
      <div className="p-3">
        <DetailedReactionOverview voteProps={voteProps} />
      </div>
    </Card>
  );

  return (
    <div className="flex items-center">
      {totalReactionCount > 0 && (
        <HoverOver
          title={overviewContent}
          clickable
          placement="top-end" 
          tooltip={false}
          hideOnTouchScreens={true}
        >
          <span 
            className={REACTS_AND_COUNT_CLASSES}
          >
            {topIcon}
            {totalReactionCount}
          </span>
        </HoverOver>
      )}
      
      {allowReactions && (
        <>
          <span ref={paletteAnchorEl} >
            <span
              className={classNames(
                "relative top-px ml-4 flex cursor-pointer items-center rounded-[4px] px-1 py-0.5 text-ultra-feed-dim transition-[background-color] duration-200 ease-in-out hover:opacity-100 max-md:opacity-100 [&_svg]:size-5",
                showPalettePopup ? "bg-grey-200 opacity-100" : "opacity-40",
              )}
              onClick={() => setShowPalettePopup(prev => !prev)}
            >
              <AddReactionIcon />
            </span>
          </span>

          {paletteAnchorEl.current && showPalettePopup && (
            <LWPopper open={showPalettePopup} anchorEl={paletteAnchorEl.current} placement="bottom-end" allowOverflow={true} distance={4}>
              <LWClickAwayListener onClickAway={() => setShowPalettePopup(false)}>
                <Card className={OVERVIEW_POPPER_CARD_CLASSES}>
                  <div className="p-3">
                    <ReactionsPalette quote={null} getCurrentUserReactionVote={getCurrentUserReactionVoteMain} toggleReaction={handleToggleReactionWithClosePalette} />
                  </div>
                </Card>
              </LWClickAwayListener>
            </LWPopper>
          )}
        </>
      )}
    </div>
  );
};

const CondensedFooterReactionsMobile = ({
  voteProps,
  topIcon,
  totalReactionCount,
  toggleReactionMain,
  getCurrentUserReactionVoteMain,
  allowReactions,
}: CondensedFooterReactionsSharedProps) => {
  const anchorEl = useRef<HTMLDivElement>(null);
  const [showMobilePopup, setShowMobilePopup] = useState(false);
  const [activeMobileTab, setActiveMobileTab] = useState<'overview' | 'palette'>('overview');
  const [justClosedByClickAway, setJustClosedByClickAway] = useState(false);

  if (!allowReactions && totalReactionCount === 0) {
    return (
      <div className="flex items-center" ref={anchorEl}>
        <HoverOver
          title="Reacting not enabled on this document, e.g. posts"
          placement="top"
          tooltip={true}
        >
          <span
            className="relative top-px flex cursor-not-allowed items-center rounded-[4px] px-1 py-0.5 text-ultra-feed-dim opacity-50 transition-[background-color] duration-200 ease-in-out hover:opacity-100 [&_svg]:size-5"
          >
            <AddReactionIcon />
          </span>
        </HoverOver>
      </div>
    );
  }

  // justClosedByClickAway is used to prevent the popup reopening when you close it on mobile
  const handleClickAway = () => {
    setShowMobilePopup(false);
    setJustClosedByClickAway(true);
    setTimeout(() => setJustClosedByClickAway(false), 50);
  };

  const handleMobilePopupToggle = (targetTab: 'overview' | 'palette') => {
    if (justClosedByClickAway) return;

    if (showMobilePopup) {
      if (activeMobileTab === targetTab) {
        setShowMobilePopup(false);
      } else {
        setActiveMobileTab(targetTab);
      }
    } else {
      setActiveMobileTab(targetTab);
      setShowMobilePopup(true);
    }
  };
  
  const handleToggleReactionWithClose = (name: string, quote: string | null) => {
    toggleReactionMain(name, quote);
    setShowMobilePopup(false);
  };
  
  const mobileTabs: Array<{value: 'overview' | 'palette', label: React.ReactNode}> = [
    { value: 'overview', label: `${totalReactionCount > 0 ? totalReactionCount : ''} Reacts` },
    { value: 'palette', label: <AddReactionIcon /> },
  ];

  return (
    <div ref={anchorEl} className="flex items-center">
      {totalReactionCount > 0 && (
        <span
          className={classNames(
            REACTS_AND_COUNT_CLASSES,
            showMobilePopup && activeMobileTab === 'overview' && "bg-grey-200",
          )}
          onClick={() => handleMobilePopupToggle('overview')}
        >
          {topIcon}
          {totalReactionCount}
        </span>
      )}
      {totalReactionCount === 0 && allowReactions && (
        <span
          className={classNames(
            "relative top-px flex cursor-pointer items-center rounded-[4px] px-1 py-0.5 text-ultra-feed-dim transition-[background-color] duration-200 ease-in-out hover:opacity-100 max-md:opacity-100 [&_svg]:size-5",
            showMobilePopup && activeMobileTab === 'palette' ? "bg-grey-200 opacity-100" : "opacity-40",
          )}
          onClick={() => handleMobilePopupToggle('palette')}
        >
          <AddReactionIcon />
        </span>
      )}
      
      {anchorEl.current && showMobilePopup && (
         <LWPopper open={showMobilePopup} anchorEl={anchorEl.current} placement="bottom-end" allowOverflow={true} distance={4}>
           <LWClickAwayListener onClickAway={handleClickAway}>
             <Card className={OVERVIEW_POPPER_CARD_CLASSES}>
                <div className="mb-0 flex">
                  {mobileTabs.map(tab => (
                    <div 
                      key={tab.value}
                      className={classNames(
                        "flex grow cursor-pointer items-center justify-center border-b-2 px-3 py-2 text-center text-[14px] transition-[color,border-color] duration-200 ease-in-out hover:text-primary [&_svg]:size-5",
                        activeMobileTab === tab.value ? "border-b-primary-main font-semibold text-primary-main" : "border-transparent font-medium text-secondary",
                      )}
                      onClick={() => handleMobilePopupToggle(tab.value)}
                    >
                      {tab.label}
                    </div>
                  ))}
                </div>
                <div className="p-3">
                  {activeMobileTab === 'overview' && totalReactionCount > 0 && (
                    <DetailedReactionOverview voteProps={voteProps} />
                  )}
                  {activeMobileTab === 'palette' && !allowReactions && (
                    <div className="p-4 text-center text-secondary">
                      To leave inline reacts, open the full post
                    </div>
                  )}
                  {activeMobileTab === 'palette' && allowReactions && (
                    <UltraFeedReactionsPalette getCurrentUserReactionVote={getCurrentUserReactionVoteMain} toggleReaction={handleToggleReactionWithClose} />
                  )}
                </div>
             </Card>
           </LWClickAwayListener>
         </LWPopper>
      )}
    </div>
  );
};

interface CondensedFooterReactionsProps {
  voteProps: VotingProps<VoteableTypeClient>;
  allowReactions: boolean;
  className?: string;
}

const CondensedFooterReactions = ({
  voteProps,
  allowReactions,
  className,
}: CondensedFooterReactionsProps) => {
  const currentUser = useCurrentUser();
  
  const { getCurrentUserReactionVote, toggleReaction } = useNamesAttachedReactionsVoting(voteProps);

  const reactionsList = getNormalizedReactionsListFromVoteProps(voteProps);
  const visibleReactionsDisplay = reactionsList?.reacts 
    ? reactionsListToDisplayedNumbers(reactionsList.reacts, currentUser?._id)
    : [];

  const sortedReactions = visibleReactionsDisplay.sort((a, b) => b.numberShown - a.numberShown);
  const totalReactionCount = sortedReactions.reduce((sum, reaction) => sum + reaction.numberShown, 0);

  const showAllReactionIcons = sortedReactions.length <= 2;
  const iconReactions = showAllReactionIcons ? sortedReactions : sortedReactions.slice(0, 1);

  const topIconElement: React.ReactNode | null = sortedReactions.length > 0 && totalReactionCount > 0 ? (
    <div className="relative flex items-center">
      {iconReactions.map(({ react }) => (
        <div key={react} className="relative z-2 flex size-6 items-center justify-center rounded-full border-2 border-grey-0 bg-grey-200 *:scale-90 max-md:size-[26px] [&+&]:z-1 [&+&]:-ml-1">
          <ReactionIcon react={react} />
        </div>
      ))}
      {!showAllReactionIcons && (
        <div className={classNames(
          "relative z-1 flex size-6 items-center justify-center rounded-full border-2 border-grey-0 bg-grey-200 text-[8px] font-semibold text-ultra-feed-dim max-md:size-[26px]",
          // Overlap with the previous icon
          "-ml-2",
        )}>
          •••
        </div>
      )}
    </div>
  ) : null;
  
  const sharedProps: CondensedFooterReactionsSharedProps = {
    allowReactions,
    voteProps,
    topIcon: topIconElement,
    totalReactionCount,
    currentUser,
    toggleReactionMain: toggleReaction, 
    getCurrentUserReactionVoteMain: getCurrentUserReactionVote,
  };

  return (
    <>
      <div className={classNames("max-md:hidden", className)}>
        <CondensedFooterReactionsDesktop {...sharedProps} />
      </div>
      <div className={classNames("md:hidden", className)}>
        <CondensedFooterReactionsMobile {...sharedProps} />
      </div>
    </>
  );
};

export default CondensedFooterReactions;
