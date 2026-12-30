import React, { useContext, useLayoutEffect, useMemo, useRef, useState } from 'react';
import classNames from 'classnames';
import type { State } from '@popperjs/core';
import CommentIcon from '@/lib/vendor/@material-ui/icons/src/ModeComment';
import { AnalyticsContext, useTracking } from '@/lib/analyticsEvents';
import { QuoteLocator } from '@/lib/voting/namesAttachedReactions';
import { CommentOnSelectionContext } from '@/components/comments/CommentOnSelection';
import ForumIcon from '@/components/common/ForumIcon';
import LWPopper from '@/components/common/LWPopper';
import LWTooltip from '@/components/common/LWTooltip';
import LWClickAwayListener from '@/components/common/LWClickAwayListener';
import ReactionsPalette from '../ReactionsPalette';
import { VotingProps } from '../votingProps';
import { InlineReactionTooltip } from './AddInlineReactionButton';
import { useNamesAttachedReactionsVoting } from './NamesAttachedReactionsVoteOnComment';

// The size of the buttons in the margin (`size-8`)
const MARGIN_BUTTON_SIZE = 32;
const MARGIN_TOOLBAR_DISTANCE = 8;
const MARGIN_TOOLBAR_WIDTH = 2 * MARGIN_BUTTON_SIZE;

const FLOATING_CLASSES = "rounded-[8px] bg-page-active-area-background shadow-[0_1px_5px_0_light-dark(rgba(0,0,0,0.2),rgba(255,255,255,0.2)),0_2px_2px_0_light-dark(rgba(0,0,0,0.14),rgba(255,255,255,0.14)),0_3px_1px_-2px_light-dark(rgba(0,0,0,0.12),rgba(255,255,255,0.12))]";
const ENABLED_BUTTON_CLASSES = "cursor-pointer hover:bg-panel-darken08";

function preserveSelection(event: React.SyntheticEvent) {
  // Safari clears native selections on press, before a click can be handled.
  event.preventDefault();
}

/**
 * The resulting HTML is XSS-safe because it was already present in the document
 * as HTML, and is copied in a way that is syntax-aware throughout.
 */
function rangeToBlockquoteHTML(range: Range): string {
  const container = document.createElement('div');
  container.appendChild(range.cloneContents());
  return `<blockquote>${container.innerHTML}</blockquote><p></p>`;
}

/**
 * A Popper virtual element which is vertically aligned with the selection, and
 * extends to the right edge of the post, or of the selection if that sticks out
 * further (eg in a wide table).
 */
function getMarginAnchor(range: Range, contentElement: HTMLElement) {
  return {
    contextElement: contentElement,
    getBoundingClientRect: () => {
      const { left, top, right, height } = range.getBoundingClientRect();
      const marginLeft = Math.max(right, contentElement.getBoundingClientRect().right);
      return new DOMRect(left, top, marginLeft - left, height);
    },
  };
}

function toolbarFitsInMargin(marginAnchor: { getBoundingClientRect: () => DOMRect }): boolean {
  const toolbarRight = marginAnchor.getBoundingClientRect().right + MARGIN_TOOLBAR_DISTANCE + MARGIN_TOOLBAR_WIDTH;
  return toolbarRight <= document.documentElement.clientWidth;
}

/**
 * The toolbar that appears when you select text in a post, with buttons to
 * comment on the selection (which opens a comment editor containing it as a
 * blockquote) and to react to it. Goes in the right margin next to the
 * selection if there's enough room there, or otherwise floats below the
 * selection.
 */
const PostSelectionToolbar = ({range, contentElement, quote, voteProps, disabled, paletteOpen, onPaletteOpen, onClose, onClickAwayFromPalette}: {
  range: Range,
  contentElement: HTMLElement,
  quote: string,
  voteProps: VotingProps<VoteableTypeClient>,
  /** Whether reacting is disabled, because the selected text isn't unique */
  disabled: boolean,
  paletteOpen: boolean,
  onPaletteOpen: () => void,
  onClose: () => void,
  onClickAwayFromPalette: () => void,
}) => {
  const onClickComment = useContext(CommentOnSelectionContext);
  const { captureEvent } = useTracking();
  const { getCurrentUserReactionVote, toggleReaction } = useNamesAttachedReactionsVoting(voteProps);
  const selectionHtml = useMemo(() => rangeToBlockquoteHTML(range), [range]);
  const marginAnchor = useMemo(() => getMarginAnchor(range, contentElement), [range, contentElement]);
  const [inMargin, setInMargin] = useState(() => toolbarFitsInMargin(marginAnchor));
  const updateRef = useRef<(() => Promise<Partial<State>>) | null>(null);

  useLayoutEffect(() => {
    const updatePlacement = () => {
      setInMargin(toolbarFitsInMargin(marginAnchor));
      void updateRef.current?.();
    };
    updatePlacement();
    // Popper listens for scrolling/resizing the window, but does not observe
    // changes to the page height (e.g. comments loading below a
    // bottom-positioned popper).
    const observer = new ResizeObserver(updatePlacement);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [marginAnchor]);

  const comment = () => {
    captureEvent('commentOnSelectionClicked');
    onClickComment?.(selectionHtml);
    onClose();
  };

  const react = (reaction: string, selectedQuote: QuoteLocator | null) => {
    toggleReaction(reaction, selectedQuote);
    onClose();
  };

  const buttonClassName = classNames(
    "flex items-center justify-center rounded-[4px] border-none bg-transparent p-0 text-inherit",
    inMargin ? "size-8" : "size-11",
  );

  // Both anchors are Popper virtual elements: their bounding rects follow the
  // selected text when the page scrolls or reflows. When floating, prefer below
  // the selection to avoid iOS's native selection menu above it.
  return <LWPopper
    open
    anchorEl={inMargin ? marginAnchor : range}
    placement={inMargin ? "right-start" : "bottom"}
    distance={inMargin ? MARGIN_TOOLBAR_DISTANCE : 12}
    allowOverflow={inMargin && !paletteOpen}
    flip={!inMargin}
    overflowPadding={8}
    preventOverflowOnBothAxes={paletteOpen}
    updateRef={updateRef}
  >
    {paletteOpen ? <LWClickAwayListener onClickAway={onClickAwayFromPalette}>
      <div className={classNames(
        FLOATING_CLASSES,
        "max-h-[calc(100dvh_-_16px)] w-[min(350px,calc(100vw_-_16px))] overflow-y-auto pt-3 [&_.ReactionsPalette-reactionPaletteScrollRegion]:max-w-full",
      )}>
        <ReactionsPalette
          getCurrentUserReactionVote={getCurrentUserReactionVote}
          toggleReaction={react}
          quote={quote}
        />
      </div>
    </LWClickAwayListener> : <AnalyticsContext pageElementContext="selectedTextToolbar">
      <div
        className={classNames("flex text-grey-alpha/50 select-none", !inMargin && [FLOATING_CLASSES, "p-1"])}
        role="toolbar"
        aria-label="Selected text actions"
        onPointerDown={preserveSelection}
        onMouseDown={preserveSelection}
      >
        {onClickComment && <LWTooltip title={<p>Click to comment on the selected text</p>} hideOnTouchScreens>
          <button
            type="button"
            className={classNames(buttonClassName, ENABLED_BUTTON_CLASSES)}
            aria-label="Comment on selected text"
            onClick={comment}
          >
            <CommentIcon />
          </button>
        </LWTooltip>}
        <LWTooltip title={<InlineReactionTooltip disabled={disabled} />} hideOnTouchScreens>
          <button
            type="button"
            className={classNames(buttonClassName, disabled ? "cursor-default opacity-25" : ENABLED_BUTTON_CLASSES)}
            aria-label="React to selected text"
            aria-disabled={disabled}
            onClick={disabled ? undefined : onPaletteOpen}
          >
            <ForumIcon
              icon="AddReaction"
              // Drawn with thin lines, so at the same color as the solid comment icon it
              // looks fainter.
              className="text-grey-alpha/60"
            />
          </button>
        </LWTooltip>
      </div>
    </AnalyticsContext>}
  </LWPopper>;
};

export default PostSelectionToolbar;
