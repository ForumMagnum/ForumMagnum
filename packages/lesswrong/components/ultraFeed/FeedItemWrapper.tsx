import React from 'react';

const FeedItemWrapper = ({children}: {
  children: React.ReactNode
}) => {
  return (
    <div className="not-empty:mb-4 max-md:not-empty:mb-0 max-md:not-empty:border-b-[12px] max-md:not-empty:border-grey-alpha/0.5 dark:max-md:not-empty:border-b-grey-alpha/15">
      {children}
    </div>
  );
};

export default FeedItemWrapper;
