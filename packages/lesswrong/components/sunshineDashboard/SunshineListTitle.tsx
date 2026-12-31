import React from 'react';
import { Typography } from "../common/Typography";

const SunshineListTitle = ({children}: {
  children: React.ReactNode,
}) => {
  return <Typography variant="body2" className="flex items-center justify-between border-t border-grey-alpha/20 p-3 font-semibold">
    { children }
  </Typography>
};

export default SunshineListTitle;


