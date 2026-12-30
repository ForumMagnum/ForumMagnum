import React, { useContext, useLayoutEffect, useMemo, useRef } from 'react';
import type { State } from '@popperjs/core';
import CommentIcon from '@/lib/vendor/@material-ui/icons/src/ModeComment';
import { AnalyticsContext, useTracking } from '@/lib/analyticsEvents';
import { QuoteLocator } from '@/lib/voting/namesAttachedReactions';
import { CommentOnSelectionContext } from '@/components/comments/CommentOnSelection';
import ForumIcon from '@/components/common/ForumIcon';
import LWPopper from '@/components/common/LWPopper';
import LWClickAwayListener from '@/components/common/LWClickAwayListener';
import ReactionsPalette from '../ReactionsPalette';
import { VotingProps } from '../votingProps';
import { useNamesAttachedReactionsVoting } from './NamesAttachedReactionsVoteOnComment';

const BUTTON_CLASSES = "flex size-11 cursor-pointer items-center justify-center rounded-[4px] border-none bg-transparent p-0 text-inherit hover:bg-panel-darken08 disabled:opacity-25";

function preserveSelection(event: React.PointerEvent) {
  // Safari clears native selections on press, before a click can be handled.
  event.preventDefault();
}

function rangeToBlockquoteHTML(range: Range): string {
  const container = document.createElement('div');
  container.appendChild(range.cloneContents());
  return `<blockquote>${container.innerHTML}</blockquote><p></p>`;
}

const MobilePostSelectionToolbar = ({range, quote, voteProps, disabled, paletteOpen, onPaletteOpen, onClose}: {
  range: Range,
  quote: string,
  voteProps: VotingProps<VoteableTypeClient>,
  disabled: boolean,
  paletteOpen: boolean,
  onPaletteOpen: (open: boolean) => void,
  onClose: () => void,
}) => {
  const onClickComment = useContext(CommentOnSelectionContext);
  const { captureEvent } = useTracking();
  const { getCurrentUserReactionVote, toggleReaction } = useNamesAttachedReactionsVoting(voteProps);
  const selectionHtml = useMemo(() => rangeToBlockquoteHTML(range), [range]);
  const popupRef = useRef<HTMLDivElement | null>(null);
  const updateRef = useRef<(() => Promise<Partial<State>>) | null>(null);

  useLayoutEffect(() => {
    const popup = popupRef.current;
    if (!popup) return;
    // Popper listens for scrolling/resizing the window, but does not observe
    // changes to the popup itself (opening the picker, searching, Show All) or
    // the page height (e.g. comments loading below a bottom-positioned popper).
    const observer = new ResizeObserver(() => {
      void updateRef.current?.();
    });
    observer.observe(popup);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, []);

  const comment = () => {
    captureEvent('commentOnSelectionClicked');
    onClickComment?.(selectionHtml);
    onClose();
  };

  const react = (reaction: string, selectedQuote: QuoteLocator | null) => {
    toggleReaction(reaction, selectedQuote);
    onClose();
  };

  // Range is a Popper virtual element: its bounding rect follows the selected
  // text when the page scrolls or reflows. Popper keeps both views on screen.
  // Prefer below the selection to avoid iOS's native selection menu above it.
  return <LWPopper
    open
    anchorEl={range}
    placement="bottom"
    distance={12}
    overflowPadding={8}
    preventOverflowOnBothAxes={paletteOpen}
    updateRef={updateRef}
  >
    <div ref={popupRef}>
      {paletteOpen ? <LWClickAwayListener onClickAway={onClose}>
        <div className="max-h-[calc(100dvh_-_16px)] w-[min(350px,calc(100vw_-_16px))] overflow-y-auto rounded-[8px] bg-page-active-area-background pt-3 shadow-[0_1px_5px_0_light-dark(rgba(0,0,0,0.2),rgba(255,255,255,0.2)),0_2px_2px_0_light-dark(rgba(0,0,0,0.14),rgba(255,255,255,0.14)),0_3px_1px_-2px_light-dark(rgba(0,0,0,0.12),rgba(255,255,255,0.12))] [&_.ReactionsPalette-reactionPaletteScrollRegion]:max-w-full">
          <ReactionsPalette
            getCurrentUserReactionVote={getCurrentUserReactionVote}
            toggleReaction={react}
            quote={quote}
          />
        </div>
      </LWClickAwayListener> : <AnalyticsContext pageElementContext="selectedTextToolbar">
        <div className="flex rounded-[8px] bg-page-active-area-background p-1 text-grey-alpha/50 shadow-[0_1px_5px_0_light-dark(rgba(0,0,0,0.2),rgba(255,255,255,0.2)),0_2px_2px_0_light-dark(rgba(0,0,0,0.14),rgba(255,255,255,0.14)),0_3px_1px_-2px_light-dark(rgba(0,0,0,0.12),rgba(255,255,255,0.12))] select-none" role="toolbar" aria-label="Selected text actions">
          {onClickComment && <button
            type="button"
            className={BUTTON_CLASSES}
            aria-label="Comment on selected text"
            onPointerDown={preserveSelection}
            onClick={comment}
          >
            <CommentIcon />
          </button>}
          <button
            type="button"
            className={BUTTON_CLASSES}
            aria-label="React to selected text"
            title={disabled ? 'Select a unique snippet to react' : 'React to selected text'}
            disabled={disabled}
            onPointerDown={preserveSelection}
            onClick={() => onPaletteOpen(true)}
          >
            <ForumIcon icon="AddReaction" />
          </button>
        </div>
      </AnalyticsContext>}
    </div>
  </LWPopper>;
};

export default MobilePostSelectionToolbar;
