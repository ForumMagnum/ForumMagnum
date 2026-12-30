import classNames from 'classnames';
import { isIfAnyoneBuildsItFrontPage } from '@/components/seasonal/styles';
import React from 'react';
import { LW_POSTS_ITEM_CLASSES, LW_POSTS_ITEM_BACKGROUND_CLASSES, LW_POSTS_ITEM_BOTTOM_BORDER_CLASSES, LW_POSTS_ITEM_ROW_CLASSES, LW_POSTS_ITEM_TITLE_CLASSES } from './LWPostsItem';

const LWPlaceholderPostsItem = ({showBottomBorder}: {
  showBottomBorder?: boolean,
}) => {
  return <div className={classNames(
    "flex items-center justify-between",
    // On the If Anyone Builds It front page, replace the 2px bottom border
    // with a rectangular element with a blur, so the background can show
    // through.
    // This breaks the layout on Sequence pages (where the component is already
    // a horizontal flexbox)
    isIfAnyoneBuildsItFrontPage("flex-col after:h-0.5 after:w-full dark:after:backdrop-blur-[10px]"),
  )}>
    <div className={classNames(
      LW_POSTS_ITEM_CLASSES,
      LW_POSTS_ITEM_BACKGROUND_CLASSES,
      showBottomBorder && LW_POSTS_ITEM_BOTTOM_BORDER_CLASSES,
    )}>
      <div className={LW_POSTS_ITEM_ROW_CLASSES}>
        <span className={LW_POSTS_ITEM_TITLE_CLASSES}/>
        <div className="h-6 grow sm:hidden"/>
      </div>
    </div>
  </div>
}

export default LWPlaceholderPostsItem;


