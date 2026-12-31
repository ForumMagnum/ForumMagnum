import React, { CSSProperties } from 'react';
import classNames from 'classnames';
import { EmailContextType, emailUseStyles } from './emailContext';
import { styles, commentContentStyles, contentStylesClassnames, ContentStyleType } from '@/components/common/ContentStylesValues';

export const EmailContentStyles = ({contentType, className, style, emailContext, children}: {
  contentType: ContentStyleType,
  className?: string,
  style?: CSSProperties,
  emailContext: EmailContextType
  children: React.ReactNode,
}) => {
  const classes = emailUseStyles(styles, emailContext);
  const commentClasses = emailUseStyles(commentContentStyles, emailContext);

  return <div style={style} className={classNames(
    className,
    contentStylesClassnames(classes, commentClasses, contentType),
  )}>
    {children}
  </div>;
}
