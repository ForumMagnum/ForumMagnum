import React from 'react';

export const AddReactionIcon = (props: React.SVGProps<SVGSVGElement>) => {
  return <svg height="16" viewBox="0 0 16 16" width="16" {...props}>
    <use href="/icons/votes.svg#add-reaction" />
  </svg>
};
