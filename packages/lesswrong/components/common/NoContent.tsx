import React from 'react';
import { Typography } from "./Typography";

const NoContent = ({children}: {
  children: React.ReactNode,
}) => {
  return <Typography variant='body2' className="m-4 text-grey-600">
    {children}
  </Typography>
}

export default NoContent;


