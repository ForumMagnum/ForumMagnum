"use client";
import React from 'react';
import classNames from 'classnames';
import ErrorBoundary from "./ErrorBoundary";

const SingleColumnSection = ({className, children}: {
  className?: string,
  children?: React.ReactNode,
}) => {
  return (
    <ErrorBoundary>
      <div className={classNames(
        "relative z-single-column-section mx-auto mb-8 max-w-section",
        // TODO: replace this hacky solution with a more comprehensive refactoring of SingleColumnSection.
        // (SingleColumnLayout should probably be replaced by grid-css in Layout.tsx)
        "md:w-section",
        className,
      )}>
        { children }
      </div>
    </ErrorBoundary>
  )
};

export default SingleColumnSection;
