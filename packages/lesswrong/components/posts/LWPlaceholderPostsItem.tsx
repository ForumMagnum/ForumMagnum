import classNames from 'classnames';
import React from 'react';
import { LW_POSTS_ITEM_CLASSES, LW_POSTS_ITEM_BACKGROUND_CLASSES, LW_POSTS_ITEM_ROW_CLASSES, LW_POSTS_ITEM_TITLE_CLASSES } from './LWPostsItem';

const LWPlaceholderPostsItem = ({showBottomBorder}: {
  showBottomBorder?: boolean,
}) => {
  return <div className="flex items-center justify-between">
    <div className={classNames(
      LW_POSTS_ITEM_CLASSES,
      LW_POSTS_ITEM_BACKGROUND_CLASSES,
      showBottomBorder && "border-b-item-separator",
    )}>
      <div className={classNames(LW_POSTS_ITEM_ROW_CLASSES, "pr-2.5 max-sm:py-2")}>
        <span className={classNames(LW_POSTS_ITEM_TITLE_CLASSES, "sm:top-[3px]")}/>
        <div className="h-6 grow sm:hidden"/>
      </div>
    </div>
  </div>
}

export default LWPlaceholderPostsItem;


