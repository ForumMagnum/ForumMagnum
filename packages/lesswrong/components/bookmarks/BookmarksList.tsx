import React from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import { useCurrentUser } from '../common/withUser';
import withErrorBoundary from '../common/withErrorBoundary';
import { AnalyticsContext } from '../../lib/analyticsEvents';
import PostsLoading from "../posts/PostsLoading";
import PostsItem from "../posts/PostsItem";
import LoadMore from "../common/LoadMore";
import SectionFooter from "../common/SectionFooter";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { gql } from "@/lib/generated/gql-codegen";

const BookmarksWithDocumentFragmentMultiQuery = gql(`
  query multiBookmarkBookmarksListQuery($selector: BookmarkSelector, $limit: Int, $enableTotal: Boolean) {
    bookmarks(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...BookmarksWithDocumentFragment
      }
      totalCount
    }
  }
`);

const BookmarksList = ({showMessageIfEmpty=false, limit=20, hideLoadMore=false}: {
  showMessageIfEmpty?: boolean,
  limit?: number,
  hideLoadMore?: boolean,
}) => {
  const currentUser = useCurrentUser();
  const { data, loading, loadMoreProps } = useQueryWithLoadMore(BookmarksWithDocumentFragmentMultiQuery, {
    variables: {
      selector: { myBookmarkedPosts: {} },
      limit,
      enableTotal: !hideLoadMore,
    },
    skip: !currentUser?._id,
    fetchPolicy: "cache-and-network",
    itemsPerPage: 20,
  });

  const bookmarks = data?.bookmarks?.results;
  
  if (!currentUser) return null

  const bookmarkedPosts = bookmarks?.map(bookmark => bookmark.post).filter(p => !!p);
  
  return <AnalyticsContext pageSubSectionContext="bookmarksList">
    <div>
      {showMessageIfEmpty && !loading && !bookmarkedPosts?.length && <div className="mb-10 text-[14px] leading-[1.6em] font-medium text-grey-600">
        You haven't bookmarked any posts yet.
      </div>}
      {loading && !bookmarkedPosts?.length && <PostsLoading placeholderCount={5} />}
      {bookmarkedPosts && bookmarkedPosts.map((post: PostsListWithVotes, i: number) =>
        <PostsItem
          key={post._id} post={post} bookmark
          showBottomBorder={i < bookmarkedPosts.length-1}
        />
      )}
      {!hideLoadMore && <SectionFooter>
        <LoadMore {...loadMoreProps} sectionFooterStyles />
      </SectionFooter>}
    </div>
  </AnalyticsContext>
}

export default registerComponent('BookmarksList', BookmarksList, {
  hocs: [withErrorBoundary]
});
