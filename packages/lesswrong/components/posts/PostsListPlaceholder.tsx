import React from 'react';
import classNames from 'classnames';
import { LW_POSTS_ITEM_CLASSES, LW_POSTS_ITEM_BACKGROUND_CLASSES, LW_POSTS_ITEM_ROW_CLASSES, LW_POSTS_ITEM_TITLE_CLASSES } from './LWPostsItem';

const PostsListPlaceholder = ({count}: {
  count: number,
}) => {
  let placeholders: Array<React.JSX.Element> = [];
  for(let i=0; i<count; i++) {
    placeholders.push(
      <div key={i} className={classNames(LW_POSTS_ITEM_CLASSES, LW_POSTS_ITEM_BACKGROUND_CLASSES)}>
        <div className={LW_POSTS_ITEM_ROW_CLASSES}>
          <span className={LW_POSTS_ITEM_TITLE_CLASSES}>
            <span>{" "}</span>
          </span>
        </div>
      </div>
    )
  }
  return <React.Fragment>{placeholders}</React.Fragment>;
}

export default PostsListPlaceholder;


