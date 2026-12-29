import React from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '../hooks/useStyles';
import FollowUserButton from "../users/FollowUserButton";
import UserMetaInfo, { type UserMetaInfoStyles } from "../users/UserMetaInfo";
import { Link } from '../../lib/reactRouterWrapper';
import { userGetProfileUrl } from '../../lib/collections/users/helpers';
import FeedContentBody from "./FeedContentBody";
import { getClassName } from '@/lib/jssStyles';

const styles = defineStyles("UltraFeedUserCard", (theme: ThemeType) => ({
  root: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    fontSize: 14,
    fontWeight: 450,
    lineHeight: "19.5px",
    color: theme.palette.text.primary,
    backgroundColor: theme.palette.panelBackground.default,
    borderRadius: 8,
  },
  rootInHover: {
    width: 400,
    maxHeight: 600,
    overflow: 'hidden',
    boxShadow: theme.palette.boxShadow.lwTagHoverOver,
  },
  nameRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    flexWrap: "wrap-reverse",
    minHeight: 45,
    marginBottom: 12,
    width: "100%",
  },
  nameRowHover: {
    marginBottom: 4,
    flexWrap: "wrap",  // Normal wrap order for hover card
  },
  name: {
    fontSize: "2.5em",
    lineHeight: "1.2",
    fontWeight: 400,
    color: theme.palette.grey["A400"],
    wordBreak: "break-word",
    minWidth: 0,
    flex: "1 0 auto",
    position: "relative",
    top: "0.08em",  // Compensate for descender space (adjust as needed)
  },
  nameInHover: {
    fontSize: "2.2rem",
    position: "relative",
    top: "0.08em",
    overflowWrap: "break-word",
    wordBreak: "break-word",
    lineHeight: "1.2",
    flex: "1 0 200px",
    minWidth: 0,
  },
  nameLink: {
    color: 'inherit',
    textDecoration: 'none',
    cursor: 'pointer',
    '&:hover': {
      opacity: 0.8,
    },
  },
  followButton: {
    flexShrink: 0,
  },
  metaRow: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    color: theme.palette.grey[600],
    fontSize: "1.1rem",
    [`& .${getClassName<UserMetaInfoStyles>("UserMetaInfo", "info")}`]: {
      marginRight: 16,
    },
  },
  bio: {
    marginTop: 12,
    lineHeight: "1.3rem",
  },
  hoverCardContent: {
    paddingTop: 16,
    paddingLeft: 20,
    paddingRight: 20,
    paddingBottom: 20,
  },
}));

const UltraFeedUserCard = ({ user }: {
  user: UsersMinimumInfo;
}) => {
  const classes = useStyles(styles);

  if (!user?._id) {
    return <div className={classNames("type-post", classes.root)}>User not found</div>;
  }

  const { htmlBioExcerpt, displayName } = user;
  const profileUrl = userGetProfileUrl(user);

  return (
    <div className={classNames("type-post", classes.root, classes.rootInHover)}>
      <div className={classes.hoverCardContent}>
        <div className={classNames(classes.nameRow, classes.nameRowHover)}>
          <Link
            to={userGetProfileUrl(user)}
            className={classNames(classes.name, classes.nameInHover, classes.nameLink)}
          >
            {displayName}
          </Link>
          <div className={classes.followButton}>
            <FollowUserButton user={user} styleVariant="ultraFeed" />
          </div>
        </div>
        <div className={classes.metaRow}>
          <UserMetaInfo user={user} />
        </div>
        {htmlBioExcerpt && (
          <FeedContentBody
            html={htmlBioExcerpt}
            initialWordCount={250}
            maxWordCount={1000}
            continueReadingUrl={profileUrl}
            className={classes.bio}
          />
        )}
      </div>
    </div>
  );
};

export default UltraFeedUserCard;
