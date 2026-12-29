import React from 'react';

const ChapterTitle = ({title, large}: {
  title: string,
  large?: boolean
}) => {
  return <div className={large ? "type-large-chapter-title uppercase" : "type-chapter-title"}>{title}</div>
}

export default ChapterTitle;
