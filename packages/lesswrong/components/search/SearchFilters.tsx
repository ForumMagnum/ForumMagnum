import React, { MutableRefObject } from 'react';
import type { RefinementListExposed, RefinementListProvided } from 'react-instantsearch/connectors';
import { ToggleRefinement, NumericMenu, ClearRefinements, connectRefinementList } from 'react-instantsearch-dom';
import Select from '@/lib/vendor/@material-ui/core/src/Select';
import {
  SearchIndexCollectionName,
  ElasticSorting,
  elasticCollectionIsCustomSortable,
  formatElasticSorting,
  getElasticSortingsForCollection,
} from '../../lib/search/searchUtil';
import IconButton from '@/lib/vendor/@material-ui/core/src/IconButton';
import TagMultiselect from "../form-components/TagMultiselect";
import { Typography } from "../common/Typography";
import { MenuItem } from "../common/Menus";
import ForumIcon from "../common/ForumIcon";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';

const styles = defineStyles("SearchFilters", (theme: ThemeType) => ({
  filtersColumn: {
    flex: 'none',
    width: 250,
    maxWidth: "100%",
    "& input": { accentColor: theme.palette.primary.main },
    "& input[type=checkbox], & input[type=radio]": {
      width: 16, height: 16, margin: 0,
    },
    maxHeight: "max-content",
    fontFamily: theme.typography.fontFamily,
    color: theme.palette.grey[800],
    '& .ais-NumericMenu': {
      marginBottom: 16
    },
    '& .ais-NumericMenu-item': {
      marginTop: 5
    },
    '& .ais-NumericMenu-label': {
      display: 'flex',
      alignItems: "center",
      minHeight: 26,
      columnGap: 8
    },
    '& .ais-ToggleRefinement-label': {
      display: 'flex',
      columnGap: 8,
      alignItems: 'center',
      marginTop: 12
    },
    '& .ais-ClearRefinements': {
      color: theme.palette.primary.main,
      marginTop: 20
    },
    '& .ais-ClearRefinements-button--disabled': {
      display: 'none'
    },
  },
  filtersHeadlineWrapper: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    height: 48,
    marginBottom: 8,
  },
  filtersHeadline: {
    fontWeight: 500,
    fontFamily: theme.palette.fonts.sansSerifStack,
    "&:not(:first-child)": {
      marginTop: 20,
    },
  },
  closeIconButton: {
    [breakpoints.up('md')]: {
      display: 'none'
    },
  },
  closeIcon: {},
  filterLabel: {
    fontSize: 14,
    color: theme.palette.grey[600],
    marginBottom: 6
  },
  sort: {
    borderRadius: theme.borderRadius.small,
    width: "100%",
  }
}));

type TagsRefinementProps = {
  tagsFilter?: Array<string>,
  setTagsFilter?: Function
}

// filters by tags
const TagsRefinementList = ({ tagsFilter, setTagsFilter }:
  RefinementListProvided & TagsRefinementProps
) => {
  return <TagMultiselect
    value={tagsFilter ?? []}
    placeholder={`Filter by wikitags`}
    hidePostCount
    startWithBorder
    updateCurrentValues={(values: Array<string>) => {
      setTagsFilter && setTagsFilter(values)
    }}
  />
}
const CustomTagsRefinementList = connectRefinementList(TagsRefinementList) as React.ComponentClass<RefinementListExposed & TagsRefinementProps>

const SearchFilters = ({tab, tagsFilter, handleUpdateTagsFilter, onSortingChange, sorting, dateRangeValues, setModalOpen}: {
  tab: SearchIndexCollectionName
  tagsFilter: Array<string>
  handleUpdateTagsFilter: (tags: Array<string>) => void
  onSortingChange: (sorting: string) => void
  sorting: ElasticSorting
  dateRangeValues: Array<MutableRefObject<number>>
  setModalOpen: (open: boolean) => void
}) => {
  const classes = useStyles(styles);
  const [pastDay, pastWeek, pastMonth, pastYear] = dateRangeValues;
  return <div className={classes.filtersColumn}>
    <div className={classes.filtersHeadlineWrapper}>
      <Typography variant="headline" className={classes.filtersHeadline}>Filters</Typography>
      <IconButton className={classes.closeIconButton} onClick={() => setModalOpen(false)}>
        <ForumIcon icon="Close" />
      </IconButton>
    </div>
    {['Posts', 'Comments', 'Sequences', 'Users'].includes(tab) && <>
      <div className={classes.filterLabel}>
        Filter by {tab === 'Users' ? 'joined' : 'posted'} date
      </div>
      <NumericMenu
        attribute="publicDateMs"
        items={[
          { label: 'All' },
          { label: 'Past 24 hours', start: pastDay.current },
          { label: 'Past week', start: pastWeek.current },
          { label: 'Past month', start: pastMonth.current },
          { label: 'Past year', start: pastYear.current },
        ]}
      />
    </>}
    {['Posts', 'Comments', 'Users'].includes(tab) && <CustomTagsRefinementList
      attribute="tags._id"
      defaultRefinement={tagsFilter}
      tagsFilter={tagsFilter}
      setTagsFilter={handleUpdateTagsFilter}
    />
    }
    {tab === 'Posts' && <ToggleRefinement
      attribute="curated"
      label="Curated"
      value={true}
    />}
    {tab === 'Posts' && <ToggleRefinement
      attribute="isEvent"
      label="Exclude events"
      value={false}
      defaultRefinement={true}
    />}
    {tab === 'Tags' && <ToggleRefinement
      attribute="core"
      label="Core topic"
      value={true}
    />}
    <ClearRefinements />

    {elasticCollectionIsCustomSortable(tab) &&
      <>
        <Typography variant="headline" className={classes.filtersHeadline}>
          Sort
        </Typography>
        <Select
          value={sorting}
          onChange={(e) => onSortingChange(e.target.value)}
          className={classes.sort}
        >
          {getElasticSortingsForCollection(tab).map((name, i) =>
            <MenuItem key={i} value={name}>
              {formatElasticSorting(name)}
            </MenuItem>
          )}
        </Select>
      </>
    }
  </div>
}


export default SearchFilters


