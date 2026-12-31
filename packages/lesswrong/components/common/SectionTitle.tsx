import React from 'react';
import classNames from 'classnames'
import { Link } from '../../lib/reactRouterWrapper';
import { slugify } from '@/lib/utils/slugify';
import { Typography } from "./Typography";

// TODO: figure out what to do when title isn't a string. It currently returns
// undefined, which prevents anchor links from working 
export const getAnchorId = (anchor: string|undefined, title: React.ReactNode) => {
  if (anchor) {
    return anchor;
  }
  if (typeof title === 'string') {
    return slugify(title);
  }
}

export type SectionTitleProps = {
  children?: React.ReactNode,
  titleClassName?: string,
  rootClassName?: string,
  title: React.ReactNode,
  noTopMargin?: boolean,
  noBottomPadding?: boolean,
  centered?: boolean,
  anchor?: string,
  href?: string,
}

// This is meant to be used as the primary section title for the central page layout (normally used in conjunction with SingleColumnSection){}
const SectionTitle = ({title, noTopMargin, noBottomPadding, centered, anchor, href, children, titleClassName, rootClassName}: SectionTitleProps) => {
  return (
    <div className={classNames(
      "flex items-center justify-between",
      noTopMargin ? "mt-0" : "mt-6",
      noBottomPadding ? "pb-0" : "pb-2",
      rootClassName,
    )}>
      <Typography
        id={getAnchorId(anchor, title)}
        variant='display1'
        className={classNames("mt-0 font-header text-[2.3rem]", titleClassName)}
      >
        {href
          ? <Link to={href}>{title}</Link>
          : title
        }
      </Typography>
      {!centered && <div className="type-content-numerals max-md:mr-2 max-md:ml-4">{ children }</div>}
    </div>
  )
}

export default SectionTitle;


