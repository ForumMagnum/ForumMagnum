import React from 'react';
import classNames from 'classnames'

const SubSection = ({children, className}: {
  children?: React.ReactNode,
  className?: string,
}) => {
  return <div className={classNames("ml-5", className)}>
    {children}
  </div>
}

export default SubSection;


