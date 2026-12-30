import React from 'react';
import { useStyles } from '@/components/hooks/useStyles';
import { maxSearchFilterIds, SearchTagMatch } from '@/lib/search/searchFilters';
import SearchSegmentedControl, { SearchSegment } from './SearchSegmentedControl';
import ErrorBoundary from '../common/ErrorBoundary';
import LocalOfferOutlinedIcon from '@/lib/vendor/@material-ui/icons/src/LocalOfferOutlined';
import { SearchFilterPills, SearchWikitagPill, searchPickerFieldStyles } from './SearchFilterPills';
import dynamic from 'next/dynamic';
import classNames from 'classnames';

const TagsSearchAutoComplete = dynamic(() => import('./TagsSearchAutoComplete'), { ssr: false });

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
  const fieldClasses = useStyles(searchPickerFieldStyles);
  const add = (tagId: string) => {
    if (!tagIds.includes(tagId)) onChange([...tagIds, tagId]);
  };
  const remove = (tagId: string) => onChange(tagIds.filter(id => id !== tagId));
  return <div className="flex min-w-0 items-start gap-2" role="group" aria-label="Wikitags">
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      {!!tagIds.length && <SearchFilterPills label="Selected wikitags">
        {tagIds.map(tagId => <SearchWikitagPill key={tagId} tagId={tagId} onRemove={remove} />)}
      </SearchFilterPills>}
      {tagIds.length < maxSearchFilterIds && <ErrorBoundary>
        <div className={classNames(fieldClasses.field, "flex items-start gap-2")}>
          <LocalOfferOutlinedIcon aria-hidden="true" className="mt-[11px] size-[18px] shrink-0 text-dim" />
          <div className="min-w-0 flex-1">
            <TagsSearchAutoComplete clickAction={add} placeholder="Filter by wikitags" hidePostCount facetFilters={{wikiOnly: false}} />
          </div>
        </div>
      </ErrorBoundary>}
    </div>
    {tagIds.length > 1 && <SearchSegmentedControl className="shrink-0 flex-col justify-around self-stretch [&>button]:flex-none" label="Match wikitags" segments={tagMatchSegments} value={match} onChange={onMatchChange} />}
  </div>;
};

export default SearchWikitagsBar;
