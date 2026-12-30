import React, { useState } from 'react';
import { Card } from "@/components/widgets/Paper";
import { ContentItemBody } from '../contents/ContentItemBody';
import { ContentReplacedSubstringComponentInfo } from '../contents/contentBodyUtil';
import type { Placement as PopperPlacementType } from "popper.js"
import { useGlossaryPinnedState } from '../hooks/useUpdateGlossaryPinnedState';
import classNames from 'classnames';
import { AnalyticsContext, useTracking } from '@/lib/analyticsEvents';
import LWTooltip from "../common/LWTooltip";
import ForumIcon from "../common/ForumIcon";
import LWClickAwayListener from "../common/LWClickAwayListener";
import { useOnNavigateOrHide } from '../hooks/useOnNavigateOrHide';
import { useCommentBodyClassName } from '@/components/common/ContentStyles';

const ICON_CLASSES = "relative top-px mr-1 text-grey-400 [--icon-size:12px]";

function convertGlossaryItemToTextReplacement(glossaryItem: JargonTermsPost): ContentReplacedSubstringComponentInfo {
  // Create an array of all terms (original + alternates) to search for
  const allTerms = [glossaryItem.term, ...glossaryItem.altTerms];
  
  // First trim all terms, then sort by length and escape special chars
  const escapedTerms = allTerms
    .map(term => term.trim())
    .sort((a, b) => b.length - a.length)
    .map(term => term.replace(/[\\/$^*+?.()|[\]{}]-/g, '\\$&')); // Escape regex special chars
  
  return {
    replacedString: escapedTerms.join('|'),
    componentName: "JargonTooltip",
    replace: 'all',
    caseInsensitive: true,
    props: {
      term: glossaryItem.term,
      approved: glossaryItem.approved,
      deleted: glossaryItem.deleted,
      definitionHTML: glossaryItem.contents?.html ?? '',
      altTerms: glossaryItem.altTerms,
      humansAndOrAIEdited: glossaryItem.humansAndOrAIEdited
    },
    isRegex: true,
  };
}

export function jargonTermsToTextReplacements(terms: JargonTermsPost[]): ContentReplacedSubstringComponentInfo[] {
  return terms.map(convertGlossaryItemToTextReplacement);
}

export const JargonTooltip = ({term, definitionHTML, approved, deleted, humansAndOrAIEdited, isFirstOccurrence = false, placement="top-start", children, tooltipClassName, tooltipTitleClassName, forceTooltip=false, replacedSubstrings}: {
  term: string,
  definitionHTML: string,
  approved: boolean,
  deleted: boolean,
  altTerms: string[],
  humansAndOrAIEdited: JargonTermsPost['humansAndOrAIEdited'],
  isFirstOccurrence?: boolean,
  placement?: PopperPlacementType
  children: React.ReactNode,
  tooltipClassName?: string,
  tooltipTitleClassName?: string,
  forceTooltip?: boolean,
  replacedSubstrings?: ContentReplacedSubstringComponentInfo[],
}) => {
  const commentBodyClassName = useCommentBodyClassName();

  const { captureEvent } = useTracking();
  const [open, setOpen] = useState(false);
  useOnNavigateOrHide(() => setOpen(false));

  const { postGlossariesPinned } = useGlossaryPinnedState();

  const clickTooltip = () => {
    captureEvent('clickJargonTermInPost', { term });
    setOpen(!open);
  };

  let humansAndOrAIEditedText = 'AI Generated'
  let icons = <ForumIcon icon="Sparkles" className={ICON_CLASSES}/>;
  if (humansAndOrAIEdited === 'humans') {
    humansAndOrAIEditedText = 'Edited by Human';
    icons = <ForumIcon icon="Pencil" className={ICON_CLASSES}/>;
  } else if (humansAndOrAIEdited === 'humansAndAI') {
    humansAndOrAIEditedText = 'Edited by AI and Human';
    icons = <>
      <ForumIcon icon="Sparkles" className={ICON_CLASSES}/>
      <ForumIcon icon="Pencil" className={ICON_CLASSES}/>
    </>;
  }

  const tooltip = <Card className={classNames(
    "my-0 max-w-[350px] bg-page-active-area-background px-4 pt-4 pb-2.5 text-grey-700 [&_.JargonTooltip-jargonWord]:text-jargon-term [&_.JargonTooltip-jargonWord]:after:content-[''] [&_.JargonTooltip-jargonWord]:first:[color:unset] [&_b_.JargonTooltip-jargonWord]:[color:unset] [&_strong_.JargonTooltip-jargonWord]:[color:unset]",
    commentBodyClassName,
    open && "border border-lw-tertiary-main",
  )}>
    {!approved && <div className="mb-2 text-[0.9em] text-warning">Unapproved by author. Believe at your own peril</div>}
    <ContentItemBody
      dangerouslySetInnerHTML={{ __html: definitionHTML }}
      replacedSubstrings={replacedSubstrings}
    />
    <div className="mt-2 flex items-center justify-between text-[0.8em] text-grey-600">
      {humansAndOrAIEditedText && <div><span className="mr-2">
        {icons}{humansAndOrAIEditedText}
      </span></div>}
      {open && <div className="mr-auto ml-2.5 text-grey-500"><em>Click to close</em></div>}
    </div>
  </Card>

  // Check the glossary pinned state is a bit of a hack to allow the tooltip to show up on every occurrence of a jargon term
  // when the glossary is pinned, until we fix substring replacement in general.
  if (!isFirstOccurrence && !postGlossariesPinned && !forceTooltip) {
    return <>{children}</>;
  }

  return <AnalyticsContext nestedPageElementContext={term}>
    <LWTooltip
      title={tooltip}
      tooltip={false}
      // We don't want text in the post to reflow when jargon terms are highlighted
      inlineBlock={false}
      placement={placement}
      className={tooltipClassName}
      titleClassName={tooltipTitleClassName}
      forceOpen={open}
      analyticsProps={{ pageElementContext: 'jargonTermHovered' }}
      otherEventProps={{ term }}
    >
      <LWClickAwayListener onClickAway={() => setOpen(false)}>
        {/* TODO: fix this so that it uses "displayAsPinned" instead of "postGlossariesPinned" */}
        <span className={classNames(
          "JargonTooltip-jargonWord cursor-default after:[display:var(--jargon-dot-display,inline-block)] after:size-1 after:content-['°'] hover:opacity-60",
          // When the span is inside a link, inherit the link's color
          "[a_&]:text-inherit",
          postGlossariesPinned && "text-jargon-term",
        )} onClick={clickTooltip}>
          {children}
        </span>
      </LWClickAwayListener>
    </LWTooltip>
  </AnalyticsContext>;
}

export default JargonTooltip;

