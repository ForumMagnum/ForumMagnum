import React from 'react';
import classNames from 'classnames'
import { Typography } from "../common/Typography";

const PostsItemMetaInfo = ({children, className}: {
  children?: React.ReactNode,
  className?: string,
}) => {
  return <Typography
    component='span'
    className={classNames("flex items-center text-[1.1rem] text-grey-600", className)}
    variant='body2'>
      {children}
  </Typography>
}

export default PostsItemMetaInfo;


