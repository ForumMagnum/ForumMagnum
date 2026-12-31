import React from 'react';
import classNames from 'classnames';
import { Typography } from "../common/Typography";

const PostsItem2MetaInfo = ({children, className}: {
  children?: React.ReactNode,
  className?: string,
  read?: boolean,
}) => {
  return <Typography
    component='span'
    className={classNames(
      "shrink-0 grow-0 text-center text-[1.1rem] text-grey-600",
      className,
    )}
    variant='body2'>
      {children}
  </Typography>
}

export default PostsItem2MetaInfo
  

