import React, { useState, useCallback, useEffect } from 'react';
import { truncateWithGrace, calculateTruncationStatus } from '../../lib/editor/ellipsize';
import classNames from 'classnames';
import { defineStyles, useStyles } from '../../components/hooks/useStyles';
import { useNavigate } from '../../lib/routeUtil';
import ContentStyles from "../common/ContentStyles";
import { ContentItemBody } from "../contents/ContentItemBody";
import { breakpoints } from "@/lib/breakpoints";

const limitImageHeightClass = () => ({
  maxHeight: 250,
  objectFit: 'contain',
  display: 'block',
  margin: '0 auto',
  [breakpoints.down('sm')]: {
    maxHeight: 'none',
  },
});

const styles = defineStyles('FeedContentBody', () => ({
  lineClamp: {
    display: '-webkit-box !important',
    '-webkit-box-orient': 'vertical !important',
    overflow: 'hidden !important',
    // textOverflow: 'ellipsis !important', // might want to reenable
    maxHeight: 'none !important',
    paddingBottom: '0.1em !important',
    '& blockquote:first-child': {
      margin: 0,
      paddingTop: 0,
      paddingBottom: 2,
      marginBottom: '.25em',
      display: '-webkit-box !important',
      '-webkit-box-orient': 'vertical !important',
      WebkitLineClamp: '1 !important',
      overflow: 'hidden !important',
      textOverflow: 'ellipsis',
      '& strong, & b, & em, & i, & h1, & h2, & h3, & h4, & h5, & h6': {
        fontWeight: 'normal !important',
        fontStyle: 'normal !important',
        fontSize: 'inherit !important',
      },
    },
    // Remove whitespace left over after the hidden quote
    '& blockquote + p': {
      // marginTop: '0 !important',
    },
    '& blockquote + p > br:first-child': {
      display: 'none !important',
    },
    '& p:last-child': {
      marginBottom: '0 !important',
    },
    '& img': limitImageHeightClass(),
  },
}));

export interface FeedContentBodyProps {
  html: string;
  initialWordCount: number;
  maxWordCount: number;
  /** URL to navigate to for reading the full content (when wordCount > maxWordCount) */
  continueReadingUrl?: string;
  wordCount?: number;
  onExpand?: (expanded: boolean, wordCount: number) => void;
  nofollow?: boolean;
  className?: string;
  /** Override word truncation with line clamping (number of lines) */
  clampOverride?: number;
  /** If true, don't show the inline '(read more)' suffix */
  hideSuffix?: boolean;
  /** When changed, resets to collapsed state */
  resetSignal?: number;
  /** If true, use serif style for the content */
  serifStyle?: boolean;
  /** If true, item has been read - apply style changes and text to "read again" */
  isRead?: boolean;
}

const FeedContentBody = ({
  html,
  initialWordCount,
  maxWordCount,
  continueReadingUrl,
  wordCount,
  onExpand,
  nofollow = false,
  className,
  clampOverride,
  hideSuffix,
  resetSignal,
  serifStyle = false,
  isRead = false,
}: FeedContentBodyProps) => {

  const classes = useStyles(styles);
  const navigate = useNavigate();
  const [isExpanded, setIsExpanded] = useState(false);
  
  /**  Track the previous resetSignal value to detect actual changes.
  * Required because Effects re-run when Activity shows/hides the component,
  * so we need to distinguish between Effect re-creation vs resetSignal actually changing.
  */
  const prevResetSignalRef = React.useRef<number | undefined>(resetSignal);


  useEffect(() => {
    // Only reset if resetSignal actually changed (not just Effect re-creation)
    if (prevResetSignalRef.current !== resetSignal && resetSignal !== undefined) {
      setIsExpanded(false);
    }
    prevResetSignalRef.current = resetSignal;
  }, [resetSignal]);

  const currentWordLimit = isExpanded ? maxWordCount : initialWordCount;
  const applyLineClamp = false; //to-do fix and reenable

  const handleExpand = useCallback(() => {
    if (isExpanded) return;
    
    setIsExpanded(true);
    onExpand?.(true, wordCount ?? 0);
  }, [isExpanded, onExpand, wordCount]);

  const calculateTruncationState = (): {
    truncatedHtml: string;
    wasTruncated: boolean;
    wordsLeft: number;
    suffix: string;
    actionText: string | null;
  } => {
    let truncatedHtml = html;
    let wasTruncated = false;
    let wordsLeft = 0;
    let suffix = '';
    let actionText: string | null = null;

    // If wordCount is undefined, show all content without truncation
    if (wordCount === undefined) {
      return { truncatedHtml: html, wasTruncated: false, wordsLeft: 0, suffix: '', actionText: null };
    }

    if (applyLineClamp) {
      wasTruncated = true; // assume truncated when line clamp is active, nothing bad happens if it's not
      wordsLeft = 0; // Not used when applyLineClamp is true, set to 0
      truncatedHtml = html; // Render full HTML for CSS clamping
    } else {
      // Word count truncation logic
      const { willTruncate, wordsRemaining } = calculateTruncationStatus(
        wordCount,
        currentWordLimit,
        20 
      );
      
      if (hideSuffix) {
        suffix = '...';
      } else if (willTruncate && !isExpanded) {
        const needsNavigation = wordCount > maxWordCount && continueReadingUrl;
        
        // Split on isRead because read items have significantly different UX on mobile:
        // - Mobile positioning: read items show a positioned button at bottom-right instead of inline text
        // - Separate desktop/mobile markup: read items use read-suffix-desktop/mobile classes
        if (isRead) {
          // Read items have special mobile UX: desktop shows inline text, mobile shows positioned button
          actionText = (wordCount > maxWordCount) ? `(read again, ${wordsRemaining} words →)` : '(read again)';
          
          if (needsNavigation) {
            // Navigate to full content - clicking "read again, X words" navigates
            suffix = `<span class="read-suffix-mobile">...</span><span class="read-more-suffix read-suffix-desktop read-more-navigate">... ${actionText}</span>`;
          } else {
            // Expand in place - clicking "read again" expands
            suffix = `<span class="read-suffix-mobile">...</span><span class="read-more-suffix read-suffix-desktop">... ${actionText}</span>`;
          }
        } else {
          // Unread items: simpler UX, no mobile button, text changes based on whether it navigates
          if (needsNavigation) {
            // Navigate - clicking "read X more words" navigates to full content
            suffix = `<span class="read-more-suffix read-more-navigate">... (read ${wordsRemaining} more words →)</span>`;
          } else {
            // Expand in place - clicking "read more" expands
            suffix = `<span class="read-more-suffix">... (read more)</span>`;
          }
        }
      }

      const result = truncateWithGrace(
        html,
        currentWordLimit,
        20,
        wordCount,
        suffix
      );

      truncatedHtml = result.truncatedHtml;
      wasTruncated = result.wasTruncated;
      wordsLeft = result.wordsLeft;
    }

    return { truncatedHtml, wasTruncated, wordsLeft, suffix, actionText };
  };

  const { truncatedHtml, wasTruncated, actionText } = calculateTruncationState();

  const handleContentClick = useCallback((e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    
    // If clicking on a link, let the default behavior happen
    const anchorElement = target.closest('a');
    if (anchorElement) {
      return;
    }
    
    // Only handle clicks if content is truncated and not yet expanded
    if (!wasTruncated || isExpanded || wordCount === undefined) {
      return;
    }
    
    e.preventDefault();
    
    if (wordCount > maxWordCount && continueReadingUrl) {
      navigate(continueReadingUrl);
    } else {
      handleExpand();
    }
  }, [handleExpand, wasTruncated, isExpanded, wordCount, maxWordCount, continueReadingUrl, navigate]);

  const getLineClampClass = () => {
    if (!applyLineClamp || !clampOverride) return "";
    switch (clampOverride) {
      case 1: return "[-webkit-line-clamp:1]!";
      case 2: return "[-webkit-line-clamp:2]!";
      case 3: return "[-webkit-line-clamp:3]!";
      case 4: return "[-webkit-line-clamp:4]!";
      case 5: return "[-webkit-line-clamp:5]!";
      case 6: return "[-webkit-line-clamp:6]!";
      case 8: return "[-webkit-line-clamp:8]!";
      case 10: return "[-webkit-line-clamp:10]!";
      default:
        // eslint-disable-next-line no-console
        console.warn(`No specific class for line clamp value: ${clampOverride}, using default`);
        return "[-webkit-line-clamp:4]!";
    }
  };

  const styleType = serifStyle ? 'ultraFeedPost' : 'ultraFeed';

  const handleActionClick = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // If total content exceeds maxWordCount → navigate
    // If total content fits within maxWordCount → expand
    if (wordCount && wordCount > maxWordCount && continueReadingUrl) {
      navigate(continueReadingUrl);
    } else{
      handleExpand();
    }
  }, [wordCount, maxWordCount, continueReadingUrl, navigate, handleExpand]);

  return (
    <div
      className={classNames(
        "relative [&_.read-more-suffix]:ml-0 [&_.read-more-suffix]:inline [&_.read-more-suffix]:cursor-pointer [&_.read-more-suffix]:font-sans [&_.read-more-suffix]:text-ultra-feed-dim max-md:[&_.read-suffix-desktop]:hidden [&_.read-suffix-mobile]:hidden max-md:[&_.read-suffix-mobile]:inline",
        className,
      )}
    >
      <ContentStyles contentType={styleType}>
        <div className="relative">
          <div 
            onClick={handleContentClick}
            className={classNames(wasTruncated && !isExpanded && "cursor-pointer")}
          >
            <ContentItemBody
              dangerouslySetInnerHTML={{ __html: truncatedHtml }}
              nofollow={nofollow}
              lazyLoadImages
              className={classNames(
                applyLineClamp && wasTruncated && classes.lineClamp,
                applyLineClamp && wasTruncated && getLineClampClass(),
                !isExpanded && "[&_img]:mx-auto [&_img]:my-0 [&_img]:block [&_img]:max-h-[250px]! [&_img]:object-contain max-md:[&_img]:max-h-none!",
              )}
            />
          </div>
          {wasTruncated && !isExpanded && isRead && (
            <div className={classNames(
              "hidden max-md:pointer-events-none max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:z-1 max-md:block max-md:bg-[linear-gradient(to_bottom,transparent_0%,var(--lw-background-color-ultra-feed-read-background-mobile)_100%)] max-md:opacity-80",
              // LessWrong body2 lineHeight is 19.8px, so 3 lines = ~60px
              "max-md:h-[60px]",
            )} />
          )}
          {actionText && wasTruncated && !isExpanded && (
            <span 
              className="hidden max-md:absolute max-md:right-2 max-md:bottom-0 max-md:z-2 max-md:inline-block max-md:cursor-pointer max-md:bg-ultra-feed-read-background-mobile max-md:pr-1 max-md:pl-2 max-md:font-sans max-md:[font-size:inherit] max-md:text-ultra-feed-dim"
              onClick={handleActionClick}
            >
              {actionText}
            </span>
          )}
        </div>
      </ContentStyles>
    </div>
  );
};

export default FeedContentBody;
