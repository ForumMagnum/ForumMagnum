import React from 'react';
import classNames from 'classnames';
import { SECTION_TITLE_CLASSES } from './supermodClasses';

const ModerationSectionTitle = ({ children }: { children: React.ReactNode }) => {
  return <div className={classNames("shrink-0", SECTION_TITLE_CLASSES)}>{children}</div>;
};

export default ModerationSectionTitle;
