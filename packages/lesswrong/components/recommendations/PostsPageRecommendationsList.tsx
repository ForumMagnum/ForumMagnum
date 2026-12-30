import React from "react";
import { usePostsPageContext } from "../posts/PostsPage/PostsPageContext";
import type {
  RecommendationsAlgorithmWithStrategy,
  RecommendationStrategyName,
  WeightedFeature,
} from "../../lib/collections/users/recommendationSettings";
import DeferRender from "../common/DeferRender";
import SectionTitle from "../common/SectionTitle";
import RecommendationsList from "./RecommendationsList";
import PostsPageRecommendationItem from "./PostsPageRecommendationItem";
import PostsLoading from "../posts/PostsLoading";

const COUNT = 3;

const PostsPageRecommendationsList = ({title = "More posts like this", strategy = "moreFromTag", bias, features, forceLoggedOutView}: {
  title?: string,
  strategy?: RecommendationStrategyName,
  bias?: number,
  features?: WeightedFeature[],
  forceLoggedOutView?: boolean,
}) => {
  const post = usePostsPageContext()?.fullPost;
  if (!post) {
    return null;
  }

  const recommendationsAlgorithm: RecommendationsAlgorithmWithStrategy = {
    strategy: {
      name: strategy,
      postId: post._id,
      bias,
      features,
      forceLoggedOutView,
      context: "post-bottom",
    },
    count: COUNT,
  };
  const loadingFallback = (
    <div
      // Approx height of 3 posts, to avoid layout shift. We can't know the actual height
      // on small screens due to wrapping, so hedge and make it a bit taller
      className="min-h-[126px] max-md:min-h-[180px]"
    >
      <PostsLoading />
    </div>
  );

  return (
    <div className="max-w-full bg-grey-55 px-[9.5px] pt-0 pb-4">
      {title && <SectionTitle title={title} titleClassName="pt-5 pl-[9.5px]" />}
      <DeferRender ssr={false} fallback={loadingFallback}>
        <RecommendationsList
          algorithm={recommendationsAlgorithm}
          loadingFallback={loadingFallback}
          ListItem={
            (props: {
              post: PostsListWithVotesAndSequence,
              translucentBackground?: boolean,
            }) => (
              <PostsPageRecommendationItem
                {...props}
                translucentBackground
                // We don't pad right here in order to not over-pad the triple-dot menu
                className="pl-[9.5px]"
                disableAnalytics={forceLoggedOutView}
              />
            )
          }
        />
      </DeferRender>
    </div>
  );
}

export default PostsPageRecommendationsList;


