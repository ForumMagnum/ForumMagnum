import React, { useCallback, useEffect, useRef, useState} from 'react'
import classNames from 'classnames'
import SingleColumnSection from "./SingleColumnSection";
import ForumIcon from "./ForumIcon";
import { isIfAnyoneBuildsItFrontPage } from '../seasonal/styles';
import TabButton from "./TabButton";

const ARROW_CLASSES = "absolute top-0 h-[30px] w-7 cursor-pointer pt-[7px] pl-1.5 text-grey-500 hover:text-grey-700 max-sm:hidden";

export interface TabRecord {
  name: string,
  label: string,
  description?: string,
  disabled?: boolean,
  isAdminOnly?: boolean,
  showLabsIcon?: boolean,
  showSparkleIcon?: boolean,
  showPersonIcon?: boolean,
  isInfiniteScroll?: boolean,
  defaultTab?: boolean
}

/**
 * A horizontal bar of clickable tabs as alternative to a dropdown
 */
const TabPicker = <T extends TabRecord[]>(
  {
    sortedTabs,
    defaultTab,
    onTabSelectionUpdate,
    showDescriptionOnHover = false,
  }: {
    sortedTabs: T,
    defaultTab?: T[number]['name'],
    onTabSelectionUpdate: (tab: T[number]['name']) => void,
    showDescriptionOnHover?: boolean,
  },
) => {
  const [activeTab, setActiveTab] = useState<T[number]['name']>(defaultTab ?? sortedTabs[0].name);

  // Sync activeTab with defaultTab when the prop changes (e.g., from parent state updates)
  useEffect(() => {
    if (defaultTab !== undefined && defaultTab !== activeTab) {
      setActiveTab(defaultTab);
    }
  }, [defaultTab, activeTab]);

  // we use the widths of the tab list container when calculating how far to scroll left and right
  const tabsListRef = useRef<HTMLDivElement | null>(null);

  // we store the tab list scrollLeft offsets that correspond to displaying each "set" of tabs
  const offsets = useRef<Array<number>>([0]);

  const [leftArrowVisible, setLeftArrowVisible] = useState(false);
  const [rightArrowVisible, setRightArrowVisible] = useState(false);
  // We have the unfortunate situation where we want the right arrow + fade to be visible on mobile by default,
  // since the tabs will be too wide to display in full, while not being visible on wider screens, during SSR.
  // We also want the arrows to behave correctly after the user does any scrolling.  So we do the following:
  // 1. Default `rightArrowVisible` to false, which controls the fade on the right.
  // 2. Record whether the user has ever manually scrolled on the tab bar, which informs the classes for three and four tabs.
  //    Those classes ensure that users on mobile have a fade + arrow by default until they scroll if they have enough tabs to justify it.
  // NOTE: If we implement enough tabs that we'll have scrolling on desktops as well, we can get rid of all of this and just switch the `rightArrowVisible` default back to true
  const [everScrolled, setEverScrolled] = useState(false);

  /**
   * When the tabs bar is scrolled, hide/show the left/right arrows as necessary.
   */
  const updateArrows = useCallback(() => {
    if (!tabsListRef.current) return;

    const currentScrollLeft = tabsListRef.current.scrollLeft;
    // max amount we can scroll to the right, reduced a bit to make sure that
    // we hide the right arrow when scrolled all the way to the right
    const maxScrollLeft = tabsListRef.current.scrollWidth - tabsListRef.current.clientWidth;

    setLeftArrowVisible(currentScrollLeft > 0);
    setRightArrowVisible(currentScrollLeft < maxScrollLeft);
    setEverScrolled(true);
  }, []);

  useEffect(() => {
    if (!tabsListRef.current) return;
    offsets.current = [0];
    Array.from(tabsListRef.current.children).forEach((tab: HTMLElement) => {
      if (!tabsListRef.current) return;
      // we are looking for the tab that would get cut off at the end of each "set",
      // by checking if the right edge would be past the window
      // - if so, this will be the first in the next "set"
      if (tab.offsetLeft + tab.offsetWidth - offsets.current[offsets.current.length - 1] > tabsListRef.current.offsetWidth) {
        // subtract 30px to account for the fade on the left side of the tabs window
        offsets.current.push(tab.offsetLeft - 30);
      }
    });

    // updateArrows();
  }, [tabsListRef, updateArrows, sortedTabs]);

  const updateActiveTab = useCallback((activeTab: T[number]['name']) => {
    setActiveTab(activeTab)
    onTabSelectionUpdate(activeTab)
  }, [onTabSelectionUpdate]);

  /**
   * Clicking the left arrow smooth scrolls us to the previous offset (or defaults to 0).
   */
  const scrollLeft = () => {
    if (!tabsListRef.current) return;
    // look for the offset that is to the left of us
    const nextOffset = Array.from(offsets.current).reverse().find(os => {
      if (!tabsListRef.current) return false;
      return os < (tabsListRef.current.scrollLeft - 2);
    }) || 0;

    tabsListRef.current.scrollTo({
      left: nextOffset,
      behavior: 'smooth',
    });
    setRightArrowVisible(true);
    setEverScrolled(true);
  };

  /**
   * Clicking the right arrow smooth scrolls us to the next offset (if one exists).
   */
  const scrollRight = () => {
    if (!tabsListRef.current) return;
    // look for the offset that is to the right of us
    const nextOffset = offsets.current.find(os => {
      if (!tabsListRef.current) return false;
      return os > tabsListRef.current.scrollLeft;
    });

    if (!nextOffset) return;
    tabsListRef.current.scrollTo({
      left: nextOffset,
      behavior: 'smooth',
    });
    setLeftArrowVisible(true);
    setEverScrolled(true);
  };

  return (
    <SingleColumnSection className="m-0! w-[inherit]!">
      <div className="relative">
        {leftArrowVisible && <div onClick={scrollLeft} className={classNames(ARROW_CLASSES, "-left-[30px]")}>
          <ForumIcon icon="ThickChevronLeft" className="[--icon-size:18px]"/>
        </div>}
        <div className={classNames(
          "relative",
          // Shown by setting --tab-picker-right-fade to an empty string
          "after:pointer-events-none after:absolute after:top-0 after:-right-px after:h-full after:w-[50px] after:bg-[linear-gradient(to_left,var(--lw-background-color-default),transparent)] after:content-[var(--tab-picker-right-fade,none)]",
          isIfAnyoneBuildsItFrontPage("after:bg-none"),
          leftArrowVisible && "before:pointer-events-none before:absolute before:top-0 before:-left-px before:z-1 before:h-full before:w-[50px]",
          // FIXME: This will look broken if it appears on top of an image. It is
          // currently the case that it will never appear on top of an image in
          // production, because the tab bar doesn't have enough tabs in it to
          // overflow unless you're on a phone where there is no background image
          // anyways, but that could change if mobile screen widths ever get a
          // background image or if we add more tabs.
          // This is load-bearing UX because otherwise the fact that the tabs have
          // horizontal scroll might not be detectable.
          leftArrowVisible && "before:bg-[linear-gradient(to_right,var(--lw-background-color-default),transparent)]",
          leftArrowVisible && isIfAnyoneBuildsItFrontPage("before:bg-none"),
          rightArrowVisible && "[--tab-picker-right-fade:'']",
          /**
           * These two breakpoints were determined by trial-and-error after adding the following:
           * - n tabs * 100px (their minWidth on mobile, assuming none of them have names that would cause them to be longer than that)
           * - (n - 1) tabs * 8px columnGap
           * - 29px for the settings gear icon
           * - 10px marginRight on the tabPicker (in LWHomePosts)
           * - 16px for 8x left & right padding on the sides of the screen from Layout
           * - 7 px for labs icon on Recommendations tab
           *
           * This gives breakpoints of 378px for 3 tabs and 486px for 4 tabs
           */
          sortedTabs.length === 3 && !everScrolled && "max-[379px]:[--tab-picker-right-fade:'']",
          sortedTabs.length === 4 && !everScrolled && "max-[487px]:[--tab-picker-right-fade:'']",
        )}>
          <div ref={tabsListRef} className="flex scrollbar-none gap-x-2 overflow-x-scroll whitespace-nowrap transition-transform duration-200 [&::-webkit-scrollbar]:h-0" onScroll={() => updateArrows()}>
            {sortedTabs.map(tab => {
              const isActive = tab.name === activeTab;
              return <TabButton
                key={tab.name}
                label={tab.label}
                isActive={isActive}
                onClick={() => updateActiveTab(tab.name)}
                description={showDescriptionOnHover ? tab.description : null}
                showLabsIcon={tab.showLabsIcon}
                showSparkleIcon={tab.showSparkleIcon}
                showPersonIcon={tab.showPersonIcon}
                showTooltip={showDescriptionOnHover}
              />
            })}
          </div>
        </div>
        {rightArrowVisible && <div onClick={scrollRight} className={classNames(ARROW_CLASSES, "-right-[30px]")}>
          <ForumIcon icon="ThickChevronRight" className="[--icon-size:18px]"/>
        </div>}
      </div>
    </SingleColumnSection>
  );
}

export default TabPicker;


