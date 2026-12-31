import React from 'react';
import classNames from 'classnames';
import { Link } from '../../lib/reactRouterWrapper';

const ROOT_CLASSES = "relative cursor-pointer [&_a]:relative";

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
  const card = (
    <div className={classNames(ROOT_CLASSES, className)}>
      <div className="absolute top-0 left-0 z-2 h-full w-full [&_a]:absolute! [&_a]:top-0 [&_a]:left-0 [&_a]:h-full [&_a]:w-full">
        {onClick ? <a onClick={onClick}/> : <Link to={to} />}
      </div>
      {children}
    </div>
  );
  
  return <div className={classNames(ROOT_CLASSES, className)}>
    {card}
  </div>
}


export default LinkCard;


