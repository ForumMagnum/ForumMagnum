import React from 'react';
import GlobeAltIcon from '@heroicons/react/24/outline/GlobeAltIcon';
import { SearchIndexCollectionName } from '@/lib/search/searchUtil';
import { searchKinds } from './SearchKindBar';
import SearchDropdown from './SearchDropdown';

/** The kind chips folded into one button, for widths where the chips don't fit. */
const SearchKindMenu = ({enabled, onToggle, onClear, className}: {
  enabled: SearchIndexCollectionName[],
  onToggle: (type: SearchIndexCollectionName) => void,
  onClear: () => void,
  className?: string,
}) => {
  const isAll = !enabled.length || enabled.length === searchKinds.length;
  const selected = searchKinds.filter(({type}) => enabled.includes(type));
  const ButtonIcon = (!isAll && selected.length === 1) ? selected[0].Icon : GlobeAltIcon;
  return <SearchDropdown
    className={className}
    label="Search content kinds"
    buttonLabel={isAll ? "All content types" : selected.map(kind => kind.label).join(", ")}
    ButtonIcon={ButtonIcon}
    multiple
    options={[
      {key: "all", label: "All content types", Icon: GlobeAltIcon, checked: isAll, onSelect: onClear},
      ...searchKinds.map(({type, label, Icon}) => ({
        key: type, label, Icon, checked: enabled.includes(type), onSelect: () => onToggle(type),
      })),
    ]}
  />;
};

export default SearchKindMenu;
