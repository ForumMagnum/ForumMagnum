import { usEnglishHyphenationExceptions, usEnglishHyphenationPatterns } from "./hyphenationPatterns";

/**
 * Frank Liang's pattern-based hyphenation, as used by TeX.
 *
 * Every pattern that occurs in a word (written with a dot at each end) votes
 * on the gaps between the letters it covers, with a digit per gap. The
 * highest digit for each gap wins, and the word may be broken at the gaps
 * where that digit is odd.
 */

/** The fewest letters that may be left before the first break and after the last one */
const minLettersBeforeBreak = 2;
const minLettersAfterBreak = 3;

interface HyphenationRules {
  /** For each pattern's letters, its digit for each gap, starting with the one before its first letter */
  patternLevels: Map<string, number[]>
  longestPattern: number
  /** For words which the patterns get wrong, the places they can be broken */
  exceptions: Map<string, number[]>
}

function parsePattern(pattern: string): [letters: string, levels: number[]] {
  const letters = pattern.replace(/\d/g, "");
  const levels = new Array<number>(letters.length + 1).fill(0);
  let gap = 0;
  for (const char of pattern) {
    if (char >= "0" && char <= "9") {
      levels[gap] = Number(char);
    } else {
      gap++;
    }
  }
  return [letters, levels];
}

function parseException(exception: string): [word: string, breaks: number[]] {
  const parts = exception.split("-");
  const breaks = parts.slice(0, -1).map((_, i) => parts.slice(0, i + 1).join("").length);
  return [parts.join(""), breaks];
}

function compileRules(): HyphenationRules {
  const patterns = usEnglishHyphenationPatterns.trim().split(/\s+/).map(parsePattern);
  return {
    patternLevels: new Map(patterns),
    longestPattern: Math.max(...patterns.map(([letters]) => letters.length)),
    exceptions: new Map(usEnglishHyphenationExceptions.trim().split(/\s+/).map(parseException)),
  };
}

let compiledRules: HyphenationRules|null = null;
const breaksByWord = new Map<string, number[]>();

function findBreaks(word: string, rules: HyphenationRules): number[] {
  const exception = rules.exceptions.get(word);
  if (exception) return exception;

  const dotted = `.${word}.`;
  const levels = new Array<number>(dotted.length + 1).fill(0);
  for (let start = 0; start < dotted.length; start++) {
    const longest = Math.min(rules.longestPattern, dotted.length - start);
    for (let length = 1; length <= longest; length++) {
      const patternLevels = rules.patternLevels.get(dotted.slice(start, start + length));
      if (!patternLevels) continue;
      for (let i = 0; i < patternLevels.length; i++) {
        levels[start + i] = Math.max(levels[start + i], patternLevels[i]);
      }
    }
  }

  const breaks: number[] = [];
  for (let offset = minLettersBeforeBreak; offset <= word.length - minLettersAfterBreak; offset++) {
    // The gap before word[offset] is the gap before dotted[offset + 1]
    if (levels[offset + 1] % 2 === 1) {
      breaks.push(offset);
    }
  }
  return breaks;
}

/**
 * The offsets within a word at which it can be hyphenated, in ascending
 * order. The word should consist only of the letters A to Z, in either case;
 * anything else isn't hyphenated.
 */
export function getHyphenationPoints(word: string): number[] {
  if (word.length < minLettersBeforeBreak + minLettersAfterBreak || !/^[a-zA-Z]+$/.test(word)) {
    return [];
  }
  const lowercased = word.toLowerCase();
  const cached = breaksByWord.get(lowercased);
  if (cached) return cached;

  compiledRules ??= compileRules();
  const breaks = findBreaks(lowercased, compiledRules);
  breaksByWord.set(lowercased, breaks);
  return breaks;
}
