import React, { useCallback, useState } from 'react';
import FormLabel from '@/lib/vendor/@material-ui/core/src/FormLabel';
import classNames from 'classnames';
import SingleTagItem from "./SingleTagItem";
import TagsSearchAutoComplete from "../search/TagsSearchAutoComplete";
import ErrorBoundary from "../common/ErrorBoundary";
import SectionTitle from "../common/SectionTitle";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';
import { getClassName } from '@/lib/jssStyles';
import type { SearchAutoCompleteStyles } from '@/components/search/SearchAutoComplete';

const styles = defineStyles('TagMultiselect', (theme: ThemeType) => ({
  label: {
    display: 'block',
    fontSize: 10,
    marginBottom: 8
  },
  sectionTitle: {
    fontSize: 12,
  },
  greyContainer: {
    width: "100%",
    borderRadius: theme.borderRadius.default,
    background: theme.palette.panelBackground.loginInput,
    color: `${theme.palette.grey[1000]} !important`,
    fontSize: 14,
    fontWeight: 500,
    padding: 8,
    display: "flex",
    flexWrap: "wrap",
    gap: "2px",
    minHeight: 46,
    [breakpoints.down("xs")]: {
      flexDirection: "column",
    },
  },
  greyInnerContainer: {
    display: "contents",
  },
  greyTagContainer: {
    display: "contents",
  },
  greyTag: {
    height: 30,
    margin: 0,
  },
  inputContainer: {
    display: 'inline-block',
    width: '100%',
    maxWidth: 350,
    border: "none",
    marginBottom: 8,
    [`& .${getClassName<SearchAutoCompleteStyles>("SearchAutoComplete", "autoComplete")} input`]: {
      fontSize: 13
    },
    '& input': {
      width: '100%',
      cursor: "pointer",
    }
  },
  inputGrey: {
    margin: "3px 0 0 8px",
    "& input": {
      fontSize: "14px !important",
    },
  },
  focused: {
    border: theme.palette.border.extraFaint,
    borderRadius: 3,
    padding: 5,
    '& input': {
      cursor: "text"
    }
  },
}));

const TagMultiselect = ({value, label, placeholder, hidePostCount=false, startWithBorder=false, isVotingContext, updateCurrentValues, variant}: {
  value: Array<string>,
  label?: React.ReactNode,
  placeholder?: string,
  hidePostCount?: boolean,
  startWithBorder?: boolean,
  isVotingContext?: boolean,
  updateCurrentValues(values: Array<string>): void,
  variant?: "default" | "grey",
}) => {
  const classes = useStyles(styles);
  const [focused, setFocused] = useState(startWithBorder)

  const onFocus = useCallback(() => setFocused(true), []);

  const addTag = useCallback((id: string, tag: SearchTag | null) => {
    const ids = [...(tag?.parentTagId ? [tag.parentTagId] : []), id].filter(id => !value.includes(id))
    if (ids.length) {
      const newValue = value.concat(ids)
      updateCurrentValues(newValue)
    }
  }, [value, updateCurrentValues]);

  const removeTag = useCallback((id: string) => {
    if (value.includes(id)) {
      updateCurrentValues(value.filter(tag => tag !== id))
    }
  }, [value, updateCurrentValues]);
  const isGrey = variant === "grey";
  const labelNode = isGrey
    ? <SectionTitle title={label} noTopMargin titleClassName={classes.sectionTitle} />
    : <FormLabel className={classes.label}>{label}</FormLabel>;

  return (
    <div>
      {label && labelNode}
      <div className={classNames(isGrey && classes.greyContainer)}>
        <div className={classNames(isGrey && classes.greyInnerContainer)}>
          <div className={classNames(isGrey && classes.greyTagContainer)}>
            {value.map(tagId => {
              return <SingleTagItem
                key={tagId}
                documentId={tagId}
                onDelete={(_: string) => removeTag(tagId)}
                className={classNames(isGrey && classes.greyTag)}
              />
            })}
          </div>
        </div>
        <ErrorBoundary>
          <div onClick={onFocus} className={classNames(classes.inputContainer, {
            [classes.inputGrey]: isGrey,
            [classes.focused]: focused && !isGrey,
          })}>
            <TagsSearchAutoComplete
              clickAction={(id: string, tag: SearchTag | null) => addTag(id, tag)}
              placeholder={placeholder}
              hidePostCount={hidePostCount}
              facetFilters={{wikiOnly: false}}
              isVotingContext={isVotingContext}
            />
          </div>
        </ErrorBoundary>
      </div>
    </div>
  )
}

export default TagMultiselect;


