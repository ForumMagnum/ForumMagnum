import React, { useState } from 'react';
import { NetworkStatus } from '@apollo/client';
import { useQuery } from "@/lib/crud/useQuery";
import { AnalyticsContext } from '@/lib/analyticsEvents';
import LoadMore from "../common/LoadMore";
import ConceptItem from "./ConceptItem";
import Loading from "../vulcan-core/Loading";
import { gql } from '@/lib/generated/gql-codegen';

const MAX_ITEMS_PER_COLUMN = 10;

function splitItemsIntoColumns<T>(items: T[], itemsPerColumn: number): T[][] {
  const columns: T[][] = [];
  for (let i = 0; i < items.length; i += itemsPerColumn) {
    columns.push(items.slice(i, i + itemsPerColumn));
  }
  return columns;
}

const WikiTagGroup = ({
  coreTag,
  searchTagIds,
  initialLimit = 3 * MAX_ITEMS_PER_COLUMN,
  showArbitalIcons = false,
  noLinkOrHoverOnTitle = false,
}: {
  coreTag: ConceptItemFragment
  searchTagIds: string[] | null;
  initialLimit?: number;
  showArbitalIcons?: boolean;
  noLinkOrHoverOnTitle?: boolean;
}) => {
  const [limit, setLimit] = useState(initialLimit);

  const coreTagId = coreTag._id === 'uncategorized-root' ? null : coreTag._id;

  const { data, loading, fetchMore, networkStatus } = useQuery(gql(`
    query GetTagsByCoreTagId(
      $coreTagId: String,
      $limit: Int,
      $searchTagIds: [String]
    ) {
      TagsByCoreTagId(
        coreTagId: $coreTagId,
        limit: $limit,
        searchTagIds: $searchTagIds
      ) {
        tags {
          ...ConceptItemFragment
        }
        totalCount
      }
    }
  `), {
    ssr: true,
    fetchPolicy: 'cache-and-network',
    nextFetchPolicy: 'cache-first',
    variables: {
      coreTagId,
      limit: initialLimit,
      searchTagIds,
    },
    notifyOnNetworkStatusChange: true,
  });

  const pages = data?.TagsByCoreTagId?.tags ?? [];
  const totalCount = data?.TagsByCoreTagId?.totalCount ?? 0;

  // Split pages into columns with MAX_ITEMS_PER_COLUMN items each
  const columns: ConceptItemFragment[][] = splitItemsIntoColumns(pages, MAX_ITEMS_PER_COLUMN);

  const loadMore = () => {
    const newLimit = Math.min(limit * 2, limit + 300);
    void fetchMore({
      variables: {
        coreTagId,
        limit: newLimit,
        searchTagIds,
      },
      updateQuery: (prev, { fetchMoreResult }) => {
        if (!fetchMoreResult) return prev;
        return fetchMoreResult
      }
    })
    setLimit(newLimit);
  };
  if (searchTagIds && pages.length === 0) {
    return null;
  }


  const showLoadingSpinner = loading && (pages.length === 0) && (networkStatus !== NetworkStatus.fetchMore);

  return (
    <AnalyticsContext pageSectionContext="wikiTagGroup" tagGroupName={coreTag.name}>
      <div className="w-full">
        <div>
          <ConceptItem
            wikitag={coreTag}
            isTitleItem
            showArbitalIcon={showArbitalIcons}
            noLinkOrHoverOnTitle={noLinkOrHoverOnTitle}
          />
        </div>
        {showLoadingSpinner && <Loading />}
        {pages.length > 0 && <div
          // TODO: come back to this and figure out a better way to handle it, especially for multiple screen widths
          className="w-[min(950px,100vw_-_16px)]"
        >
          <div className="relative w-full">
            <div className="flex w-full flex-wrap gap-x-6 gap-y-4">
              {columns.map((columnItems, columnIndex) => (
                <div
                  key={columnIndex}
                  // TODO: single source for the width here and in ConceptItem, must be kept in sync
                  className="flex w-[280px] flex-none flex-col"
                >
                  {columnItems.map((childPage, idx) => (
                    <ConceptItem
                      key={childPage._id}
                      wikitag={childPage}
                      showArbitalIcon={showArbitalIcons}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>}
        {pages.length < totalCount && (
          <LoadMore
            loading={networkStatus === NetworkStatus.fetchMore}
            loadMore={loadMore}
            count={pages.length}
            totalCount={totalCount}
            className="mt-1 text-[1.1rem]"
            loadingClassName="mt-3 ml-0! text-left!"
          />
        )}
      </div>
    </AnalyticsContext>
  );
};


export default WikiTagGroup;
