import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import PostsItemMetaInfo from "../posts/PostsItemMetaInfo";
import GroupLinks from "./GroupLinks";
import { defineStyles } from '../hooks/defineStyles';
import { useStyles } from '../hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';

export const postsItemLikeStyles = defineStyles("PostsItemLike", (theme: ThemeType) => ({
  root: {
    fontFamily: theme.typography.postStyle.fontFamily,
    fontVariantNumeric: theme.typography.postStyle.fontVariantNumeric,
    position: "relative",
    display: "flex",
    padding: 12,
    alignItems: "center",
    flexWrap: "nowrap",
    background: theme.palette.panelBackground.default,
    borderBottom: theme.palette.border.itemSeparatorBottom,
    [breakpoints.down('sm')]: {
      flexWrap: "wrap",
    },
    [breakpoints.down('tiny')]: {
      marginLeft: 0,
      paddingLeft: 0,
    },
    "& a:hover": {
      textDecoration: "none",
      color: theme.palette.link.dim3,
    },
    '&:hover $actions': {
      opacity: .2,
    }
  },
  title: {
    fontSize: "1.4rem",
    lineHeight: "1.4rem",
    fontWeight: 400,
    overflow: "hidden",
    textOverflow: "ellipsis",
    textDecoration: "none",
    whiteSpace: "nowrap",
    flexGrow: 1,
    marginRight: 16,
    [breakpoints.down('sm')]: {
      width: "100%",
      marginBottom: 12
    }
  },
  actions: {
    opacity: 0,
    display: "flex",
    position: "absolute",
    top: 0,
    right: -18,
    width: 18,
    height: "100%",
    cursor: "pointer",
    alignItems: "center",
    justifyContent: "center",
    '&:hover': {
      opacity: 1
    },
    [breakpoints.down('sm')]: {
      display: "none"
    }
  },
}), { stylePriority: -1 });

const styles = defineStyles("LocalGroupsItem", (theme: ThemeType) => ({
  location: {
    color: theme.palette.text.dim40,
    marginRight: 8,
  },
  links: {
    minWidth: 132,
  }
}));

const LocalGroupsItem = ({group}: {
  group: localGroupsHomeFragment,
}) => {
  const classes = useStyles(styles);
  const rowClasses = useStyles(postsItemLikeStyles);
  if (!group) { return null }

  return (
    <div className={rowClasses.root}>
      <Link to={`/groups/${group._id}`}  className={rowClasses.title}>{group.name}</Link>
      <div  className={classes.location}>
        <PostsItemMetaInfo>{ group.location }</PostsItemMetaInfo>
      </div>
      <div className={classes.links}>
        <GroupLinks document={group} />
      </div>
    </div>
  )
}

export default LocalGroupsItem;



