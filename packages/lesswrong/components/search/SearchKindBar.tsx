import React from 'react';
import classNames from 'classnames';
import { SearchIndexCollectionName } from '@/lib/search/searchUtil';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import SearchChip from './SearchChip';
import GlobeAltIcon from '@heroicons/react/24/outline/GlobeAltIcon';
import PersonIcon from '@/lib/vendor/@material-ui/icons/src/Person';
import DescriptionIcon from '@/lib/vendor/@material-ui/icons/src/Description';
import LocalOfferOutlinedIcon from '@/lib/vendor/@material-ui/icons/src/LocalOfferOutlined';
import ChatBubbleOutlineIcon from '@/lib/vendor/@material-ui/icons/src/ChatBubbleOutline';
import LocalLibraryIcon from '@/lib/vendor/@material-ui/icons/src/LocalLibrary';
import { breakpoints } from '@/lib/breakpoints';

export interface SearchKind {
  type: SearchIndexCollectionName;
  label: string;
  Icon: typeof PersonIcon;
}

export const searchKinds: SearchKind[] = [
  { type: "Users", label: "User", Icon: PersonIcon },
  { type: "Posts", label: "Post", Icon: DescriptionIcon },
  { type: "Tags", label: "Wikitag", Icon: LocalOfferOutlinedIcon },
  { type: "Comments", label: "Comment", Icon: ChatBubbleOutlineIcon },
  { type: "Sequences", label: "Sequence", Icon: LocalLibraryIcon },
];

export function searchKindOfHit(hit: {_index: string}): SearchKind | undefined {
  return searchKinds.find(({type}) => type.toLowerCase() === hit._index);
}

export function toggleSearchKind(kinds: SearchIndexCollectionName[], type: SearchIndexCollectionName): SearchIndexCollectionName[] {
  return kinds.includes(type) ? kinds.filter(kind => kind !== type) : [...kinds, type];
}

const styles = defineStyles("SearchKindBar", (theme: ThemeType) => ({
  root: {
    display: "flex",
    justifyContent: "space-between",
    gap: 4,
    padding: 4,
    overflowX: "auto",
    [breakpoints.down('xs')]: {
      gap: 0,
      padding: "4px 0",
      "& > button": {
        padding: "2px 6px",
        gap: 1,
      },
    },
  },
}));

const SearchKindBar = ({enabled, onToggle, onClear, className}: {
  enabled: SearchIndexCollectionName[],
  onClear?: () => void,
  onToggle: (type: SearchIndexCollectionName) => void,
  className?: string,
}) => {
  const classes = useStyles(styles);
  return <div className={classNames(classes.root, className)} role="group" aria-label="Search content kinds">
    {onClear && <SearchChip Icon={GlobeAltIcon} selected={!enabled.length || enabled.length === searchKinds.length} onToggle={onClear}>All</SearchChip>}
    {searchKinds.map(({type, label, Icon}) => <SearchChip
      key={type}
      Icon={Icon}
      selected={enabled.includes(type)}
      onToggle={() => onToggle(type)}
    >
      {label}
    </SearchChip>)}
  </div>;
};

export default SearchKindBar;
