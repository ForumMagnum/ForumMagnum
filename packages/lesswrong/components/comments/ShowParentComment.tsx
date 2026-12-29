import React from 'react';
import SubdirectoryArrowLeft from '@/lib/vendor/@material-ui/icons/src/SubdirectoryArrowLeft';
import classNames from 'classnames';
import { breakpoints } from '@/lib/breakpoints';
import LWTooltip from "../common/LWTooltip";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles('ShowParentComment', (theme: ThemeType) => ({
  root: {
    paddingRight: 8,
    paddingTop: 8,
    paddingBottom: 8,
    cursor: "pointer",
    color: theme.palette.greyAlpha(0.75),
  },
  active: {
    color: theme.palette.greyAlpha(0.3),
  },
  icon: {
    fontSize: 12,
    transform: "rotate(90deg)",
    transition: "transform 200ms ease-out",
    "@media (prefers-reduced-motion: reduce)": {
      transition: "none",
    },
  },
  parentComment: { // UNUSED
    background: theme.palette.panelBackground.default,
    position: "absolute",
    zIndex: 2,
    maxWidth: 650,
    bottom: "100%",
    left: 0,
    boxShadow: theme.palette.boxShadow.lwCard,
  },
  usernameSpacing: { // UNUSED
    paddingRight: 1,
    color: theme.palette.greyAlpha(0.3),
    [breakpoints.down('smallish')]: {
      padding: "0 10px",
    }
  },
  activeArrow: {
    transform: "rotate(-90deg)"
  }
}))

const ShowParentComment = ({active, onClick}: {
  active?: boolean,
  onClick?: () => void,
}) => {
  const classes = useStyles(styles);

  return (
    <LWTooltip title={`${active ? "Hide" : "Show"} previous comment`}>
      <span className={classNames(classes.root, {[classes.active]: active})} onClick={onClick}>
        <SubdirectoryArrowLeft className={classNames(classes.icon, {[classes.activeArrow]: active})}/>
      </span>
    </LWTooltip>
  )
};

export default ShowParentComment;


