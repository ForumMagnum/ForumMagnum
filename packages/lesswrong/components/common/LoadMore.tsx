import React from 'react';
import classNames from 'classnames';
import { queryIsUpdating } from './queryStatusUtils'
import {useTracking} from "../../lib/analyticsEvents";
import { LoadMoreCallback } from '../hooks/useQueryWithLoadMore';
import { useIsFirstRender } from "../hooks/useFirstRender";
import Loading from "../vulcan-core/Loading";
import type { WrappedFetchMore } from '../hooks/useQueryWithLoadMore';
import { useForumType } from '../hooks/useForumType';

// This is an artifact of how SectionFooter is currently implemented, which
// should probably change. (The left margin is for the loading spinner.)
const SECTION_FOOTER_CLASSES = "grow text-left! ml-0! after:content-['']! after:mx-0!";

function getLoadMoreLinkClassName({ isAF, disabled, sectionFooterStyles, afterPostsListMarginTop, className }: {
  isAF: boolean,
  disabled?: boolean,
  sectionFooterStyles?: boolean,
  afterPostsListMarginTop?: boolean,
  className?: string|null,
}) {
  return classNames(
    "inline-block min-h-5 font-sans text-body2",
    isAF ? "font-medium lining-nums" : "font-normal",
    disabled ? "cursor-default text-grey-400 hover:opacity-100" : "text-lw-tertiary-main dark:text-banner-ad-overlay",
    className,
    sectionFooterStyles && SECTION_FOOTER_CLASSES,
    afterPostsListMarginTop && "mt-1.5",
  );
}

/**
 * Load More button. The simplest way to use this is to take `loadMoreProps`
 * from the return value of `useMulti` and spread it into this component's
 * props.
 */
const LoadMore = ({
  loadMore,
  preload,
  count,
  totalCount,
  className=null,
  loadingClassName,
  disabled=false,
  networkStatus,
  loading=false,
  hideLoading=false,
  hidden=false,
  sectionFooterStyles,
  afterPostsListMarginTop,
  message="Load More",
}: {
  // loadMore: Callback when clicked.
  loadMore: WrappedFetchMore | LoadMoreCallback,
  // preload: Callback when the link is hovered or touched, to start loading
  // before it's clicked.
  preload?: () => void,
  // count/totalCount: If provided, looks like "Load More (10/25)"
  count?: number,
  totalCount?: number,
  // className: If provided, replaces the root style (default typography).
  className?: string|null|undefined,
  loadingClassName?: string,
  // disabled: If true, this is grayed out (eg because everything's already loaded).
  disabled?: boolean,
  networkStatus?: any,
  loading?: boolean,
  // hideLoading: Reserve space for the load spinner as normal, but don't show it
  hideLoading?: boolean,
  hidden?: boolean,
  sectionFooterStyles?: boolean,
  afterPostsListMarginTop?: boolean,
  message?: string,
}) => {
  const { isAF } = useForumType();
  const { captureEvent } = useTracking()

  // Don't show the loading animation on the initial render
  const isFirstRender = useIsFirstRender();
  loading = loading && !isFirstRender;
  const handleClickLoadMore = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    void loadMore();
    captureEvent("loadMoreClicked")
  }
  const handlePreload = () => preload?.();

  if (!hideLoading && (loading || (networkStatus && queryIsUpdating(networkStatus)))) {
    return <Loading className={classNames("min-h-5", loadingClassName, sectionFooterStyles && SECTION_FOOTER_CLASSES)} />
  }

  if (hidden) return null;

  return (
    <a
      className={getLoadMoreLinkClassName({ isAF, disabled, sectionFooterStyles, afterPostsListMarginTop, className })}
      href="#"
      onClick={handleClickLoadMore}
      onMouseEnter={handlePreload}
      onTouchStart={handlePreload}
    >
      {totalCount ? `${message} (${count}/${totalCount})` : `${message}`}
    </a>
  )
}

export const LoadMorePlaceholder = ({sectionFooterStyles, className}: {
  sectionFooterStyles?: boolean,
  className?: string,
}) => {
  const { isAF } = useForumType();
  return <a className={getLoadMoreLinkClassName({ isAF, sectionFooterStyles, className })} href="#">
    Load More
  </a>
}

export default LoadMore;


