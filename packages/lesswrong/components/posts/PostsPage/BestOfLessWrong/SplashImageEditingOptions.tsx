import React from 'react';
import { PostWithArtGrid } from './PostWithArtGrid';
import GenerateImagesButton from '@/components/review/GenerateImagesButton';
import Loading from "../../../vulcan-core/Loading";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const ReviewWinnerArtImagesMultiQuery = gql(`
  query multiReviewWinnerArtSplashImageEditingOptionsQuery($selector: ReviewWinnerArtSelector, $limit: Int, $enableTotal: Boolean) {
    reviewWinnerArts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...ReviewWinnerArtImages
      }
      totalCount
    }
  }
`);

export const SplashImageEditingOptions = ({ post }: {
  post: PostsWithNavigation|PostsWithNavigationAndRevision,
}) => {
  const { data, loading } = useQuery(ReviewWinnerArtImagesMultiQuery, {
    variables: {
      selector: { postArt: { postId: post._id } },
      limit: 200,
      enableTotal: false,
    },
    notifyOnNetworkStatusChange: true,
  });

  const images = data?.reviewWinnerArts?.results;

  return (
    <div className="flex-wrap gap-2.5 bg-paper p-5 type-body2">
      <GenerateImagesButton postId={post._id} allowCustomPrompt={true} />
      {images && <div className="bg-paper type-body2"><PostWithArtGrid post={post} images={images} defaultExpanded={true} /></div>}
      {loading && <Loading />}
    </div>
  );
};

export default SplashImageEditingOptions;


