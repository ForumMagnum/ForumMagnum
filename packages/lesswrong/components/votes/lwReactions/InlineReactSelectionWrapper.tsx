import React, { useEffect, useState, useRef, useCallback } from 'react';
import type { ContentItemBodyImperative } from '../../contents/contentBodyUtil';
import type { VotingProps } from '../votingProps';
import AddInlineReactionButton from "./AddInlineReactionButton";
import LWPopper from "../../common/LWPopper";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import PostSelectionToolbar from './PostSelectionToolbar';

const styles = defineStyles('InlineReactSelectionWrapper', (theme: ThemeType) => ({
  popper: {
    height: 0,
  },
  button: {
    zIndex: 1000,
    position: "relative",
    left: 12,
  },
}));

type Styling = "comment"|"post"|"tag"|"messageRight"|"messageLeft";

function getButtonOffsetLeft(styling: Exclude<Styling, "post">, contentRef?: React.RefObject<ContentItemBodyImperative | null> | null): number {
  switch (styling) {
    case "comment":
      return 12;
    // messageLeft is for messages by the current user, and indicates the inline react button should be to the left of the message item (since the message is right-aligned)
    // messageRight is for messages by other users, and indicates the inline react button should be to the right of the message item (since the message is left-aligned)
    // The messageLeft and messageRight values were chosen empirically to avoid overlap between the button background and the message container.
    case "messageLeft":
      const anchorElWidth = (contentRef?.current?.getAnchorEl()?.getBoundingClientRect().width ?? 0) + 64;
      return anchorElWidth * -1;
    case "messageRight":
      return 0;
    case "tag":
      return 30;
  }
}

function getButtonOffsetTop(styling: Exclude<Styling, "post">): number {
  switch (styling) {
    case "comment":
    case "messageLeft":
    case "messageRight":
      return -10;
    case "tag":
      return 0;
  }
}

const InlineReactSelectionWrapper = ({contentRef, voteProps, styling, setSelection, children}: {
  contentRef?: React.RefObject<ContentItemBodyImperative|null>|null, // we need this to check if the mouse is still over the comment, and it needs to be passed down from CommentsItem instead of declared here because it needs extra padding in order to behave intuively (without losing the selection)
  voteProps: VotingProps<VoteableTypeClient>
  styling: Styling,
  setSelection?: (selection?: { text: string, disabled: boolean }) => void,
  children: React.ReactNode,
}) => {
  const classes = useStyles(styles);
  const commentTextRef = useRef<HTMLDivElement|null>(null);
  const popupRef = useRef<HTMLDivElement|null>(null);
  const [quote, setQuote] = useState<string>("");
  const [anchorEl, setAnchorEl] = useState<HTMLElement|null>(null);
  const [yOffset, setYOffset] = useState<number>(0);
  const [disabledButton, setDisabledButton] = useState<boolean>(false);
  const [selectionRange, setSelectionRange] = useState<Range | null>(null);
  const [postPaletteOpen, setPostPaletteOpen] = useState(false);
  const minSelectionLength = styling === 'post' ? 1 : 2;
  const clearAll = useCallback(() => {
    setAnchorEl(null);
    setQuote("");
    setDisabledButton(false);
    setSelectionRange(null);
    setPostPaletteOpen(false);
    setSelection?.();
  }, [setSelection]);
  const detectSelection = useCallback((): void => {
    // Firefox reports an empty document selection (no anchorNode) while the
    // palette's search input has focus, where Chrome reports a selection inside
    // the popup.
    if (popupRef.current?.contains(document.activeElement)) return;

    const selection = window.getSelection()
    const selectionAnchorNode = selection?.anchorNode
    if (!selectionAnchorNode) {
      clearAll()
      return
    }

    const selectionInCommentRef = contentRef?.current?.containsNode(selectionAnchorNode)
      && !!selection?.focusNode && contentRef?.current?.containsNode(selection.focusNode);
    const selectionInPopupRef = popupRef.current?.contains(selectionAnchorNode);

    if (selectionInCommentRef && !selectionInPopupRef) {
      // Every comment on the page has one of these listeners, and getting the
      // text of a long selection is slow, so only the one it's inside does
      const selectedText = selection.toString();
      const anchorEl = contentRef?.current?.getAnchorEl();
      
      if (anchorEl instanceof HTMLElement && selectedText.length >= minSelectionLength && selection?.rangeCount === 1) {
        setAnchorEl(anchorEl);
        setQuote(selectedText);
        setYOffset(getYOffsetFromDocument(selection, commentTextRef));
        setSelectionRange(selection.getRangeAt(0).cloneRange());
        const commentText = contentRef?.current?.getText() ?? "";
        // Count the number of occurrences of the quote in the raw text
        const count = countStringsInString(commentText, selectedText);
        setDisabledButton(count > 1)
        setSelection?.({ text: selectedText, disabled: count > 1 })
      } else {
        clearAll()
      }
    }
    if (!selectionInCommentRef && !selectionInPopupRef) {
      clearAll()
    }
  }, [contentRef, commentTextRef, setSelection, clearAll, minSelectionLength]);
  
  useEffect(() => { 
    // Focusing the reaction search field can clear the native selection. Keep
    // the selected quote until the picker is dismissed or a reaction is chosen.
    if (postPaletteOpen) return;
    document.addEventListener('selectionchange', detectSelection);
    return () => {
      document.removeEventListener('selectionchange', detectSelection);
    };
  }, [detectSelection, postPaletteOpen]);
  
  const onClickAwayFromPostPalette = () => {
    clearAll();
    // Selection changes were ignored while the palette was open, so if the
    // click-away was a drag that selected something else, pick that up.
    detectSelection();
  };

  return (
    <div ref={commentTextRef}>
      {!setSelection && styling === 'post' && selectionRange && anchorEl && <PostSelectionToolbar
        range={selectionRange}
        contentElement={anchorEl}
        quote={quote}
        voteProps={voteProps}
        disabled={disabledButton}
        paletteOpen={postPaletteOpen}
        onPaletteOpen={() => setPostPaletteOpen(true)}
        onClose={clearAll}
        onClickAwayFromPalette={onClickAwayFromPostPalette}
      />}
      {!setSelection && styling !== 'post' && <LWPopper
        className={classes.popper}
        open={!!anchorEl} anchorEl={anchorEl}
        placement="right"
        allowOverflow={true}
      >
        <span ref={popupRef} className={classes.button}
          style={{position:"relative", top: yOffset+getButtonOffsetTop(styling), marginLeft: getButtonOffsetLeft(styling, contentRef)}}
        >
          <AddInlineReactionButton quote={quote} voteProps={voteProps} disabled={disabledButton}/>
        </span> 
      </LWPopper>}

      {children}
    </div>
  );
}

function getYOffsetFromDocument (selection: Selection, commentTextRef: React.RefObject<HTMLDivElement|null>) {
  const commentTextRect = commentTextRef.current?.getBoundingClientRect();
  if (!commentTextRect) return 0;

  const documentCenter = commentTextRect?.top + (commentTextRect?.height / 2);
  const selectionRectTop = selection.getRangeAt(0).getBoundingClientRect().top;
  
  return selectionRectTop - documentCenter;
}

/** Count instances of a smaller string 'needle' in a larger string 'haystack'. */
function countStringsInString(haystack: string, needle: string): number {
  let count = 0;
  let index = 0;
  while ((index = haystack.indexOf(needle, index)) !== -1) {
    count++;
    index += needle.length;
  }
  return count;
}

export default InlineReactSelectionWrapper


