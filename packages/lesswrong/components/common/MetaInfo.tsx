import React from 'react';
import classNames from 'classnames'
import { Typography } from "./Typography";

const MetaInfo = ({children, button, className}: {
  children: React.ReactNode,
  button?: boolean,
  className?: string
  title?: string,
}) => {
  return <Typography
    component='span'
    className={classNames(
      "mr-2 inline text-[1rem] text-grey-600",
      button && "cursor-pointer hover:text-grey-400 focus:text-grey-400 active:text-grey-400",
      className,
    )}
    variant='body2'>
      {children}
  </Typography>
}

export default MetaInfo;
