import React from 'react';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { maxSearchFilterIds, SearchTagMatch } from '@/lib/search/searchFilters';
import SearchSegmentedControl, { SearchSegment } from './SearchSegmentedControl';
import ErrorBoundary from '../common/ErrorBoundary';
import LocalOfferOutlinedIcon from '@/lib/vendor/@material-ui/icons/src/LocalOfferOutlined';
import { SearchFilterPills, SearchWikitagPill, searchPickerFieldStyles } from './SearchFilterPills';
import dynamic from 'next/dynamic';
import classNames from 'classnames';

const TagsSearchAutoComplete = dynamic(() => import('./TagsSearchAutoComplete'), { ssr: false });

const styles = defineStyles("SearchWikitagsBar", (theme: ThemeType) => ({
  root: {display: "flex", alignItems: "flex-start", gap: 8, minWidth: 0},
  picker: {flex: 1, display: "flex", flexDirection: "column", gap: 6, minWidth: 0},
  match: {flexDirection: "column", justifyContent: "space-around", alignSelf: "stretch", flexShrink: 0, "& > button": {flex: "none"}},
  field: {display: "flex", alignItems: "flex-start", gap: 8},
  fieldIcon: {width: 18, height: 18, marginTop: 11, flexShrink: 0, color: theme.palette.text.dim},
  autoComplete: {flex: 1, minWidth: 0},
}));

const tagMatchSegments: SearchSegment<SearchTagMatch>[] = [
  {value: "any", label: "Any tag", ariaLabel: "Match any wikitag"},
  {value: "all", label: "All tags", ariaLabel: "Match all wikitags"},
];

const SearchWikitagsBar = ({tagIds, onChange, match, onMatchChange}: {
  tagIds: string[],
  match: SearchTagMatch,
  onMatchChange: (match: SearchTagMatch) => void,
  onChange: (tagIds: string[]) => void,
}) => {
  const classes = useStyles(styles);
  const fieldClasses = useStyles(searchPickerFieldStyles);
  const add = (tagId: string) => {
    if (!tagIds.includes(tagId)) onChange([...tagIds, tagId]);
  };
  const remove = (tagId: string) => onChange(tagIds.filter(id => id !== tagId));
  return <div className={classes.root} role="group" aria-label="Wikitags">
    <div className={classes.picker}>
      {!!tagIds.length && <SearchFilterPills label="Selected wikitags">
        {tagIds.map(tagId => <SearchWikitagPill key={tagId} tagId={tagId} onRemove={remove} />)}
      </SearchFilterPills>}
      {tagIds.length < maxSearchFilterIds && <ErrorBoundary>
        <div className={classNames(fieldClasses.field, classes.field)}>
          <LocalOfferOutlinedIcon aria-hidden="true" className={classes.fieldIcon} />
          <div className={classes.autoComplete}>
            <TagsSearchAutoComplete clickAction={add} placeholder="Filter by wikitags" hidePostCount facetFilters={{wikiOnly: false}} />
          </div>
        </div>
      </ErrorBoundary>}
    </div>
    {tagIds.length > 1 && <SearchSegmentedControl className={classes.match} label="Match wikitags" segments={tagMatchSegments} value={match} onChange={onMatchChange} />}
  </div>;
};

export default SearchWikitagsBar;
