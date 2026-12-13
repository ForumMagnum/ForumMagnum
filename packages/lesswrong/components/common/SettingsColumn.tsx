import React from 'react';
import { QueryLink } from '../../lib/reactRouterWrapper'
import classNames from 'classnames'
import { SettingsOption } from '../../lib/collections/posts/dropdownOptions';
import { TooltipSpan } from './FMTooltip';
import MetaInfo from "./MetaInfo";
import { defineStyles } from '../hooks/defineStyles';
import { useStyles } from '../hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';

const styles = defineStyles("SettingsColumn", (theme: ThemeType) => ({
  selectionList: {
    marginRight: 16,
    minWidth: 0,
    "& > a": {display: "block"},
    [breakpoints.down('xs')]: {
      marginTop: 8,
      flex: `1 0 calc(50% - ${32}px)`,
      order: 1
    }
  },
  selectionTitle: {
    '&&': {
      // Increase specifity to remove import-order conflict with MetaInfo
      display: "block",
      lineHeight: "20px",
      fontWeight: 600,
      marginBottom: 4
    },
  },
  menuItem: {
    '&&': {
      // Increase specifity to remove import-order conflict with MetaInfo
      display: "block",
      cursor: "pointer",
      color: theme.palette.grey[600],
      marginRight: 0,
      padding: "4px 8px",
      lineHeight: "20px",
      whiteSpace: "normal",
      borderRadius: 4,
      '&:hover': {
        color: theme.palette.text.normal,
        backgroundColor: theme.palette.panelBackground.hoverHighlightGrey,
      },
    },
  },
  selected: {
    // Increase specifity to remove import-order conflict with MetaInfo
    '&&': {
      fontWeight: 600,
      color: theme.palette.lwTertiary.main,
      '&:hover': {
        color: theme.palette.grey[900],
      },
    }
  },
}));

interface Props {
  type: string;
  title: string;
  options: Partial<Record<string, SettingsOption | string>>;
  currentOption: string;
  setSetting: (type: string, newSetting: any) => void;
  nofollow?: boolean;
}

const SettingsColumn = ({type, title, options, currentOption, setSetting, nofollow}: Props) => {
  const classes = useStyles(styles);
  return <div className={classes.selectionList}>
    <MetaInfo className={classes.selectionTitle}>
      {title}
    </MetaInfo>
    {Object.entries(options).map(([name, optionValue]) => {
      const label = typeof optionValue === 'string' ? optionValue : optionValue?.label
      const nofollowTag = nofollow ? { rel: 'nofollow' } : {};
      return (
        <QueryLink
          key={name}
          onClick={() => setSetting(type, name)}
          // TODO: Can the query have an ordering that matches the column ordering?
          query={{ [type]: name }}
          merge
          {...nofollowTag}
        >
          <MetaInfo className={classNames(classes.menuItem, {[classes.selected]: currentOption === name})}>
            {typeof optionValue === 'object' && optionValue.tooltip ?
              <TooltipSpan title={<div>{optionValue.tooltip}</div>} placement="left-start">
                {label}
              </TooltipSpan> :
              <span>{ label }</span>
            }
          </MetaInfo>
        </QueryLink>
      )
    })}
  </div>
}

export default SettingsColumn;


