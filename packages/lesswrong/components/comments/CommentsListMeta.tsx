import React, { ReactNode } from 'react';

const CommentsListMeta = ({children}: {
  children: ReactNode,
}) => {
  return <div className="clear-both mt-6 mb-2.5 flex flex-wrap items-center justify-between text-[14px] text-grey-600">
    { children }
  </div>
}

export default CommentsListMeta;


