import { reviewWinnerCategories } from '@/lib/reviewUtils';

/**
 * The Best of LessWrong lives in the Library: its address, for what used to be /bestoflesswrong with a year or a
 * category, opens that year (in the by-year view) or that category (in the Best of LessWrong view).
 */
export function bestOfLessWrongLibraryUrl(year?: string, category?: string): string {
  if (year && /^\d{4}$/.test(year)) {
    return `/library?view=years&x=${encodeURIComponent(`g:y:${year}`)}`;
  }
  if (category && reviewWinnerCategories.has(category)) {
    return `/library?view=bestoflesswrong&x=${encodeURIComponent(`g:t:${category}`)}`;
  }
  return "/library?view=bestoflesswrong";
}
