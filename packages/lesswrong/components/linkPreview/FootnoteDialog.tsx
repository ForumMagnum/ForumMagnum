import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import { createPortal } from 'react-dom';
import ContentStyles from "../common/ContentStyles";
import LWDialog from "../common/LWDialog";
import { Paper } from '../widgets/Paper';
import { Backdrop } from '../widgets/Backdrop';
import ClickAwayListener from '@/lib/vendor/react-click-away-listener';
import { useGlobalKeydown } from '../common/withGlobalKeydown';

/** Vertical gap between the bottom of the footnote anchor and the top of the dialog */
const ANCHORED_DIALOG_GAP = 8;
/** Duration of the backdrop fade-in and fade-out, in ms */
const BACKDROP_FADE_DURATION_MS = 200;

/**
 * Modal showing the contents of a footnote, used on mobile and narrow screens
 * where there's no room for a hover-preview. If `anchorEl` (the footnote
 * anchor that was tapped) is provided, the dialog is placed directly below it
 * and scrolls with the page; otherwise it is centered in the viewport.
 */
const FootnoteDialog = ({ footnoteHTML, onClose, anchorEl }: {
  footnoteHTML: string,
  onClose: () => void,
  anchorEl?: HTMLElement|null,
}) => {
  if (anchorEl) {
    return <AnchoredFootnoteDialog footnoteHTML={footnoteHTML} onClose={onClose} anchorEl={anchorEl}/>
  }

  return <LWDialog open onClose={onClose} paperClassName="mx-[18px]! mt-12 mb-[100px]">
    <FootnoteDialogContents footnoteHTML={footnoteHTML}/>
  </LWDialog>
}

const AnchoredFootnoteDialog = ({ footnoteHTML, onClose, anchorEl }: {
  footnoteHTML: string,
  onClose: () => void,
  anchorEl: HTMLElement,
}) => {
  const [top, setTop] = useState<number|null>(null);
  // While closing, the dialog contents are removed immediately but the
  // backdrop stays mounted (fading out) until `onClose` unmounts us.
  const [closing, setClosing] = useState(false);
  const closeTimerRef = useRef<NodeJS.Timeout|null>(null);

  useLayoutEffect(() => {
    setTop(getAnchoredDialogTop(anchorEl));
  }, [anchorEl]);

  const requestClose = useCallback(() => {
    if (closeTimerRef.current) return;
    setClosing(true);
    closeTimerRef.current = setTimeout(onClose, BACKDROP_FADE_DURATION_MS);
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useGlobalKeydown(ev => {
    if (ev.key === 'Escape') {
      requestClose();
    }
  });

  return <>
    <Backdrop visible={!closing} style="darken" fadeDurationMs={BACKDROP_FADE_DURATION_MS}/>
    {top !== null && !closing && createPortal(
      <ClickAwayListener onClickAway={requestClose}>
        <div className={classNames(
          // Positioned in the document (not the viewport) so that it scrolls with the
          // page. `top` is set inline from the anchor's position.
          "absolute inset-x-0 z-modal flex justify-center px-[18px]",
          // to prevent interfering with clickaway
          "pointer-events-none",
        )} style={{top}}>
          <Paper elevation={24} className="pointer-events-auto max-h-[calc(100vh_-_96px)] w-full max-w-[600px] overflow-y-auto">
            <FootnoteDialogContents footnoteHTML={footnoteHTML}/>
          </Paper>
        </div>
      </ClickAwayListener>,
      document.body
    )}
  </>
}

const FootnoteDialogContents = ({ footnoteHTML }: {
  footnoteHTML: string,
}) => {
  return <ContentStyles contentType="postHighlight" className="m-4 [&_.footnote-back-link]:hidden [&_.footnote-content]:w-auto">
    <div dangerouslySetInnerHTML={{__html: footnoteHTML || ""}} />
  </ContentStyles>
}

/**
 * Document-relative y coordinate for the top of the dialog: just below the
 * anchor element.
 */
function getAnchoredDialogTop(anchorEl: HTMLElement): number {
  return anchorEl.getBoundingClientRect().bottom + window.scrollY + ANCHORED_DIALOG_GAP;
}

export default FootnoteDialog;
