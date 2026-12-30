import React from 'react';
import classNames from 'classnames';

export const AboutQuestionIcon = ({ className }: {
  className?: string,
}) => {
  return <img
    src="/icons/question.png"
    alt=""
    className={classNames("filter-none dark:brightness-1000", className)}
    width={24}
    height={24}
  />;
}

