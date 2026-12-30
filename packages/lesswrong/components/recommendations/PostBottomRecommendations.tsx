import classNames from 'classnames';
import { useForumType } from '@/components/hooks/useForumType';
import React, { useMemo } from "react";
import { registerComponent } from "../../lib/vulcan-lib/components";
import { Link } from "../../lib/reactRouterWrapper";
import { userGetProfileUrl } from "../../lib/collections/users/helpers";
import { AnalyticsContext } from "../../lib/analyticsEvents";
import { usePreloadNearViewport } from "../hooks/usePreloadNearViewport";
import { useRecommendations } from "./withRecommendations";
import PostsLoading from "../posts/PostsLoading";
import UserTooltip from "../users/UserTooltip";
import PostsItem from "../posts/PostsItem";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import { RecommendationsAlgorithm } from "@/lib/collections/users/recommendationSettings";

const SECTION_CLASSES = "mx-auto mt-0 mb-[60px] max-w-[720px]";
const SECTION_HEADING_CLASSES = "mb-4 text-[20px] font-semibold text-grey-1000";

const PostBottomRecommendations = ({post, hasTableOfContents}: {
  post: PostsWithNavigation | PostsWithNavigationAndRevision | PostsList,
  hasTableOfContents?: boolean,
}) => {
  const { isAF } = useForumType();
  const { ref: preloadRef, shouldPreload } = usePreloadNearViewport<HTMLDivElement>();
  const postId = post._id;
  const algorithm: RecommendationsAlgorithm = useMemo(() => ({
    strategy: {
      name: "moreFromAuthor",
      postId: postId,
      context: "post-footer",
    },
    count: 3,
    disableFallbacks: true,
    af: isAF,
  }), [postId, isAF]);

  const {
    recommendations: moreFromAuthorPosts,
    recommendationsLoading,
  } = useRecommendations({ algorithm, skip: !shouldPreload });
  const moreFromAuthorLoading = !shouldPreload || recommendationsLoading;

  const { data: curatedAndPopularData, loading } = useQuery(gql(`
    query CuratedAndPopularThisWeek($limit: Int, $af: Boolean) {
      CuratedAndPopularThisWeek(limit: $limit, af: $af) {
        results {
          ...PostsListWithVotes
        }
      }
    }
  `), {
    variables: { limit: 3, af: isAF },
    fetchPolicy: "cache-and-network",
    nextFetchPolicy: "cache-first",
    skip: !shouldPreload,
  });
  const curatedAndPopularLoading = !shouldPreload || loading;

  const curatedAndPopularPosts = curatedAndPopularData?.CuratedAndPopularThisWeek?.results;

  const profileUrl = userGetProfileUrl(post.user);

  const postAuthor = post.user;
  const hasUserPosts = postAuthor && (moreFromAuthorLoading || !!moreFromAuthorPosts?.length);
  return (
    <AnalyticsContext pageSectionContext="postPageFooterRecommendations">
      <div className={classNames(
        "mt-[60px] bg-transparent px-0 pt-[60px] pb-20 max-md:-mx-2",
        // make the background flush with the sides of the screen on mobile
        "max-md:px-2",
      )} ref={preloadRef}>
          <div>
            {hasUserPosts &&
              <div className={SECTION_CLASSES}>
                <div className={SECTION_HEADING_CLASSES}>
                  More from{" "}
                  <UserTooltip user={postAuthor} inlineBlock={false}>
                    <Link to={profileUrl}>{postAuthor.displayName}</Link>
                  </UserTooltip>
                </div>
                {moreFromAuthorLoading && !moreFromAuthorPosts?.length &&
                  <PostsLoading />
                }
                <AnalyticsContext pageSubSectionContext="moreFromAuthor">
                  {moreFromAuthorPosts?.map((post) => 
                    <PostsItem key={post._id} post={post} />
                  )}
                  <div className="mt-3 text-[14px] font-semibold text-grey-600 print:hidden">
                    <Link to={profileUrl}>
                      View more
                    </Link>
                  </div>
                </AnalyticsContext>
              </div>
            }
            <div className={SECTION_CLASSES}>
              <div className={SECTION_HEADING_CLASSES}>
                Curated and popular this week
              </div>
              {curatedAndPopularLoading && !curatedAndPopularPosts?.length &&
                <PostsLoading />
              }
              <AnalyticsContext pageSubSectionContext="curatedAndPopular">
                {curatedAndPopularPosts?.map((post) => <PostsItem key={post._id} post={post} />)}
              </AnalyticsContext>
            </div>
          </div>
      </div>
    </AnalyticsContext>
  );
}

export default registerComponent("PostBottomRecommendations", PostBottomRecommendations, {
  areEqual: "auto"
});
