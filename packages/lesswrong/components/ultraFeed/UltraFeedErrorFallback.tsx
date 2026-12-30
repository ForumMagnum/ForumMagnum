import React from 'react';

const UltraFeedErrorFallback = ({ message = "The feed couldn't load. Other front page sections are still available." }: {
  message?: string,
}) => {
  return <div className="mx-0 my-4 rounded-sm border border-grey-alpha/15 bg-grey-alpha/4 p-4 text-center text-dim">{message}</div>;
};

export default UltraFeedErrorFallback;
