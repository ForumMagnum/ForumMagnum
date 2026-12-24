import React from 'react';
import classNames from 'classnames';
import { Link } from '../../lib/reactRouterWrapper';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles("LinkCard", (theme: ThemeType) => ({
  root: {
    cursor: "pointer",
    position: "relative",
    borderRadius: theme.borderRadius.default,
    "& a": {
      position: "relative",
    },
  },
  background: {
    width: "100%",
    height: "100%",
    position: "absolute",
    left: 0,
    top: 0,
    zIndex: theme.zIndexes.linkCard,
    "& a": {
      position: "absolute",
      width: "100%",
      height: "100%",
      left: 0,
      top: 0,
    },
  },
}));

// A clickable card which can contain clickable links. This exists to work
// around a limitation of HTML, which is that you can't nest <a> tags in <a>
// tags, and making the outer link be a Javascript link breaks the default
// Cmd/Ctrl/Middle-Click to open in new tab interaction. So, following a hack
// described in https://www.sarasoueidan.com/blog/nested-links/, we make the
// card background and card contents siblings rather than nested, then use
// z-index to control which is clickable.
const LinkCard = ({children, to, className, onClick}: {
  children?: React.ReactNode,
  to: string,
  className?: string,
  onClick?: any,
}) => {
  const classes = useStyles(styles);
  const card = (
    <div className={classNames(className, classes.root)}>
      <div className={classes.background}>
        {onClick ? <a onClick={onClick}/> : <Link to={to} />}
      </div>
      {children}
    </div>
  );
  
  return <div className={classNames(className, classes.root)}>
    {card}
  </div>
}


export default LinkCard;


