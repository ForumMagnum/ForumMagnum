import React from 'react';
import classNames from 'classnames';
import { Pagination } from 'react-instantsearch-dom';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles("SearchPagination", (theme: ThemeType) => ({
  root: {
    fontFamily: theme.typography.fontFamily,
    '& .ais-Pagination': {
      width: 'auto',
      display: 'inline-block',
      padding: '8px 0px',
      boxShadow: "none",
      border: "none",
    },
    '& .ais-Pagination-list': {
      display: "flex",
      alignItems: "center",
      margin: 0,
      padding: 0,
      listStyle: "none",
    },
    '& .ais-Pagination-link:focus': {
      // Disable focused-link greying because it looks too much like a greyed
      // out link in this context
      opacity: "initial",
    },
    '& .ais-Pagination-item': {
      marginLeft: 10,
    },
    '& .ais-Pagination-item--disabled': {
      opacity: 0.5,
    },
    '& .ais-Pagination-item--selected': {
      color: "inherit",
      background: "inherit"
    },
    '& .ais-Pagination-item:hover': {
      background: "transparent",
      '& .ais-Pagination-link': {
        color: theme.palette.text.normal,
      }
    },
    '& .ais-Pagination-item--nextPage .ais-Pagination-link':{
      fontSize:0,
      '&:before': {
        fontSize: theme.typography.body2.fontSize,
        content: '"Next"'
      }
    },
    '& .ais-Pagination-item--previousPage .ais-Pagination-link':{
      fontSize:0,
      '&:before': {
        fontSize: theme.typography.body2.fontSize,
        content: '"Prev"'
      }
    },
    '& .ais-Pagination-link--selected': {
      cursor: "initial",
    },
  }
}))
const SearchPagination = ({pagesPadding=0, showFirst=false}: {
  pagesPadding?: number,
  showFirst?: boolean,
}) => {
  const classes = useStyles(styles);

  return <div className={classNames("type-small-caps", classes.root)}>
    <Pagination padding={pagesPadding} showFirst={showFirst}/>
  </div>
}

export default SearchPagination;



