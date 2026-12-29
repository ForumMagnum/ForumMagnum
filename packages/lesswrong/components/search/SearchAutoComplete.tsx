import React from 'react';
import { Configure } from 'react-instantsearch-dom';
import { InstantSearch } from '../../lib/utils/componentsWithChildren';
import { getSearchClient, isSearchEnabled, SearchIndexCollectionName } from '../../lib/search/searchUtil';
import { connectAutoComplete } from 'react-instantsearch/connectors';
import Autosuggest, { OnSuggestionSelected } from 'react-autosuggest';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { useCaptureSearchStateChange, useCaptureSearchResultSelected } from './useSearchAnalytics';

const styles = defineStyles("SearchAutoComplete", (theme: ThemeType) => ({
  autoComplete: {
    '& input': {
      fontWeight: theme.typography.body2.fontWeight,
      fontSize: theme.typography.body2.fontSize,
      lineHeight: theme.typography.body2.lineHeight,
      fontFamily: theme.typography.body2.fontFamily,
      color: theme.typography.body2.color,
      backgroundColor: "transparent"
    },
    "& li": {
      listStyle: "none",
    },
    "& .react-autosuggest__suggestion--highlighted": {
      backgroundColor: theme.palette.panelBackground.darken05,
    },
    "& ul": {
      marginLeft: 0,
      paddingLeft: 0,
    },
  }
}));

export type SearchAutoCompleteStyles = typeof styles;

export const formatFacetFilters = (
  facetFilters?: Record<string, boolean | string>,
): string[][] | undefined =>
  facetFilters
    ? [Object.keys(facetFilters).map((key) => `${key}:${facetFilters[key]}`)]
    : undefined;

const SearchAutoComplete = ({clickAction, placeholder, noSearchPlaceholder, renderSuggestion, hitsPerPage=7, indexName, resultType, renderInputComponent, facetFilters}: {
  clickAction: (_id: string, object: any) => void,
  placeholder: string,
  noSearchPlaceholder: string,
  renderSuggestion: any,
  hitsPerPage?: number,
  indexName: string,
  resultType: SearchIndexCollectionName,
  renderInputComponent?: any,
  facetFilters?: Record<string, boolean>,
}) => {
  const classes = useStyles(styles);
  const captureResultSelected = useCaptureSearchResultSelected();
  const onSearchStateChange = useCaptureSearchStateChange("searchAutoComplete", resultType, indexName);

  if (!isSearchEnabled()) {
    // Fallback for when search is unavailable (ie, local development installs).
    // This isn't a particularly nice UI, but it's functional enough to be able
    // to test other things.
    return <input type="text" placeholder={noSearchPlaceholder} onKeyPress={ev => {
      if (ev.charCode===13) {
        const id = (ev.target as HTMLInputElement).value;
        clickAction(id, null);
        ev.preventDefault();
      }
    }}/>;
  }

  const onSuggestionSelected: OnSuggestionSelected<any> = (event, { suggestion, suggestionIndex }) => {
    event.preventDefault();
    event.stopPropagation();
    captureResultSelected({
      resultId: suggestion._id,
      resultType,
      position: suggestionIndex,
      indexName,
      context: "searchAutoComplete",
    });
    clickAction(suggestion._id, suggestion)
  }
  return <InstantSearch
    indexName={indexName}
    searchClient={getSearchClient()}
    onSearchStateChange={onSearchStateChange}
  >
    <div className={classes.autoComplete}>
      { /* @ts-ignore */ }
      <AutocompleteTextbox onSuggestionSelected={onSuggestionSelected} placeholder={placeholder} renderSuggestion={renderSuggestion} renderInputComponent={renderInputComponent}/>
      <Configure
        hitsPerPage={hitsPerPage}
        facetFilters={formatFacetFilters(facetFilters)}
      />
    </div>
  </InstantSearch>
}

const AutocompleteTextbox = connectAutoComplete(
  ({
    // From connectAutoComplete HoC
    hits, currentRefinement, refine,
    // From SearchAutoComplete
    // Extra props that DefinitelyTyped didn't annotate, but which we do pass
    // (in the usage in SearchAutoComplete above). We could maybe eliminate the
    // need for this ts-ignore by merging the functions.
    // @ts-ignore
    onSuggestionSelected, placeholder, renderSuggestion, renderInputComponent
  }) => {
    return (
      <Autosuggest
        suggestions={hits}
        onSuggestionSelected={onSuggestionSelected}
        onSuggestionsFetchRequested={({ value }) => refine(value)}
        onSuggestionsClearRequested={() => refine('')}
        getSuggestionValue={hit => hit.title}
        renderInputComponent={renderInputComponent}
        renderSuggestion={renderSuggestion}
        inputProps={{
          placeholder: placeholder,
          value: currentRefinement,
          onChange: () => {},
        }}
        highlightFirstSuggestion
      />
    );
  }
);

export default SearchAutoComplete;



