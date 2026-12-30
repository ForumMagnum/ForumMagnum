import React from 'react';
import { TagLens } from '@/lib/arbital/useTagLenses';
import { MAIN_TAB_ID } from "@/lib/collections/tags/constants";
import { getVotingSystemByName } from "@/lib/voting/getVotingSystem";
import classNames from 'classnames';
import { ReactionsAndLikesVote } from "../../votes/lwReactions/ReactionsAndLikesVote";

export const LensTabBar = ({lenses, selectedLens, switchLens, getSelectedLensUrlPath}: {
  lenses: TagLens[],
  selectedLens: TagLens|undefined,
  switchLens: (lensId: string) => void,
  getSelectedLensUrlPath: (lensId: string) => string,
}) => {
  if (!(lenses.length > 1)) return null;

  // Sort lenses: main tab first, then by baseScore descending
  const sortedLenses = [...lenses].sort((a, b) => {
    if (a._id === MAIN_TAB_ID) return -1;
    if (b._id === MAIN_TAB_ID) return 1;
    return (b.baseScore ?? 0) - (a.baseScore ?? 0);
  });

  // There are some extra nested divs here, because this was rewritten from using the MUI Tabs/Tab components,
  // and keeping the same structure was an easy way to reproduce the same behavior. In theory it could be collapsed
  return (
    <div className="min-h-12 overflow-hidden">
      <div className="flex flex-wrap-reverse gap-1 max-md:flex-row max-md:gap-0.5 md:items-end">
        {sortedLenses.map(lens => <LensTab
          key={lens._id}
          lens={lens}
          switchLens={switchLens}
          isSelected={selectedLens?._id === lens._id}
          getSelectedLensUrlPath={getSelectedLensUrlPath}
        />)}
      </div>
    </div>
  );
}

// We need to pass through all of the props that Tab accepts in order to maintain the functionality of Tab switching/etc
const LensTab = ({ lens, isSelected, getSelectedLensUrlPath, switchLens }: {
  lens: TagLens,
  isSelected: boolean,
  getSelectedLensUrlPath: (lensId: string) => string,
  switchLens: (lensId: string) => void,
}) => {
  if (!lens) return null;

  const label = <div key={lens._id} className={classNames(
    "flex min-h-12 flex-row items-center justify-center max-md:h-min",
    !lens.tabSubtitle && "md:pb-[3px]",
  )}>
    <div className="flex flex-col items-start">
      <span className={classNames(
        "type-subtitle mb-0 text-left leading-[1.2em] normal-case",
        lens.deleted && "line-through",
      )}>{lens.tabTitle}</span>
      {lens.tabSubtitle && <span className={classNames(
        "type-subtitle text-left text-[1em] leading-[1.2em] font-normal normal-case max-md:mb-px max-md:block max-md:w-fit",
        lens.deleted && "line-through",
      )}>{lens.tabSubtitle}</span>}
    </div>
    <TagOrLensLikeButton lens={lens} isSelected={isSelected} className="mt-1 ml-2"/>
  </div>;
  
  // In the case where the user is cmd-clicking to open a link in a new tab (or doing something other than just clicking), we want to prevent the tab from being selected
  // The way we accomplish this is by wrapping the tab in an anchor tag, and then checking if the click was a special click (cmd-click, shift-click, etc.)
  // If it was, we let the click event propagate to the anchor tag as normal, while not passing the tab's onChange and onClick handlers to it, to avoid the tab being selected
  // Otherwise (if it was a regular click), we stop the click event from propagating to prevent it from reaching the anchor tag and manually call the tab's onChange and onClick handlers
  // This is pretty dumb and we should probably just rewrite lens tabs to not use MUI's Tab/Tabs.
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const specialClick = e.ctrlKey || e.shiftKey || e.metaKey || e.altKey || e.button !== 0;
    if (specialClick) {
      return;
    }

    e.stopPropagation();
    e.preventDefault();
    switchLens(lens._id);
  };

  // There are a lot of extra nested divs and spans here, because this was rewritten from using the MUI Tabs/Tab components,
  // and keeping the same structure was an easy way to reproduce the same behavior. In theory it could be collapsed
  return (
    <a href={getSelectedLensUrlPath(lens._id)} onClick={handleClick}>
      <div className={classNames(
        "flex flex-col gap-1 max-md:gap-0",
        // This prevents the content of the tab from overflowing the tab container on mobile in some edge cases
        // It needs to be `fit-content` rather than `min-content` because `min-content` doesn't work on Mobile Safari, for some reason
        "max-md:max-w-[40%] max-md:min-w-fit",
        // TODO: maybe have a conditional flex-grow for 2 vs. 3+ lens tabs
        "max-md:grow",
      )}>
        <span className={classNames(
          "m-0 inline-flex min-h-12 max-w-[264px] min-w-max shrink-0 cursor-pointer appearance-none items-center justify-center rounded-none rounded-t-[6px] align-middle font-medium whitespace-normal no-underline outline-none select-none [-webkit-tap-highlight-color:transparent] max-md:h-full max-md:min-h-auto max-md:py-0.5 md:border md:border-transparent",
          isSelected ? "relative overflow-hidden bg-transparent" : "bg-grey-alpha/10 opacity-70 dark:bg-grey-alpha/15",
          // This entire block is to get us a rounded border with a gradient fade to the bottom, while keeping the lens the same height as the non-selected ones
          isSelected && "md:before:pointer-events-none md:before:absolute md:before:inset-0 md:before:rounded-t-[6px] md:before:border-t md:before:border-r md:before:border-b-0 md:before:border-l md:before:border-grey-400 md:before:mask-[linear-gradient(to_bottom,var(--lw-color-grey-alpha)_0%,transparent_100%)]",
        )}>
          <span className="inline-flex w-full flex-col items-center justify-center">
            <span className="-mb-px px-3 pt-[3px] pb-0 max-md:-mt-0.5 max-md:w-full max-md:px-1.5 max-md:pt-0">
              {label}
            </span>
          </span>
        </span>
      </div>
    </a>
  );
};

export const TagOrLensLikeButton = ({lens, isSelected, stylingVariant, className}: {
  lens: TagLens,
  isSelected: boolean,
  stylingVariant?: "default" | "buttonRow",
  className?: string,
}) => {
  const lensVotingSystem = getVotingSystemByName("reactionsAndLikes");
  const isMainLens = (lens._id === MAIN_TAB_ID);

  return <ReactionsAndLikesVote
    document={isMainLens ? {
      ...lens,
      //HACK: For the main lens we put a placeholder _id (see `getDefaultLens`). Put it back to make an object close-enough to a TagBasicInfo that it will work for voting.
      _id: lens.parentDocumentId,
    } : lens}
    collectionName={isMainLens ? "Tags" : "MultiDocuments"}
    votingSystem={lensVotingSystem}
    isSelected={isSelected}
    stylingVariant={stylingVariant}
    className={className}
  />
}


