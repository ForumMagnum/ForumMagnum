import React, { useContext } from 'react';
import classNames from 'classnames';

// allowNonThemeColors

const STORY_SECTION_DIVIDER_PAGE_CLASSES = "mr-[260px] max-lg:mr-[130px] max-sm:mr-0";

export const PetrovStoryVariant = React.createContext<"page"|"sidebar">("sidebar");

export const PetrovStoryDivider = ({isPrelude, withinSection}: {
  isPrelude?: boolean
  withinSection?: boolean
}) => {
  const variant = useContext(PetrovStoryVariant);
  
  if (withinSection) {
    return <div className={classNames(
      "my-[200px] mr-auto! ml-auto w-[200px] border-b border-[#f5f5f5] text-[#eee] opacity-50 max-sm:my-[100px]",
      (variant==="page" || !isPrelude) && STORY_SECTION_DIVIDER_PAGE_CLASSES,
    )}/>
  } else {
    return <div className={classNames(
      "my-[200px] w-[200px] border-b border-[#f5f5f5] text-[#eee] opacity-50 max-sm:my-[100px]",
      (variant==="page" || !isPrelude) ? STORY_SECTION_DIVIDER_PAGE_CLASSES : "mr-20 max-sm:mr-0",
    )}/>
  }
}


