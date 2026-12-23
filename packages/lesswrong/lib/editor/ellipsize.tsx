import { truncatise, type TruncatiseOptions } from '../truncatise';
import uniq from 'lodash/uniq';
import { getElementSourceRanges, replaceSourceRanges } from '../utils/htmlSourceRanges';

export const highlightMaxChars = 2400;
export const GTP2_TRUNCATION_CHAR_COUNT = 400;
export const SMALL_TRUNCATION_CHAR_COUNT = 750;
export const LARGE_TRUNCATION_CHAR_COUNT = 1600;
export const TRUNCATION_KARMA_THRESHOLD = 10

/**
 * Split the <style> elements (eg MathJax's stylesheet) out of an HTML
 * fragment, so that they can be kept when the rest of it is truncated.
 */
export function splitOutStyleElements(html: string): { styles: string[], htmlWithoutStyles: string } {
  if (!html.includes('<style')) {
    return { styles: [], htmlWithoutStyles: html };
  }
  const styleRanges = getElementSourceRanges(html, 'style');
  return {
    styles: styleRanges.map(({ start, end }) => html.slice(start, end)),
    htmlWithoutStyles: replaceSourceRanges(html, styleRanges, () => ''),
  };
}

/**
 * Truncate HTML without its <style> elements, and get the ones that the result
 * needs. MathJax's is around 15KB, which is much larger than a typical excerpt,
 * so it's left out if all of the math was cut off.
 */
function truncateSeparatelyFromStyles(html: string, options: TruncatiseOptions): { truncatedHtml: string, styles: string } {
  const { styles, htmlWithoutStyles } = splitOutStyleElements(html);
  const truncatedHtml = truncatise(htmlWithoutStyles, options);
  const mathJaxPrefix = /mjx-/i;
  const hasMath = mathJaxPrefix.test(truncatedHtml);
  const neededStyles = uniq(styles).filter(style => hasMath || !mathJaxPrefix.test(style));
  return { truncatedHtml, styles: neededStyles.join("") };
}

export const highlightFromHTML = (html: string | null): string => {
  if (!html) return ""
  const { truncatedHtml, styles } = truncateSeparatelyFromStyles(html, {
    TruncateLength: highlightMaxChars,
    TruncateBy: "characters",
    Suffix: '... ',
  });
  return truncatedHtml + styles;
};

export const getTruncatedLength = (truncateLength: number) => Math.floor(truncateLength - (truncateLength/4)) || truncateLength;

export const truncateToExactLength = (
  html: string|null|undefined,
  length: number,
  truncateBy: "words" | "characters" | "paragraphs" = "characters",
  suffix = "...",
  allowTruncationMidWord = true,
) => {
  if (!html) return ""
  const { truncatedHtml, styles } = truncateSeparatelyFromStyles(html, {
    TruncateLength: length,
    TruncateBy: truncateBy,
    Suffix: suffix,
    Strict: allowTruncationMidWord,
  });
  return styles + truncatedHtml;
}

/**
 * Cuts to 3/4 of `truncateLength`; see `getTruncatedLength`
 */
export const truncate = (
  html: string|null|undefined,
  truncateLength: number,
  truncateBy?: "words" | "characters" | "paragraphs",
  suffix?: string,
  allowTruncationMidWord?: boolean,
) => truncateToExactLength(html, getTruncatedLength(truncateLength), truncateBy, suffix, allowTruncationMidWord);

export const calculateTruncationStatus = (
  totalWordCount: number, 
  maxLengthWords: number, 
  graceWords: number = 0
): {
  willTruncate: boolean,
  wordsRemaining: number
} => {
  const wordsLeft = totalWordCount - maxLengthWords;
  
  if (wordsLeft < graceWords) {
    return { willTruncate: false, wordsRemaining: 0 };
  }
  
  return { willTruncate: true, wordsRemaining: totalWordCount - getTruncatedLength(maxLengthWords) };
};

export const truncateWithGrace = (html: string, maxLengthWords: number, graceWords: number, rawWordCount: number, suffix?: string): {
  truncatedHtml: string,
  wasTruncated: boolean,
  wordsLeft: number,
} => {
  const { willTruncate, wordsRemaining } = calculateTruncationStatus(
    rawWordCount, 
    maxLengthWords, 
    graceWords
  );
  
  if (!willTruncate) {
    return {
      truncatedHtml: html,
      wasTruncated: false,
      wordsLeft: 0,
    };
  }
  
  const truncatedHtml = truncate(html, maxLengthWords, "words", suffix);
  
  if (truncatedHtml === html) {
    return {
      truncatedHtml: html,
      wasTruncated: false,
      wordsLeft: 0,
    };
  }
  
  return {
    truncatedHtml,
    wordsLeft: wordsRemaining,
    wasTruncated: true,
  };
}

export function getTruncationCharCount (comment: CommentsList, postPage?: boolean) {
  const commentIsByGPT2 = !!(comment && comment.user && comment.user.displayName === "GPT2")
  if (commentIsByGPT2) return GTP2_TRUNCATION_CHAR_COUNT

  const commentIsRecent = new Date(comment.postedAt) > new Date(new Date().getTime()-(2*24*60*60*1000)); // past 2 days
  const commentIsHighKarma = typeof comment.baseScore === 'number' && comment.baseScore >= TRUNCATION_KARMA_THRESHOLD
  
  if (postPage) {
    return (commentIsRecent || commentIsHighKarma) ? LARGE_TRUNCATION_CHAR_COUNT : SMALL_TRUNCATION_CHAR_COUNT
  } else {
    return SMALL_TRUNCATION_CHAR_COUNT
  }
}

export const answerTocExcerptFromHTML = (html: string): string => {
  if(!html) return ""
  const firstParagraph = truncateSeparatelyFromStyles(html, {
    TruncateLength: 1,
    TruncateBy: "paragraphs",
    Suffix: '',
  });
  const excerpt = truncateSeparatelyFromStyles(firstParagraph.truncatedHtml + firstParagraph.styles, {
    TruncateLength: 70,
    TruncateBy: "characters",
    Suffix: "...",
  });
  return excerpt.truncatedHtml + excerpt.styles;
};

export function commentExcerptFromHTML (comment: CommentsList, postPage?: boolean) {
  const html = comment.contents?.html;
  if(!html) return ""
  const { htmlWithoutStyles } = splitOutStyleElements(html);

  const truncationCharCount = getTruncationCharCount(comment, postPage)

  if (htmlWithoutStyles.length > truncationCharCount) {
    const { truncatedHtml, styles } = truncateSeparatelyFromStyles(html, {
      // We want the amount comments get truncated to to be less than the threshold at which they are truncated, so that users don't have the experience of expanding a comment only to see a couple more words (which just feels silly).
  
      // This varies by the size of the comment or truncation amount, and reducing it by 1/4th seems about right.
      TruncateLength: Math.floor(truncationCharCount - (truncationCharCount/4)),
      TruncateBy: "characters",
      Suffix: `... <span class="read-more-button">(read more)</span>`,
    });
    return truncatedHtml + styles;
  } else {
    return html
  }
};

