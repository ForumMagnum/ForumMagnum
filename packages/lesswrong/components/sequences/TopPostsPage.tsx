"use client";

import React, { useEffect, useRef, useState } from 'react';
import { AnalyticsContext } from "../../lib/analyticsEvents";
import { CoordinateInfo, reviewWinnerYearGroupsInfo, reviewWinnerSectionsInfo } from '@/lib/reviewWinnerSections';
import { useLocation, useNavigate } from '../../lib/routeUtil';
import { postGetPageUrl } from '../../lib/collections/posts/helpers';
import { Link } from '../../lib/reactRouterWrapper';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from '@/lib/generated/gql-codegen';
import classNames from 'classnames';
import range from 'lodash/range';
import { useCurrentUser } from '../common/withUser';
import qs from "qs";
import { getSpotlightUrl } from '@/lib/collections/spotlights/helpers';
import { ReviewWinnerCategory, reviewWinnerCategories, BEST_OF_LESSWRONG_PUBLISH_YEAR, PublishedReviewYear, PredictedReviewYear, publishedReviewYears, predictedReviewYears } from '@/lib/reviewUtils';
import SectionTitle from "../common/SectionTitle";
import ContentStyles from "../common/ContentStyles";
import Loading from "../vulcan-core/Loading";
import { SpotlightItem } from "../spotlights/SpotlightItem";
import LWTooltip from "../common/LWTooltip";
import { safeForDarkMode } from '../hooks/defineStyles';
import { SuspenseWrapper } from '../common/SuspenseWrapper';
import PredictedTopPostsList from "../review/PredictedTopPostsList";
import { useItemsRead } from '../hooks/useRecordPostView';
import Divider from '../common/Divider';

/** In theory, we can get back posts which don't have review winner info, but given we're explicitly querying for review winners... */
export type GetAllReviewWinnersQueryResult = (PostsTopItemInfo & { reviewWinner: Exclude<PostsTopItemInfo['reviewWinner'], null> })[]

type ExpansionState = 'expanded' | 'collapsed' | 'default';
type HiddenState = 'full' | 'hidden';
export type CoordinatePosition = 'left' | 'middle' | 'right';
type Dpr = 1 | 2;

interface PostGridDimensions {
  postGridColumns: number;
  postGridRows: number;
}

interface GetPostsInGridArgs extends PostGridDimensions {
  posts: PostsTopItemInfo[];
  viewportWidth: number;
  viewportHeight: number;
  leftBookOffset: number;
}

interface PostGridContentsProps extends PostGridDimensions {
  postsInGrid: (PostsTopItemInfo | null)[][];
  viewportHeight: number;
  id: string;
  handleToggleFullyOpen: (id: string) => void;
  gridContainerHeight: number;
  isExpanded: boolean;
  isShowingAll: boolean;
  leftBookOffset: number;
  coverLoaded: boolean;
  expandedNotYetMoved: boolean;
  dpr: Dpr;
}

interface PostGridCellContentsProps extends Omit<PostGridContentsProps, 'postsInGrid'> {
  post: PostsTopItemInfo | null;
  rowIdx: number;
  columnIdx: number;
}

interface GetSplashArtUrlArgs {
  reviewWinnerArt: NonNullable<ReviewWinnerTopPostsPage['reviewWinnerArt']>;
  leftBookOffset: number;
  dpr: Dpr;
}

const DEFAULT_SPLASH_ART_COORDINATES: CoordinateInfo = {
  leftHeightPct: .2, leftWidthPct: .2, leftXPct: .2, leftYPct: .2, leftFlipped: false,
  middleHeightPct: .2, middleWidthPct: .2, middleXPct: .2, middleYPct: .2, middleFlipped: false,
  rightHeightPct: .2, rightWidthPct: .2, rightXPct: .2, rightYPct: .2, rightFlipped: false,
};

const BOOK_OFFSETS_TO_COORDINATE_POSITIONS: Partial<Record<number, CoordinatePosition>> = {
  0: 'left',
  1: 'middle',
  2: 'right'
};

export const COORDINATE_POSITIONS_TO_BOOK_OFFSETS: Record<CoordinatePosition, number> = Object.fromEntries(
  Object.entries(BOOK_OFFSETS_TO_COORDINATE_POSITIONS).map(([offset, position]) => [position, offset])
);

const IMAGE_GRID_POST_HIDDEN_CLASSES = "TopPostsPage-imageGridPostHidden opacity-0";
const IMAGE_GRID_POST_BACKGROUND_REFLECTED_CLASSES = "-scale-y-100 group-hover/image-grid-post:z-1 group-hover/image-grid-post:opacity-100";
const CATEGORY_CLASSES = "mx-3 mt-[1em] mb-3 inline-block text-[1.6rem] whitespace-nowrap [font-variant-caps:all-small-caps] max-md:mx-2 max-md:mt-1 max-md:mb-0.5";

function sortReviewWinners<T extends { reviewWinner: { curatedOrder: number | null, reviewRanking: number } | null }>(reviewWinners: T[]) {
  const sortedReviewWinners = [...reviewWinners];
  return sortedReviewWinners.sort((a, b) => {
    const aCuratedOrder = a.reviewWinner?.curatedOrder ?? Number.MAX_SAFE_INTEGER
    const bCuratedOrder = b.reviewWinner?.curatedOrder ?? Number.MAX_SAFE_INTEGER
    const curatedOrderDiff = aCuratedOrder - bCuratedOrder
    
    // If one has curatedOrder and the other doesn't, prioritize the one with curatedOrder
    if (curatedOrderDiff !== 0) {
      return curatedOrderDiff
    }
  
    // Otherwise sort by finalReviewVoteScoreHighKarma in descending order
    return (a.reviewWinner?.reviewRanking ?? 0) - (b.reviewWinner?.reviewRanking ?? 0);
  });
}

function getLeftOffset(index: number, columnLength: number) {
  return index % columnLength;
}

function useWindowWidth(defaultValue = 2000): number {
  const [windowWidth, setWindowWidth] = useState(defaultValue);

  useEffect(() => {
    function handleResize() {
      setWindowWidth(global?.visualViewport?.width || 2000);
    }

    global?.addEventListener('resize', handleResize);
    handleResize();
    return () => global.removeEventListener('resize', handleResize);
  }, []);

  return windowWidth;
}

function getHiddenState(gridId: string, fullyOpenGridIds: string[]): HiddenState | undefined {
  if (fullyOpenGridIds.length === 0) {
    return undefined;
  }

  return fullyOpenGridIds.includes(gridId) ? 'full' : 'hidden';
}

function getCurrentPostGridHeight(isShowingAll: boolean, isExpanded: boolean, postGridRows: number, viewportHeight: number, bookGridColumns: number) {
  const isMobile = bookGridColumns === 1;
  // On mobile, the header is no longer transformed, and as such has its height take up space in the post grid
  const headerAdjustment = isMobile ? 40 : 0;

  // If we're in the "Show All" state, we want enough height to show every row
  if (isShowingAll) {
    return (postGridRows * 120) + headerAdjustment - 1;
  }

  // If we're not on mobile, return height based on the default viewport "height" assigned to each post grid
  if (!isMobile) {
    return (viewportHeight * 120) - 1;
  }

  // If we're on mobile and in the expanded state, we use the default viewport height
  if (isExpanded) {
    return (viewportHeight * 120) + headerAdjustment - 1;
  }

  // Otherwise, we're in the unexpanded mobile state, which only has one row visible
  return 120 + headerAdjustment - 1;
}

function getNewExpansionState(expansionState: Record<string, ExpansionState>, toggledElementId: string): Record<string, ExpansionState> {
  const elements = document.querySelectorAll(`[id^="PostsImageGrid-"]`);
  const currentState = expansionState[toggledElementId] || 'default';

  const clickedElement = document.getElementById(`PostsImageGrid-${toggledElementId}`);
  const clickedElementY = clickedElement?.getBoundingClientRect().top;

  const elementsToToggle = Array.from(elements).filter((element) => {
    const elementY = element.getBoundingClientRect().top;
    return elementY === clickedElementY && clickedElement;
  });

  const newClickedElementState = currentState === 'expanded' ? 'default' : 'expanded';

  const newState: Record<string, ExpansionState> = {
    ...expansionState,
    ...Object.fromEntries(elementsToToggle.map(element => [element.id.replace('PostsImageGrid-', ''), currentState === 'expanded' ? 'default' : 'collapsed'])),
    [toggledElementId]: newClickedElementState
  };
  return newState;
}


const TopPostsPage = () => {
  const screenWidth = useWindowWidth(2000);
  /** 
   * The number of grids we'll show horizontally before wrapping over to the next "row" of grids on the screen.
   * 
   * width < 800px:             1,
   * 800px >= width < 1200px:   2,
   * 1200px >= width:           3
   */
  const horizontalBookGridCount = Math.min(Math.max(Math.floor(screenWidth / 400), 1), 3);

  const [expansionState, setExpansionState] = useState<Record<string, ExpansionState>>({});
  const [fullyOpenGridIds, setFullyOpenGridIds] = useState<string[]>([]);
  const [expandedNotYetMoved, setExpandedNotYetMoved] = useState(false)

  const handleToggleExpand = (id: string) => {
    const newState = getNewExpansionState(expansionState, id);

    if (fullyOpenGridIds.length !== 0) {
      const collapsedGridIds = Object.keys(newState).filter(gridId => newState[gridId] === 'collapsed');
      // We only remove the "fully open" state from those grids which end up collapsed when we toggle the "expanded" state of another grid
      // This prevents the issue where you can fully open grids on two rows, expand a different grid on the top row,
      // and then have a bunch of empty space in between the two rows because the grid in the top row which was "fully open" still is,
      // and is taking up (unseen) vertical space via its height.
      // We also remove it from the grid that's been un-expanded, if it was fully-open at the time.
      setFullyOpenGridIds([...fullyOpenGridIds].filter(openGridId => !collapsedGridIds.includes(openGridId) && id !== openGridId));

    }

    setExpansionState(newState);
    setExpandedNotYetMoved(true)
  }

  const toggleFullyOpenGridId = (id: string) => {
    if (fullyOpenGridIds.includes(id)) {
      setFullyOpenGridIds([...fullyOpenGridIds].filter(openGridId => openGridId !== id));
    } else {
      setFullyOpenGridIds([...fullyOpenGridIds, id]);
    }
  };

  const { data, loading } = useQuery(gql(`
    query GetAllReviewWinners {
      GetAllReviewWinners {
        ...PostsTopItemInfo
      }
    }
  `));

  const reviewWinnersWithPosts = [...data?.GetAllReviewWinners ?? []];
  const sortedReviewWinners = sortReviewWinners(reviewWinnersWithPosts);

  function getPostsImageGrid(posts: PostsTopItemInfo[], img: string, coords: CoordinateInfo, header: string, id: string, gridPosition: number, expandedNotYetMoved: boolean) {
    return <PostsImageGrid
      key={id}
      id={id}
      posts={posts}
      img={img}
      coords={coords}
      header={header}
      horizontalBookGridCount={horizontalBookGridCount}
      gridPosition={gridPosition}
      expansionState={expansionState[id]}
      handleToggleExpand={handleToggleExpand}
      handleToggleFullyOpen={toggleFullyOpenGridId}
      hiddenState={getHiddenState(id, fullyOpenGridIds)}
      expandedNotYetMoved={expandedNotYetMoved}
    />;
  }

  const sectionsInfo = reviewWinnerSectionsInfo;
  const yearGroupsInfo = reviewWinnerYearGroupsInfo;

  const sectionGrid = Object.entries(sectionsInfo).sort(([, a], [, b]) => a.order - b.order).map(([id, { title, imgUrl, coords }], index) => {
    const posts = sortedReviewWinners.filter(post => post.reviewWinner?.category === id);
    return getPostsImageGrid(posts, imgUrl, coords ?? DEFAULT_SPLASH_ART_COORDINATES, title ?? id, id, index, expandedNotYetMoved);
  });

  return (
    <>
      {/** TODO: change pageContext when/if we rename component */}
      <AnalyticsContext pageContext="topPostsPage">
        <div className="mx-auto w-min">
          <div className="max-w-[700px] pl-[17px] max-[800px]:pl-0">
            <SectionTitle title={"The Best of LessWrong"} titleClassName="text-[4rem] font-medium" />
            <ContentStyles contentType="post">
              When posts turn more than a year old, the LessWrong community reviews and votes on how well they have stood the test of time. These are the posts that have ranked the highest for all years since 2018 (when our annual tradition of choosing the least wrong of LessWrong began).
              <br /><br />
              For the years 2018, 2019 and 2020 we also published physical books with the results of our annual vote, which you can buy and learn more about {<Link to='/books'>here</Link>}.
            </ContentStyles>
          </div>
          <div className="mt-6 flex w-[1200px] flex-wrap gap-y-5 max-[1200px]:w-[800px] max-[800px]:w-[inherit] max-[800px]:gap-y-0" onMouseMove={() => expandedNotYetMoved && setExpandedNotYetMoved(false)}>
            {sectionGrid}
          </div>
        </div>
        <SuspenseWrapper name="TopSpotlightsSection" fallback={<div className="h-screen"/>}>
          <TopSpotlightsSection
            reviewWinnersWithPosts={reviewWinnersWithPosts}
          />
        </SuspenseWrapper>
        {loading && <div className="h-screen"><Loading/></div>}
      </AnalyticsContext>
    </>
  );
}

type YearSelectorState = PublishedReviewYear|PredictedReviewYear|'all'
type CategorySelectorState = ReviewWinnerCategory|'all'

function getInitialYear(yearQuery?: string): YearSelectorState {
  if (!yearQuery) {
    return BEST_OF_LESSWRONG_PUBLISH_YEAR
  }
  if (yearQuery === 'all') {
    return 'all'
  }
  const yearQueryInt = parseInt(yearQuery);
  if (publishedReviewYears.has(yearQueryInt) || predictedReviewYears.has(yearQueryInt)) {
    return yearQueryInt
  }
  return BEST_OF_LESSWRONG_PUBLISH_YEAR
}

function TopSpotlightsSection({ reviewWinnersWithPosts }: {
  reviewWinnersWithPosts: PostsTopItemInfo[]
}) {
  const sectionsInfo = reviewWinnerSectionsInfo;
  const yearGroupsInfo = reviewWinnerYearGroupsInfo;
  const location = useLocation();
  const navigate = useNavigate();
  const { query: { year: yearQuery, category: categoryQuery } } = location;

  const categories = [...reviewWinnerCategories]

  const [year, setYear] = useState<YearSelectorState>(getInitialYear(yearQuery))

  const initialCategory = (categoryQuery && reviewWinnerCategories.has(categoryQuery)) ? categoryQuery : 'all'  
  const [category, setCategory] = useState<CategorySelectorState>(initialCategory)

  let filteredReviewWinnersForSpotlights: PostsTopItemInfo[] = [];
  if (year === 'all' && category === 'all') {
    filteredReviewWinnersForSpotlights = reviewWinnersWithPosts
  } else if (year === 'all') {
    filteredReviewWinnersForSpotlights = reviewWinnersWithPosts.filter(post => post.reviewWinner?.category === category)
  } else if (category === 'all') {
    filteredReviewWinnersForSpotlights = reviewWinnersWithPosts.filter(post => post.reviewWinner?.reviewYear === year)
  } else {
    filteredReviewWinnersForSpotlights = reviewWinnersWithPosts.filter(post => post.reviewWinner?.reviewYear === year && post.reviewWinner?.category === category)
  }

  const postsResult = useQuery(gql(`
    query GetReviewWinnerSpotlights($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {
      posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
        results {
          ...PostsBase
          reviewWinner {
            ...ReviewWinnerTopPostsPage
          }
          spotlight {
            ...SpotlightDisplay
          }
        }
      }
    }
  `), {
    variables: {
      selector: {
        default: {
          postIds: filteredReviewWinnersForSpotlights.map(p => p._id),
        },
      },
    },
  });
  const posts = postsResult?.data?.posts?.results;

  const sortedPosts = posts && posts
    .filter(post => !!post.spotlight)
    .sort((a, b) => {
      const reviewWinnerA = reviewWinnersWithPosts.find(post => post._id === a?._id)
      const reviewWinnerB = reviewWinnersWithPosts.find(post => post._id === b?._id)
      if (reviewWinnerA?.reviewWinner?.reviewRanking !== reviewWinnerB?.reviewWinner?.reviewRanking) {
        return (reviewWinnerA?.reviewWinner?.reviewRanking ?? 0) - (reviewWinnerB?.reviewWinner?.reviewRanking ?? 0)
      } else if (reviewWinnerA?.reviewWinner?.reviewYear !== reviewWinnerB?.reviewWinner?.reviewYear) {  
        return (reviewWinnerA?.reviewWinner?.reviewYear ?? 0) - (reviewWinnerB?.reviewWinner?.reviewYear ?? 0)
      } else if (reviewWinnerA?.reviewWinner?.category !== reviewWinnerB?.reviewWinner?.category) {
        return (reviewWinnerA?.reviewWinner?.category ?? '').localeCompare(reviewWinnerB?.reviewWinner?.category ?? '')
      } else {
        return 0
      }
    })

  const getYearLink = (y: YearSelectorState): string => {
    return `${location.pathname}?${qs.stringify({year: y, category})}`;
  }
  const getCategoryLink = (t: CategorySelectorState): string => {
    return `${location.pathname}?${qs.stringify({year, category: t})}`;
  }
  const handleSetYear = (ev: React.MouseEvent, y: YearSelectorState) => {
    if (ev.shiftKey || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    const newSearch = qs.stringify({year: y, category});
    navigate({...location, search: newSearch}, {replace: true, skipRouter: true});
    setYear(y);
    ev.preventDefault();
  }
  
  const handleSetCategory = (ev: React.MouseEvent, t: CategorySelectorState) => {
    if (ev.shiftKey || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    const newSearch = qs.stringify({year, category: t});
    navigate({...location, search: newSearch}, {replace: true, skipRouter: true});
    setCategory(t);
    ev.preventDefault();
  }

  // Unread posts are gray (read posts color) iff at least one post is marked as read
  const itemsRead = useItemsRead();
  const unreadIsGray = sortedPosts && sortedPosts.some(post => 
    (post._id in itemsRead.postsRead) ? itemsRead.postsRead[post._id] : post.isRead
  );

  return <AnalyticsContext pageSectionContext="topPostsPageSpotlightSection">
    <div className="mt-[60px] flex w-[calc(100vw_-_16px)] flex-col items-center" id="year-category-section">
      <div className="mb-3 flex flex-wrap justify-center text-balance">
        {[...publishedReviewYears].map((y) => {
          const postsCount = reviewWinnersWithPosts.filter(post => {
            return post.reviewWinner?.reviewYear === y
          }).length
          return <LWTooltip key={y} title={`${postsCount} posts`} placement="top">
            <a
              onClick={(ev) => handleSetYear(ev, y)}
              href={getYearLink(y)}
              className={classNames(
                "mx-3 type-display1 mt-[1em] mb-3 font-header max-md:mx-1.5",
                y === year ? "font-semibold text-grey-900" : "text-grey-600",
              )}
            >
              {y}
            </a>
          </LWTooltip>
        })}
        {[...predictedReviewYears].map((y) => (
          <LWTooltip key={y} title={`Predictions for ${y}`} placement="top">
            <a
              onClick={(ev) => handleSetYear(ev, y)}
              href={getYearLink(y)}
              className={classNames(
                "mx-3 type-display1 mt-[1em] mb-3 font-header text-review-winner opacity-55 max-md:mx-1.5",
                y === year && "font-semibold",
              )}
            >
              {y}
            </a>
          </LWTooltip>
        ))}
        <LWTooltip key="all" title={`${reviewWinnersWithPosts.length} posts`} inlineBlock={false}>
          <a
            onClick={(ev) => handleSetYear(ev, 'all')}
            href={getYearLink("all")}
            className={classNames(
              "relative -top-1 mx-3 type-display1 mt-[1em] mb-3 font-header text-[30px] [font-variant:all-small-caps] max-md:mx-1.5",
              year === 'all' ? "font-semibold text-grey-900" : "text-grey-600",
            )}
          >
            All
          </a>
        </LWTooltip>
      </div>
      {typeof year === 'number' && predictedReviewYears.has(year) ? <Divider /> : <div className="mb-6 flex flex-wrap justify-center text-balance">
        {categories.map((t) => {
          const postsCount = year === 'all' ? reviewWinnersWithPosts.filter(post => post.reviewWinner?.category === t).length : reviewWinnersWithPosts.filter(post => post.reviewWinner?.reviewYear === year && post.reviewWinner?.category === t).length
          return <LWTooltip key={t} title={`${postsCount} posts`} inlineBlock={false}>
            <a
              onClick={(ev) => handleSetCategory(ev, t)}
              href={getCategoryLink(t)}
              className={classNames(
                CATEGORY_CLASSES,
                "type-display1 font-header",
                t === category ? "font-semibold text-grey-900" : "text-grey-600",
                !postsCount && "cursor-default opacity-50",
              )}
            >
              {sectionsInfo[t].title}
            </a>
          </LWTooltip>
        })}
        <LWTooltip key="all" title={`${reviewWinnersWithPosts.filter(post => {
          if (year === 'all') return true
          return post.reviewWinner?.reviewYear === year
        }).length} posts`} inlineBlock={false}>
          <a
            onClick={(ev) => handleSetCategory(ev, 'all')}
            href={getCategoryLink('all')}
            className={classNames(
              CATEGORY_CLASSES,
              "type-display1 font-header",
              category === 'all' ? "font-semibold text-grey-900" : "text-grey-600",
            )}
          >
            All
          </a>
        </LWTooltip>
      </div>}
      {sortedPosts && sortedPosts.length > 0 && <div className="mt-2 mb-[52px] max-w-section text-center text-balance">
        {sortedPosts && sortedPosts.map((post) => {
          const isRead = (post._id in itemsRead.postsRead) ? itemsRead.postsRead[post._id] : post.isRead;
          const spotlight = post.spotlight!;
          const postYear = ((category !== 'all' && year !== 'all') || year === 'all') ? post?.reviewWinner?.reviewYear : ''
          const postCategory = ((year !== 'all' && category !== 'all') || category === 'all') ? post?.reviewWinner?.category : ''
          const postAuthor = post.spotlight?.post?.user?.displayName
          const tooltip = <>
            <div>{post.title}</div>
            <div><em>by {postAuthor}</em></div>
            {(postYear || postCategory) && <div><em>{postYear} <span style={{textTransform: 'capitalize'}}>{postCategory}</span></em></div>}
          </>

          return <LWTooltip key={post._id} title={tooltip}>
            <Link
              key={post._id}
              to={getSpotlightUrl(spotlight)}
              className={classNames(
                "m-0.5 inline-block size-3.5 rounded-sm border",
                isRead ? "border-grey-700 bg-lw-tertiary-main opacity-70" : "border-grey-400 bg-grey-100",
              )}
            />
          </LWTooltip>
        })}
      </div>}
      {typeof year === 'number' && predictedReviewYears.has(year)
        ? <div className="max-w-section">
            <PredictedTopPostsList year={year} />
          </div>
        : <div className="max-w-section">
        {!sortedPosts && <div className="h-screen"><Loading/></div>}
        {sortedPosts && sortedPosts.map((post) => {
          const isRead = (post._id in itemsRead.postsRead) ? itemsRead.postsRead[post._id] : post.isRead;
          const rank = (post.reviewWinner?.reviewRanking ?? 0) + 1;
          return post.spotlight && <div
            key={post._id}
            className={classNames(
              "mb-5 flex items-center [&_.SpotlightItem-root]:-mb-2 max-md:[&_.SpotlightItem-root]:w-[calc(100vw_-_16px)]",
              unreadIsGray && !isRead && "filter-[saturate(0)_opacity(0.8)] hover:filter-[saturate(1)_opacity(1)]",
            )}
          >
            <LWTooltip title={`Ranked #${rank} in ${post.reviewWinner?.reviewYear}`}>
              <div className="mr-4 w-7 text-right type-body2 font-header text-grey-500 max-md:hidden">#{rank}</div>
            </LWTooltip>
            <SpotlightItem spotlight={post.spotlight} showSubtitle={false} />
          </div>
        })}
      </div>}
    </div>
  </AnalyticsContext>
}

function getPostsInGrid(args: GetPostsInGridArgs) {
  const { posts, viewportWidth, viewportHeight, postGridColumns, postGridRows, leftBookOffset } = args;

  // Construct an empty 2D array of posts
  const postsInGrid: (PostsTopItemInfo | null)[][] = range(postGridRows).map(row => range(postGridColumns).map(col => null));
  // Fill the viewport
  let placedPostIndex = 0;
  const viewportLeft = leftBookOffset * 3;
  for (let row = 0; row < Math.min(viewportHeight, postGridRows); row++) {
    for (let column = viewportLeft; column < viewportLeft + viewportWidth; column++) {
      postsInGrid[row][column] = posts[placedPostIndex++];
    }
  }
  // Fill remaining spots in the grid
  for (let row = 0; row < postGridRows; row++) {
    for (let column = 0; column < postGridColumns; column++) {
      if (postsInGrid[row][column] === null) {
        postsInGrid[row][column] = posts[placedPostIndex++] ?? null;
      }
    }
  }

  return postsInGrid;
}

const PostGridContents = (props: PostGridContentsProps) => {
  const { postsInGrid, ...cellArgs } = props;
  return <>{postsInGrid.map((row, rowIdx) => row.map((post, columnIdx) => <PostGridCellContents post={post} rowIdx={rowIdx} columnIdx={columnIdx} key={post?._id ?? `empty-${rowIdx}-${columnIdx}`} {...cellArgs} />))}</>;
}

const PostGridCellContents = (props: PostGridCellContentsProps): React.JSX.Element => {
  const { post, rowIdx, columnIdx, viewportHeight, postGridColumns, postGridRows, id, handleToggleFullyOpen, isExpanded, isShowingAll, leftBookOffset, coverLoaded, expandedNotYetMoved, dpr } = props;
  const isLastCellInDefaultView = (rowIdx === (viewportHeight - 1)) && (columnIdx === (postGridColumns - 1));
  const offsetColumnIdx = columnIdx - (leftBookOffset * 3);
  const isDefault = rowIdx < viewportHeight && (offsetColumnIdx < 3) && (offsetColumnIdx >= 0);
  // If a user clicks on a book title to expand it, and the book has leftOffset > 0 (i.e. isn't in the first book-grid "column"),
  // users may experience a weird transition when their cursor ends up hovering on a post that was previously hidden and thus hadn't had its image loaded.
  // So we additionally preload images for those posts as well as those which are shown on the initial load (`isDefault`)
  const isUnderTitle = offsetColumnIdx === -1;

  const emptyCellElement = <div key={`empty-${rowIdx}-${columnIdx}`} className="z-3 border-r border-b border-always-white" />;

  const reviewWinnerArt = post?.reviewWinner?.reviewWinnerArt ?? undefined;
  const imgSrc = reviewWinnerArt ? getSplashArtUrl({ reviewWinnerArt, leftBookOffset, dpr }) : '';

  const applyHideImageClass = !(isDefault || isUnderTitle || isExpanded || isShowingAll) || !coverLoaded || expandedNotYetMoved;
  const imageClass = classNames(applyHideImageClass && "hidden");

  if (!post) {
    return emptyCellElement;
  }

  return (
    <ImageGridPost
      key={post._id}
      post={post}
      imgSrc={imgSrc}
      imageGridId={id}
      imageClass={imageClass}
      isShowAll={isLastCellInDefaultView && isExpanded}
      showAllVisible={isExpanded && !isShowingAll && postGridRows > 4}
      handleToggleFullyOpen={handleToggleFullyOpen}
    />
  );
}

function getPostGridTemplateDimensions({ postGridRows, postGridColumns }: PostGridDimensions) {
  return {
    gridTemplateRows: `repeat(${postGridRows}, 120px)`,
    gridTemplateColumns: `repeat(${postGridColumns}, 120px)`
  };
}

const getCroppedUrl = (url: string, splashCoordinates: CoordinateInfo, leftBookOffset: number, dpr: Dpr) => {
  let coordinatePosition: CoordinatePosition | undefined = BOOK_OFFSETS_TO_COORDINATE_POSITIONS[leftBookOffset];
  if (!coordinatePosition) {
    // eslint-disable-next-line no-console
    console.error(`Invalid leftBookOffset ${leftBookOffset} used to derive coordinate position`);
    coordinatePosition = 'left';
  }
  const {
    [`${coordinatePosition}XPct` as const]: xPct,
    [`${coordinatePosition}YPct` as const]: yPct,
    [`${coordinatePosition}WidthPct` as const]: widthPct,
    // We're explicitly not bothering with heightPct right now, since we just want to get "to the bottom" of the image
    [`${coordinatePosition}Flipped` as const]: flipped,
  } = splashCoordinates;
  
  const newXPct = Math.min(1, Math.max(0, xPct - (widthPct * leftBookOffset)));
  const newWidthPct = Math.min(1, Math.max(0, widthPct * 3)); // this will break the url if it goes above 1, but it shouldn't

  // According to https://cloudinary.com/documentation/responsive_server_side_client_hints#automatic_pixel_density_detection,
  // "Setting a value of dpr_1.0 is treated the same way as dpr_auto and will also be replaced with the device's DPR.
  // If you want to force dpr_1.0, you should do so by removing the dpr option from the URL completely."
  const dprParam = dpr === 2 ? 'dpr_2.0,' : '';
  const cropPathParam = `c_crop,w_${newWidthPct},x_${newXPct},y_${yPct},h_1/${dprParam}w_1080`;
  return url
    .replace('upload/', `upload/${cropPathParam}/`)
    .replace('upload/', `upload/${flipped ? 'a_hflip/' : ''}`)
}

function getSplashArtUrl({ reviewWinnerArt, leftBookOffset, dpr }: GetSplashArtUrlArgs) {
  const {
    splashArtImageUrl,
    activeSplashArtCoordinates,
  } = reviewWinnerArt;

  return getCroppedUrl(splashArtImageUrl, activeSplashArtCoordinates ?? DEFAULT_SPLASH_ART_COORDINATES, leftBookOffset, dpr)
    .replace('f_auto,q_auto', 'f_auto,q_auto:eco');
}

const PostsImageGrid = ({ posts, img, coords, header, id, horizontalBookGridCount, gridPosition, expansionState, handleToggleExpand, handleToggleFullyOpen, hiddenState, expandedNotYetMoved }: {
  posts: PostsTopItemInfo[],
  img: string,
  coords: CoordinateInfo,
  header: string,
  id: string,
  horizontalBookGridCount: number,
  gridPosition: number,
  expansionState: ExpansionState,
  handleToggleExpand: (id: string) => void,
  handleToggleFullyOpen: (id: string) => void,
  hiddenState?: 'hidden' | 'full',
  expandedNotYetMoved: boolean 
}) => {
  const coverImgRef = useRef<HTMLImageElement>(null);
  const [coverImgLoaded, setCoverImgLoaded] = useState(false);
  const [dpr, setDpr] = useState<Dpr>(1);

  /** The "index" of this book grid in its "row" */
  const leftBookOffset = getLeftOffset(gridPosition, horizontalBookGridCount);
  /** The number of columns in the grid's expanded (and "show all") state */
  const postGridColumns = horizontalBookGridCount * 3;
  /** The number of rows in the grid's "show all" state */
  const postGridRows = Math.max(Math.ceil(posts.length / postGridColumns), 4);

  const viewportWidth = 3;
  const viewportHeight = 4;

  const postsInGrid = getPostsInGrid({
    posts,
    viewportWidth,
    viewportHeight,
    postGridColumns,
    postGridRows,
    leftBookOffset
  });

  const isExpanded = expansionState === 'expanded';
  const isCollapsed = expansionState === 'collapsed';
  const isShowingAll = hiddenState === 'full';

  // TODO: figure out if we get 5 rows sometimes when we should be getting 4?
  const gridTemplateDimensions = getPostGridTemplateDimensions({ postGridRows, postGridColumns });

  const postGridHeight = getCurrentPostGridHeight(isShowingAll, isExpanded, postGridRows, viewportHeight, horizontalBookGridCount);
  const gridContainerHeight = horizontalBookGridCount === 1 ? postGridHeight - 40 : postGridHeight;
  const gridOffsetVariables = {
    "--book-offset-in-row-of-3": getLeftOffset(gridPosition, 3),
    "--book-offset-in-row-of-2": getLeftOffset(gridPosition, 2),
  };

  const postGridContents = <PostGridContents
    postsInGrid={postsInGrid}
    viewportHeight={viewportHeight}
    postGridColumns={postGridColumns}
    postGridRows={postGridRows}
    id={id}
    gridContainerHeight={gridContainerHeight}
    handleToggleFullyOpen={handleToggleFullyOpen}
    isExpanded={isExpanded}
    isShowingAll={isShowingAll}
    leftBookOffset={leftBookOffset}
    coverLoaded={coverImgLoaded}
    expandedNotYetMoved={expandedNotYetMoved}
    dpr={dpr}
  />

  const gridWrapperClassName = classNames(
    "group/posts-image-grid relative mx-auto flex transition-[height] duration-500 ease-in-out max-[800px]:flex-col",
    (!isExpanded || isCollapsed) && "max-[800px]:max-h-[159px]! max-[800px]:overflow-hidden",
  );

  const croppedUrl = getCroppedUrl(img, coords ?? DEFAULT_SPLASH_ART_COORDINATES, leftBookOffset, dpr);

  // We have this useEffect checking the `complete` property, along with an `onLoad` on the `img` itself
  // We need both because `onLoad` isn't reliable, e.g. in the case where the cover images are cached.
  // This optimization is to delay loading any book's individual post images until that book's cover image is loaded
  useEffect(() => {
    if (coverImgRef.current?.complete) {
      setCoverImgLoaded(true);
    }
  }, []);

  useEffect(() => {
    const validDpr = window.devicePixelRatio >= 2 ? 2 : 1;
    setDpr(validDpr);
  }, []);

  return <div className={gridWrapperClassName} id={`PostsImageGrid-${id}`} style={{ height: postGridHeight }}>
    <div className={classNames(
      "flex transform-[rotate(180deg)] cursor-pointer items-center justify-between pt-4 pr-0 pb-1 pl-[3px] [transition:background_0.2s_ease-in,width_0.5s_ease-in-out] [writing-mode:vertical-rl] max-[800px]:h-10 max-[800px]:transform-none max-[800px]:p-0 max-[800px]:[writing-mode:inherit] min-[800px]:h-[inherit]",
      safeForDarkMode("group-hover/posts-image-grid:bg-[rgba(241,209,150,0.4)] hover:bg-[rgba(241,209,150,0.75)]"),
      isCollapsed ? "w-[38px]" : "max-[800px]:w-[inherit] min-[800px]:w-10",
    )} onClick={() => handleToggleExpand(id)}>
      <span className={classNames(
        "text-[24px] opacity-0 transition-transform delay-500 duration-200 ease-in group-hover/posts-image-grid:opacity-100 max-[800px]:order-2 max-[800px]:m-0 max-[800px]:p-0 max-[800px]:opacity-100",
        isExpanded ? "rotate-45" : "rotate-0",
      )}>
        <span>+</span>
      </span>
      <h2 className="m-0 font-header text-[32px] transition-opacity delay-500 duration-500 ease-in">{header}</h2>
    </div>
    <div className={classNames(
      "relative h-[inherit] overflow-hidden duration-500 ease-in-out",
      isCollapsed && "w-0",
      !isCollapsed && !isExpanded && "w-[calc(3_*_120px_-_2px)]",
      !isCollapsed && isExpanded && "w-[calc(9_*_120px_-_2px)] max-[1200px]:w-[calc(6_*_120px_-_2px)] max-[800px]:w-[calc(3_*_120px_-_2px)]",
      !isCollapsed && !isShowingAll && "max-[800px]:transition-[height]",
      (isExpanded && !isCollapsed && !isShowingAll) ? "transition-[width]" : "transition-[width,height]",
    )} style={{ height: gridContainerHeight }}>
      <div className={classNames(
        "absolute top-0 left-[calc(var(--book-offset-in-row-of-3)_*_-360px)] grid grid-flow-row overflow-hidden transition-[left] duration-500 ease-in-out max-[1200px]:left-[calc(var(--book-offset-in-row-of-2)_*_-360px)] max-[800px]:left-0",
        isExpanded && "left-0!",
      )} style={{ ...gridTemplateDimensions, ...gridOffsetVariables }}>
        <div className={classNames(
          "absolute top-0 left-0 -z-2 flex w-[1080px] flex-col object-right transition-opacity duration-200 ease-in",
          safeForDarkMode("bg-[#f8f4ee]"),
        )}>
          <img src={croppedUrl} ref={coverImgRef} onLoad={() => setCoverImgLoaded(true)} className="relative w-full" />
          <img src={croppedUrl} className="relative w-full -scale-y-100" />
          <img src={croppedUrl} className="relative w-full" />
          <img src={croppedUrl} className="relative w-full -scale-y-100" />
        </div>
        {postGridContents}
      </div>
    </div>
  </div>;
}

const ImageGridPost = ({ post, imgSrc, imageGridId, handleToggleFullyOpen, imageClass, isShowAll = false, showAllVisible = false }: {
  post: PostsTopItemInfo,
  imgSrc: string,
  imageGridId: string,
  imageClass: string,
  handleToggleFullyOpen: (id: string) => void,
  isShowAll?: boolean,
  showAllVisible?: boolean,
}) => {
  const currentUser = useCurrentUser();
  const titleClassName = classNames(
    "line-clamp-6 px-1 pt-0 pb-1 text-ellipsis transition-opacity duration-200 ease-in text-shadow-[0px_0px_3px_var(--lw-color-always-black),0_0_5px_var(--lw-color-always-black),0_0_8px_var(--lw-color-always-black)]",
    isShowAll && showAllVisible && IMAGE_GRID_POST_HIDDEN_CLASSES,
  );

  const authorClassName = classNames(
    "TopPostsPage-imageGridPostAuthor pt-0.5 pr-1.5 pl-3 text-right font-semibold opacity-0 transition-opacity duration-200 ease-in",
    isShowAll && showAllVisible && IMAGE_GRID_POST_HIDDEN_CLASSES,
  );

  const showAllElementClassName = classNames(
    "absolute top-0 z-3 flex size-[120px] cursor-pointer items-center justify-center border-r border-b border-always-white bg-grey-alpha/50 text-inverted-background-text transition-[left] duration-200 ease-in",
    showAllVisible ? "left-0 delay-500" : "left-[120px]",
  );

  const { location } = useLocation();

  const itemsRead = useItemsRead();
  const isRead = (post._id in itemsRead.postsRead) ? itemsRead.postsRead[post._id] : post.isRead;

  return <Link className={classNames(
    "group/image-grid-post flex h-[inherit] cursor-pointer type-comment text-balance text-always-white hover:[&_.hoverBackground]:opacity-100",
    // Overwriting default <a> styles
    "hover:opacity-100",
  )} key={post._id} to={isShowAll && showAllVisible ? (location.pathname + location.search)  : postGetPageUrl(post)}>
    <div className={classNames(
      // The `:not(:has()) is to avoid forcing the author name to display when the cell is in the "Show All" state
      "relative z-4 flex w-full flex-col justify-between border-r border-b border-always-white transition-[backdrop-filter] duration-500 ease-in-out group-hover/posts-image-grid:not-[.TopPostsPage-imageGridPostRead]:backdrop-filter-[grayscale(0)_brightness(0.6)] hover:backdrop-filter-none! hover:not-[:has(.TopPostsPage-imageGridPostHidden)]:[&_.TopPostsPage-imageGridPostAuthor]:opacity-100",
      safeForDarkMode("hover:bg-[rgba(0,0,0,0.27)]"),
      currentUser && (isRead ? "TopPostsPage-imageGridPostRead" : "backdrop-filter-[grayscale(0.75)_brightness(0.6)]"),
    )}>
      <div className={authorClassName}>
        {post?.user?.displayName}
      </div>
      <div className={titleClassName}>
        {post.title}
      </div>
      {isShowAll && <div
        key="show-all"
        className={showAllElementClassName}
        // We don't actually want to trigger e.g. navigation (and then scroll, because of Next's Link behavior)
        // when the user clicks on the "Show All" button, so we need to preventDefault and stopPropagation
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          handleToggleFullyOpen(imageGridId);
          }}>
        Show All
      </div>}
    </div>
    <div className={classNames(
      "absolute top-0 left-0 -z-1 flex-col object-right opacity-0 transition-opacity delay-200 duration-200 ease-in group-hover/image-grid-post:z-2 group-hover/image-grid-post:opacity-100 group-hover/image-grid-post:delay-0",
      // We could do 100% here, but it would cause us to clip the bottom of the image in some 2 column cases
      "w-[1080px]",
      safeForDarkMode("bg-[#f8f4ee]"),
      isShowAll && showAllVisible ? "hidden" : "flex",
    )}>
      <img
        loading={'lazy'}
        className={classNames("relative w-full", imageClass)}
        src={imgSrc}
      />
      <img loading={'lazy'} className={classNames(
        IMAGE_GRID_POST_BACKGROUND_REFLECTED_CLASSES,
        "relative w-full",
        imageClass,
      )} src={imgSrc} />
      <img loading={'lazy'} className={classNames("relative w-full", imageClass)} src={imgSrc} />
      <img loading={'lazy'} className={classNames(
        IMAGE_GRID_POST_BACKGROUND_REFLECTED_CLASSES,
        "relative w-full",
        imageClass,
      )} src={imgSrc} />
    </div>
  </Link>;
}

export default TopPostsPage;
