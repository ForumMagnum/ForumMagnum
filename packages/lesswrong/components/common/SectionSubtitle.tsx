import React from 'react';
import classNames from 'classnames'
import { Typography } from "./Typography";

const SectionSubtitle = ({children, className}: {
  children?: React.ReactNode,
  className?: string,
}) => {
  return <Typography component='span' variant='subheading' className={classNames(
    "mb-2 inline-block type-body2 type-comment text-[1rem] leading-[1rem] text-lw-tertiary-main",
    className,
  )}>
    {children}
  </Typography>
}

export default SectionSubtitle;


