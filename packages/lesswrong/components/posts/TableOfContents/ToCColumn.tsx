import React, { useCallback, useContext, useEffect, useState } from 'react';
import { SidebarsContext } from '@/components/layout/SidebarsWrapper';
import { useTracking } from '../../../lib/analyticsEvents';
import { isClient } from '../../../lib/executionEnvironment';
import classNames from 'classnames';
import { isFriendlyUI } from '../../../themes/forumTheme';
import ForumIcon from "../../common/ForumIcon";

const shouldHideToggleContentsButton = () => {
  if (!isClient) {
    return false;
  }

  const {scrollY, innerHeight} = window;
  const scrollEnd = document.body.scrollHeight - innerHeight;
  // We hide the button when:
  //  - scrolled to 0 to prevent showing the button above the page header when
  //    scrolling up quickly
  //  - scrolled all the way to the end of the page to prevent the button
  //    colliding with the table of contents
  return scrollY > 0 && scrollY < scrollEnd * 0.99;
}

export const ToCColumn = ({
  tableOfContents,
  header,
  rightColumnChildren,
  notHideable,
  children,
}: {
  tableOfContents: React.ReactNode|null,
  header?: React.ReactNode,
  rightColumnChildren?: React.ReactNode,
  notHideable?: boolean,
  children: React.ReactNode,
}) => {
  const {captureEvent} = useTracking();
  const {sideCommentsActive} = useContext(SidebarsContext)!;
  const [hideTocButtonHidden, setHideTocButtonHidden] = useState(
    shouldHideToggleContentsButton,
  );
  const [hidden, setHidden] = useState(false);
  const hideable = isFriendlyUI() && !notHideable && !!tableOfContents;

  useEffect(() => {
    const handler = () => setHideTocButtonHidden(
      shouldHideToggleContentsButton(),
    );
    window.addEventListener("scroll", handler);
    () => window.removeEventListener("scroll", handler);
  });

  const toggleHideContents = useCallback(() => {
    setHidden(!hidden);
    captureEvent("toggleHideContents", {hidden: !hidden});
  }, [hidden, captureEvent]);

  return (
    <div className={classNames(
      "relative max-md:pt-3",
      (!!tableOfContents || !!rightColumnChildren) && "ToCColumn-tocActivated",
      // Check for support for template areas before applying
      (!!tableOfContents || !!rightColumnChildren) && "supports-[grid-template-areas:'title']:grid supports-[grid-template-areas:'title']:grid-cols-[1fr_minmax(200px,270px)_minmax(0px,100px)_minmax(min-content,720px)_minmax(0px,100px)_min-content_10px_1.5fr] supports-[grid-template-areas:'title']:[grid-template-areas:'..._..._...._title_...._..._...._...'_'..._toc_gap1_content_gap2_rhs_gap3_...'] max-md:block",
      sideCommentsActive && "grid-cols-[1fr_minmax(200px,270px)_minmax(10px,25px)_minmax(min-content,720px)_minmax(10px,25px)_min-content_350px_1fr]!",
    )}>
      {hideable &&
        <div
          onClick={toggleHideContents}
          className={classNames(
            "fixed top-0 left-0 z-hide-table-of-contents-button m-[18px] cursor-pointer items-center gap-2.5 text-[14px] font-medium text-grey-600 select-none max-md:hidden",
            hideTocButtonHidden ? "flex" : "hidden",
          )}
        >
          <ForumIcon icon="ListBullet" />
          {hidden ? "Show" : "Hide"} table of contents
        </div>
      }
      <div className="[grid-area:title]">
        {header}
      </div>
      {!hidden &&
        <>
          {tableOfContents && <div className={classNames(
            "ToCColumn-toc -left-[100px] -mt-[92px] -mb-16 w-[270px] supports-[grid-template-areas:'title']:tw-static supports-[grid-template-areas:'title']:w-auto supports-[grid-template-areas:'title']:[grid-area:toc] max-md:my-0 max-md:hidden",
            //Fallback styles in case we don't have CSS-Grid support. These don't get applied if we have a grid
            "absolute",
          )}>
            <div className="ToCColumn-stickyBlockScroller sticky top-0 ml-px max-h-screen scrollbar-none overflow-y-auto pl-4 text-left text-[12px] leading-none max-md:hidden [&::-webkit-scrollbar]:w-0">
              <div className={classNames(
                "ToCColumn-stickyBlock pt-[92px] pb-16",
                // Cancels the direction:rtl in stickyBlockScroller
                "[direction:ltr]",
              )}>
                {tableOfContents}
              </div>
            </div>
          </div>}
          <div className="ToCColumn-gap1 [grid-area:gap1]"/>
        </>
      }
      <div className="[grid-area:content]">
        {children}
      </div>
      <div className="[grid-area:gap2]"/>
      {rightColumnChildren &&
        <div className="ToCColumn-rhs [grid-area:rhs]">
          {rightColumnChildren}
        </div>
      }
      <div className="[grid-area:gap3]"/>
    </div>
  );
}

export default ToCColumn;
