import React from 'react';
import classNames from 'classnames'
import { Typography } from "../common/Typography";

const SidebarInfo = ({children, className}: {
  children: React.ReactNode,
  className?: string,
}) => {
  return <Typography
    component='span'
    className={classNames("mr-2 inline text-[0.85rem] leading-[1.5em] text-grey-600", className)}
    variant='body2'
  >
    {children}
  </Typography>
}

export default SidebarInfo;


