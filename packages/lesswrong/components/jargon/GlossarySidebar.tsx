import React, { useRef } from 'react';
import { useCurrentUser } from '../common/withUser';
import { useGlobalKeydown } from '../common/withGlobalKeydown';
import classNames from 'classnames';
import { useJargonCounts } from '@/components/hooks/useJargonCounts';
import JargonTooltip, { jargonTermsToTextReplacements } from './JargonTooltip';
import { useTracking } from '@/lib/analyticsEvents';
import { useGlossaryPinnedState } from '../hooks/useUpdateGlossaryPinnedState';
import { useHover } from '../common/withHover';
import { SideItem } from "../contents/SideItems";
import LWTooltip from "../common/LWTooltip";
import ForumIcon from "../common/ForumIcon";

const JARGON_TERM_CLASSES = "cursor-pointer pt-0.5 text-[1.1rem] capitalize";
const PINNED_PIN_ICON_CLASSES = "GlossarySidebar-pinnedPinIcon block text-grey-900 opacity-50 group-hover/glossary-container:text-jargon-term group-hover/glossary-container:opacity-100! group-hover/glossary-container:brightness-93";

const GlossarySidebar = ({post, showAllTerms, setShowAllTerms, approvedTermsCount, unapprovedTermsCount}: {
  post: PostsWithNavigationAndRevision | PostsWithNavigation,
  showAllTerms: boolean,
  setShowAllTerms: (e: React.MouseEvent, showAllTerms: boolean, source: string) => void,
  approvedTermsCount: number,
  unapprovedTermsCount: number,
}) => {
  const { captureEvent } = useTracking();
  const { postGlossariesPinned, togglePin } = useGlossaryPinnedState();

  const currentUser = useCurrentUser();
  const glossaryContainerRef = useRef<HTMLDivElement>(null);

  useGlobalKeydown((e) => {
    const J_KeyCode = 74;
    if (e.altKey && e.shiftKey && e.keyCode === J_KeyCode) {
      e.preventDefault();
      void togglePin('hotkey');
    }
  });

  const { sortedTerms } = useJargonCounts(post.pageContent?.html, post.glossary);
  const { hover: unapprovedTermsHover, eventHandlers: unapprovedHoverHandlers } = useHover();

  const approvedTerms = sortedTerms.filter(term => term.approved);
  const unapprovedTerms = sortedTerms.filter(term => !term.approved && !term.deleted);
  const deletedTerms = sortedTerms.filter(term => term.deleted);


  const tooltip = <div>{postGlossariesPinned ? 'Unpin to only highlight the first instance of each term.' : 'Pin to highlight every instance of a term.'}
    <div><em>(Opt/Alt + Shift + J)</em></div></div>;

  const onlyUnapprovedTerms = approvedTermsCount === 0 && unapprovedTermsCount > 0;

  const shouldShowAllTerms = showAllTerms || unapprovedTermsHover
  const displayAsPinned = onlyUnapprovedTerms ? showAllTerms : postGlossariesPinned;

  const replacedSubstrings = jargonTermsToTextReplacements(sortedTerms);

  const approvedGlossaryItems = approvedTerms.map((jargonTerm) => {
    return (<div key={jargonTerm._id + jargonTerm.term}>
      <JargonTooltip
        term={jargonTerm.term}
        definitionHTML={jargonTerm.contents?.html ?? ''}
        altTerms={jargonTerm.altTerms}
        humansAndOrAIEdited={jargonTerm.humansAndOrAIEdited}
        approved={jargonTerm.approved}
        deleted={jargonTerm.deleted}
        placement="left-start"
        tooltipTitleClassName="mr-[5px]"
        replacedSubstrings={replacedSubstrings}
        // The terms in the glossary should always have tooltips
        isFirstOccurrence
      >
        <div className={classNames(
          JARGON_TERM_CLASSES,
          "type-body2 type-post",
          jargonTerm.approved ? "text-grey-800" : "text-grey-400",
        )}>{jargonTerm.term}</div>
      </JargonTooltip>
    </div>);
  });

  const otherGlossaryItems = shouldShowAllTerms ? [...unapprovedTerms, ...deletedTerms].map((jargonTerm) => {
    return (<div key={jargonTerm._id + jargonTerm.term}>
      <JargonTooltip
        term={jargonTerm.term}
        definitionHTML={jargonTerm.contents?.html ?? ''}
        altTerms={jargonTerm.altTerms}
        humansAndOrAIEdited={jargonTerm.humansAndOrAIEdited}
        approved={jargonTerm.approved}
        deleted={jargonTerm.deleted}
        placement="left-start"
        tooltipTitleClassName="mr-[5px]"
        // The terms in the glossary should always have tooltips
        isFirstOccurrence
        replacedSubstrings={replacedSubstrings}
      >
        <div className={classNames(
          JARGON_TERM_CLASSES,
          "type-body2 type-post",
          jargonTerm.approved ? "text-grey-800" : "text-grey-400",
        )}>{jargonTerm.term}</div>
      </JargonTooltip>
    </div>);
  }) : null;
  
  const showAllTermsTooltip = <div>
    <div>{`Click to ${showAllTerms ? 'hide' : 'show'} hidden AI slop the author hasn't endorsed.`}</div>
    <div><em>(Opt/Alt + Shift + G)</em></div>
  </div>;
  const showAllTermsButton = <LWTooltip
    title={showAllTermsTooltip}
    inlineBlock={false}
    placement='right-end'
    popperClassName="max-w-[200px]"
  >
    <div className="cursor-pointer py-2 text-[1rem] text-grey-400 group-hover/glossary-container:opacity-70" onClick={(e) => setShowAllTerms(e, !showAllTerms, 'showAllTermsButton')}>
      {showAllTerms ? 'Hide Unapproved' : 'Show Unapproved'}
    </div>
  </LWTooltip>;

  const approvedTitleRow = (
    <LWTooltip
      title={tooltip}
      inlineBlock={false}
      placement='top-end'
      popperClassName="mb-3"
    >
      <div className="mb-3 flex items-start" onClick={() => togglePin('clickGlossaryContainer')}>
        <h3 className="my-0 mr-1.5 type-body2 type-post font-semibold">
          Glossary
        </h3> 
        <ForumIcon icon="Dictionary" className={classNames(
          // icon should be semi-transparent by default, escalatingly visible when hovering over the glossary container or over itself, directly
          "GlossarySidebar-pinIcon -mt-px mr-2 cursor-pointer [--icon-size:18px] group-hover/glossary-container:text-jargon-term",
          displayAsPinned ? PINNED_PIN_ICON_CLASSES : "text-grey-600 opacity-0 group-hover/glossary-container:opacity-70! hover:opacity-70!",
        )} />
      </div>
    </LWTooltip>
  )

  const unapprovedTitleRow = (
    <LWTooltip title={<div>Pin to {displayAsPinned ? 'hide' : 'show'} a hacky AI generated glossary<br/> that the author doesn't endorse<div><em>(Opt/Alt + Shift + G)</em></div></div>} inlineBlock={false} placement='top-end' popperClassName="mb-3">
      <div className="mb-3 flex items-start" onClick={(e) => setShowAllTerms(e, !showAllTerms, 'unapprovedGlossaryClick')}  {...unapprovedHoverHandlers}>
        <ForumIcon icon="Dictionary" className={classNames(
          "GlossarySidebar-pinIcon -mt-px mr-2 cursor-pointer [--icon-size:18px] group-hover/glossary-container:text-jargon-term",
          displayAsPinned ? PINNED_PIN_ICON_CLASSES : "text-grey-600 opacity-40 group-hover/glossary-container:opacity-70! hover:opacity-70!",
        )} />
        {displayAsPinned && <p className="my-0 mr-1.5 type-body2 type-post font-semibold">Glossary (Auto)</p>}
      </div>
    </LWTooltip>
  )

  const titleRow = !onlyUnapprovedTerms ? approvedTitleRow : unapprovedTitleRow;

  return <div
    // HACK: If there is a footnote on the first line, because the footnote
    // anchor is in superscripted text, its position, for purposes of sidenote
    // ordering, will be above the top of the post body; but we want the
    // glossary side-item to be above the footnote side-item in this case.
    // So put the anchor for the glossary sidebar higher than the supercript
    // would be, and cancel it out with padding on the container inside it.
    className="relative -top-[30px]"
  ><SideItem options={{ format: 'block', offsetTop: -10, measuredElement: glossaryContainerRef }}>
    <div className={classNames(displayAsPinned && "h-0")}>
      <div className={classNames(displayAsPinned && "h-(--sidebar-column-remaining-height)")}>
        <div className={classNames(
          "z-1 pt-[30px] pb-5 max-lg:hidden",
          // Hide other side items behind the glossary sidebar when it's pinned and we're scrolling down
          "bg-page-active-area-background",
          displayAsPinned && "sticky top-[100px] [&_.GlossarySidebar-pinIcon]:opacity-50 [&_.GlossarySidebar-pinnedPinIcon]:opacity-85",
        )} ref={glossaryContainerRef}>
          <div className={classNames(
            // Hide the overflow fade when hovering over the glossary container
            // This only works if the overflow fade is a sibling to the glossary container, and comes after it
            "group/glossary-container max-h-[170px] w-fit overflow-hidden rounded-sm p-3 [--jargon-dot-display:none] hover:max-h-none max-md:hidden hover:[&+.GlossarySidebar-overflowFade]:opacity-0",
            currentUser && "cursor-pointer",
          )}>
            {titleRow}  
            {approvedGlossaryItems}
            {!onlyUnapprovedTerms && showAllTermsButton}
            {otherGlossaryItems}
          </div>
          <div className="GlossarySidebar-overflowFade pointer-events-none absolute top-40 h-10 w-full bg-[linear-gradient(0deg,var(--page-background),transparent)] opacity-100" />
        </div>
      </div>
    </div>
  </SideItem></div>
}

export default GlossarySidebar;


