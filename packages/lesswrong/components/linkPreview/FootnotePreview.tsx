import React, { useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Card } from "@/components/widgets/Paper";
import { useHover } from '../common/withHover';
import { EXPAND_FOOTNOTES_EVENT } from '../contents/CollapsedFootnotes';
import { hasCollapsedFootnotes } from '@/lib/betas';
import classNames from 'classnames';
import { parseDocumentFromString } from '@/lib/domParser';
import { usePostsPageContext } from '../posts/PostsPage/PostsPageContext';
import { useIsAboveBreakpoint } from '../hooks/useScreenWidth';
import { SideItem, useHasSideItemsSidebar } from '../contents/SideItems';
import { useDialog } from '../common/withDialog';
import { isRegularClick } from "@/components/posts/TableOfContents/TableOfContentsList";
import { isMobile } from '@/lib/utils/isMobile';
import ContentStyles from '../common/ContentStyles';
import FootnoteDialog from "./FootnoteDialog";
import SideItemLine from "../contents/SideItemLine";
import LWPopper from "../common/LWPopper";
import { ContentItemBody } from "../contents/ContentItemBody";
import { InteractionWrapper } from '../common/useClickableCell';
import type { ContentStyleType } from '@/components/common/ContentStylesValues';
import { useFootnoteHTML } from './useFootnoteHTML';
import { breakpoints } from '@/lib/breakpoints';

export const FOOTNOTE_PREVIEW_SIDENOTE_CLASSES = "w-[300px] p-3 max-lg:hidden [&_.footnote-back-link]:hidden [&_.footnote-content]:w-auto! [&_.footnote-content]:max-w-full [&_.footnote-content_ol]:first:mt-0 [&_.footnote-content_ul]:first:mt-0 [&_a[href^='#fnref']]:hidden";
export const FOOTNOTE_PREVIEW_SIDENOTE_INDEX_CLASSES = "mr-0 inline-block align-top text-[15px] leading-[19px] whitespace-nowrap text-grey-alpha/65 [.FootnotePreview-sidenoteHover_&]:text-normal";
export const FOOTNOTE_PREVIEW_SIDENOTE_CONTENT_CLASSES = "FootnotePreview-sidenoteContent relative inline-block max-h-[200px] max-w-full overflow-hidden align-top text-[15px] leading-[19px] text-grey-alpha/65 [&_li]:text-[0.9em] [&_li]:leading-[1.4em] [.FootnotePreview-sidenoteHover_&]:text-normal";
export const FOOTNOTE_PREVIEW_OVERFLOW_FADE_CLASSES = "FootnotePreview-overflowFade absolute top-40 h-10 w-full bg-[linear-gradient(0deg,var(--page-background),transparent)]";
export const FOOTNOTE_PREVIEW_SIDENOTE_HOVER_CLASSES = "FootnotePreview-sidenoteHover rounded-sm bg-[light-dark(rgba(190,120,80,.05),rgba(180,160,160,.1))] [&_.FootnotePreview-overflowFade]:hidden [&_.FootnotePreview-sidenoteContent]:max-h-none";

/**
 * Since footnotes can contain footnotes, by default we could have a side-item
 * for a footnote that contains itself, leading to infinite sidenotes (until a
 * React stack-depth limit is reached). Use a context provider to keep track of
 * what footnotes we're in, to prevent this.
 */
export const FootnoteAncestorsContext = React.createContext<string[]|null>(null);

const FootnotePreview = ({href, id, rel, contentStyleType="postHighlight", children}: {
  href: string,
  id?: string,
  rel?: string,
  contentStyleType?: ContentStyleType,
  children: React.ReactNode,
}) => {
  const { openDialog } = useDialog();
  const [disableHover, setDisableHover] = useState(false);
  const minScreenWidthForTooltips = breakpoints.values.sm;
  const { eventHandlers: anchorEventHandlers, hover: anchorHovered, anchorEl } = useHover({
    eventProps: {
      pageElementContext: "linkPreview",
      hoverPreviewType: "DefaultPreview",
      href,
    },
    getIsEnabled: () => {
      return !isMobile() && window.innerWidth >= minScreenWidthForTooltips;
    },
  });
  const { eventHandlers: sidenoteEventHandlers, hover: sidenoteHovered } = useHover();
  const footnoteAnchorRef = useRef<HTMLAnchorElement|null>(null);
  const eitherHovered = anchorHovered || sidenoteHovered;
  const memoizedEmptyArray = useMemo(() => [], []);
  const footnoteAncestors = useContext(FootnoteAncestorsContext) ?? memoizedEmptyArray;
  const newFootnoteAncestors = useMemo(() => [...footnoteAncestors, href], [footnoteAncestors, href])

  const footnoteHTML = useFootnoteHTML(href, footnoteAncestors);
  
  // TODO: Getting the footnote content from the DOM didn't necessarily work;
  // for example if the page was only showing an excerpt (with the rest hidden
  // behind a Read More), it won't be available, and might require a separate
  // network request to get the rest of the post/comment. Unfortunately in this
  // context, figuring out what that network request *is* is pretty complicated;
  // it could be anything with a content-editable field in it, and that
  // information isn't wired to pass through the hover-preview system.

  const onClick = useCallback((ev: React.MouseEvent) => {
    const isWideEnoughForTooltips = window.innerWidth >= minScreenWidthForTooltips;
    const openModalOnClick = isMobile() || !isWideEnoughForTooltips;
    if (isRegularClick(ev) && openModalOnClick && footnoteHTML !== null) {
      setDisableHover(true);
      // Anchor the dialog to the footnote reference in the text (also when
      // opened from the side-item indicator, which sits beside the same line).
      const anchorEl = footnoteAnchorRef.current;
      openDialog({
        name: "FootnoteDialog",
        contents: ({onClose}) => <FootnoteDialog
          onClose={onClose}
          footnoteHTML={footnoteHTML}
          anchorEl={anchorEl}
        />
      });
      ev.preventDefault();
    } else {
      window.dispatchEvent(new CustomEvent(EXPAND_FOOTNOTES_EVENT, {detail: href}));
    }
  }, [href, footnoteHTML, openDialog, minScreenWidthForTooltips]);
  
  const postPageContext = usePostsPageContext();
  const post = postPageContext?.fullPost ?? postPageContext?.postPreload;
  const sidenotesDisabledOnPost = post?.disableSidenotes;
  const screenIsWideEnoughForSidenotes = useIsAboveBreakpoint("lg");
  const hasSideItemsSidebar = useHasSideItemsSidebar();
  const sidenoteIsVisible = hasSideItemsSidebar && !sidenotesDisabledOnPost && screenIsWideEnoughForSidenotes;

  return (
    <span>
      {!sidenotesDisabledOnPost && footnoteHTML !== null &&
        <SideItem options={{offsetTop: -6}}>
          <div
            {...sidenoteEventHandlers}
            className={classNames(
              FOOTNOTE_PREVIEW_SIDENOTE_CLASSES,
              eitherHovered && FOOTNOTE_PREVIEW_SIDENOTE_HOVER_CLASSES,
            )}
          >
            <FootnoteAncestorsContext.Provider value={newFootnoteAncestors}>
              <SidenoteDisplay
                footnoteHref={href}
                footnoteHTML={footnoteHTML}
                contentStyleType={contentStyleType}
              />
            </FootnoteAncestorsContext.Provider>
          </div>
          <span className="hidden max-lg:inline-block" onClick={onClick}>
            <SideItemLine colorClass="bg-grey-alpha/40"/>
          </span>
        </SideItem>
      }

      <a
        {...anchorEventHandlers}
        ref={footnoteAnchorRef}
        href={hasCollapsedFootnotes ? undefined : href}
        id={id}
        rel={rel}
        onClick={onClick}
        className={classNames(eitherHovered && "-m-0.5 rounded-[2px] border-2 border-primary-dark")}
      >
        {children}
        {footnoteHTML !== null && !disableHover && <LWPopper
          open={anchorHovered && !sidenoteIsVisible}
          anchorEl={anchorEl}
          placement="bottom-start"
          className="w-max"
          flip
          clickable
        >
          <InteractionWrapper>
            <Card>
              <ContentStyles contentType={contentStyleType} className="max-w-[500px] p-4 font-sans text-[1.1rem] leading-[19.8px] text-grey-800 type-content-numerals [&_.footnote-back-link]:hidden [&_a]:text-primary-main">
                <ContentItemBody dangerouslySetInnerHTML={{__html: footnoteHTML || ""}} />
              </ContentStyles>
            </Card>
          </InteractionWrapper>
        </LWPopper>}
      </a>
    </span>
  );
}

const SidenoteDisplay = ({footnoteHref, footnoteHTML, contentStyleType}: {
  footnoteHref: string,
  footnoteHTML: string,
  contentStyleType: ContentStyleType,
}) => {
  const footnoteIndex = getFootnoteIndex(footnoteHref, footnoteHTML);

  return (
    <ContentStyles contentType={contentStyleType}>
      <span className="flex">
        {footnoteIndex !== null && <span className={FOOTNOTE_PREVIEW_SIDENOTE_INDEX_CLASSES}>
          {footnoteIndex}{"."}
        </span>}
        <div className={FOOTNOTE_PREVIEW_SIDENOTE_CONTENT_CLASSES}>
          <ContentItemBody dangerouslySetInnerHTML={{__html: footnoteHTML}} />
          <div className={FOOTNOTE_PREVIEW_OVERFLOW_FADE_CLASSES} />
        </div>
      </span>
    </ContentStyles>
  );
}

function getFootnoteId(href: string, html: string): string|null {
  if (href.match(/^#fn.*/)) {
    return href.substring(3);
  } else {
    const { document: parsedFootnote } = parseDocumentFromString(html);
    const footnoteId = parsedFootnote
      .getElementsByClassName("footnote-back-link")
      ?.[0]
      ?.getAttribute("data-footnote-id")
    return footnoteId;
  }
}

/**
 * Given a footnote link (in the form of a link-anchor, and inner HTML for the
 * footnote reference), return a footnote-number (or null if we can't find one).
 * Because of different versions of the CkEditor footnote plugin, imported
 * posts, etc, we have several different strategies for doing this:
 *  - Find the footnote reference, and use the data-footnote-index prop
 *  - Find the footnote in the page footer, and if it's inside an <ol> tag, use
 *    its position within that tag's list of children
 * 
 * We specifically look for footnotes with an OL parent that has the "footnotes" class
 * to avoid using versions of the footnote that's present from the ckEditor edit form (present for quick-switching).
 */
function getFootnoteIndex(href: string, html: string): string|null {
  // Parse the footnote for its data-footnote-id, use that to find the footnote
  // reference (which is a span that wraps around the part of the footnote that
  // got hover-preview-ified), and take the data-footnote-index from that to
  // display.
  const footnoteId = getFootnoteId(href, html);
  if (!footnoteId) return null;

  const footnoteRef = document.getElementById("fnref"+footnoteId);
  const fromFootnoteIndexAttribute = footnoteRef?.getAttribute("data-footnote-index");
  
  if (fromFootnoteIndexAttribute) {
    return fromFootnoteIndexAttribute;
  }
  
  const allMatchingElements = Array.from(document.querySelectorAll(`#fn${footnoteId}`));
  
  // Try to find element with an OL parent with the "footnotes" class
  // This prevents using the version of the footnote from within quick-switch edit form that has a div parent instead of an ol
  const footnoteWithOlParent = allMatchingElements.find(el => 
    el.parentElement?.tagName === 'OL' &&
    (el.parentElement.classList.contains('footnotes')
      || el.parentElement.classList.contains('footnotes-list'))
  );
  
  if (footnoteWithOlParent) {
    const parentElement = footnoteWithOlParent.parentElement;
    
    const olStartAttr = parentElement?.getAttribute("start");
    const olStart = olStartAttr ? parseInt(olStartAttr) : 1;

    let numPrecedingLiElements = 0;
    for (let i=0; i<(parentElement?.children.length ?? 0); i++) {
      const elem = parentElement?.children.item(i);
      if (elem === footnoteWithOlParent) {
        break;
      }
      if (elem?.tagName === 'LI') {
        numPrecedingLiElements++;
      }
    }
    
    return (olStart + numPrecedingLiElements).toString();
  }
  
  return null;
}

export default FootnotePreview;


