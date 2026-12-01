import React from "react";
import { defineStyles, useStyles } from "../hooks/useStyles";
import classNames from "classnames";
import ForumIcon, { ForumIconName } from "../common/ForumIcon";

const styles = defineStyles("UltraFeedMetaInfoPill", (theme: ThemeType) => ({
  root: {
    display: 'inline-flex',
    alignItems: 'center',
    columnGap: 5,
    fontFamily: theme.palette.fonts.sansSerifStack,
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: '0.09em',
    textTransform: 'uppercase',
    lineHeight: '16px',
    whiteSpace: 'nowrap',
    color: theme.palette.grey[600],
  },
  accent: {
    color: theme.palette.primary.main,
  },
  icon: {
    "--icon-size": "12px",
    width: 12,
    height: 12,
    opacity: 0.8,
  },
}));

type PillType = 'quickTake' | 'comment' | 'featured' | 'suggestedUsers';

const pillLabels: Record<PillType, string> = {
  quickTake: 'Quick take',
  comment: 'Comment on',
  featured: 'Featured',
  suggestedUsers: 'Suggested users',
};

const pillIcons: Record<PillType, ForumIconName> = {
  quickTake: 'Shortform',
  comment: 'Comment',
  featured: 'Star',
  suggestedUsers: 'UsersOutline',
};

const UltraFeedMetaInfoPill = ({
  type,
  className,
}: {
  type: PillType;
  className?: string;
}) => {
  const classes = useStyles(styles);

  return (
    <span className={classNames(classes.root, className, { [classes.accent]: type === 'quickTake' })}>
      <ForumIcon icon={pillIcons[type]} className={classes.icon} />
      {pillLabels[type]}
    </span>
  );
};

export default UltraFeedMetaInfoPill;
