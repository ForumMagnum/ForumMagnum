export interface SearchResultLimits {
  default: number;
  max: number;
}

export const combinedSearchLimits: SearchResultLimits = { default: 20, max: 100 };
export const keywordSearchLimits: SearchResultLimits = { default: 5, max: 20 };
