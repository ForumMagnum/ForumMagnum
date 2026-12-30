import classNames from 'classnames';
import React from 'react';
import { Typography } from "./Typography";
import { isIfAnyoneBuildsItFrontPage } from '../seasonal/styles';

// The space on each side of a bullet is --separator-bullet-spacing
// Each child of the sectionFooter has a bullet divider, except for the last one.
export const SEPARATOR_BULLETS_CLASSES = "*:mb-2 *:after:mx-[var(--separator-bullet-spacing,16px)] *:after:content-['•'] *:last:after:m-0 *:last:after:content-['']";

const SectionFooter = ({ children, className }: {
  children: React.ReactNode,
  className?: string,
}) => {
  return (
    <Typography variant="body2" className={classNames(
      SEPARATOR_BULLETS_CLASSES,
      "mx-1 my-2 flex flex-wrap items-center justify-end text-lw-tertiary-main",
      isIfAnyoneBuildsItFrontPage("text-grey-1000"),
      className,
    )}>
      { children }
    </Typography>
  )
}

export default SectionFooter;
