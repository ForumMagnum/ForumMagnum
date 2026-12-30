"use client";

import React from 'react';
import { gql } from '@/lib/generated/gql-codegen';
import { useQuery } from '@/lib/crud/useQuery';
import LWTooltip from '@/components/common/LWTooltip';
import { Link } from '@/lib/reactRouterWrapper';
import PostsItem from '../posts/PostsItem';
import ContentStyles from '../common/ContentStyles';
import Loading from '@/components/vulcan-core/Loading';
import ErrorMessage from '../common/ErrorMessage';

const ReviewPredictionPosts = gql(`
  query ReviewPredictionPosts($year: Int!, $limit: Int) {
    reviewPredictionPosts(year: $year, limit: $limit) {
      ...PostsListWithVotes
      annualReviewMarketProbability
      annualReviewMarketUrl
    }
  }
`);

const PredictedTop50Intro = () => {
  return (
    <ContentStyles contentType="post" className="mx-4 mb-[45px] md:mb-[30px] md:ml-[45px]">
      <p>
        The LessWrong Review highlights the posts most worth readers' time and attention.
        But its results take a while to appear.
        To bridge that gap, each popular post now has its own prediction market where users bet on whether it will rank among the year's top 50.
      </p>

      <p>
        <Link to="https://manifold.markets/topic/lesswrong-annual-review"> See the markets here.</Link>
      </p>
    </ContentStyles>
  );
};

const PostsList = ({ posts }: { posts: PostsListWithVotes[] }) => {
  return (
    <>
      {posts.map((p: PostsListWithVotes & { annualReviewMarketProbability: number, annualReviewMarketUrl?: string }, i: number) => (
        <React.Fragment key={p._id}>
          <LWTooltip title={`The Manifold prediction market predicts ${Math.round(p.annualReviewMarketProbability * 100)}% chance of being in the top 50 posts for this year.`}>
            {p.annualReviewMarketUrl ? (
              <Link to={p.annualReviewMarketUrl}>
                <div className="mr-4 w-7 text-right text-grey-500">{Math.round(p.annualReviewMarketProbability * 100)}%</div>
              </Link>
            ) : (
              <div className="mr-4 w-7 text-right text-grey-500">{Math.round(p.annualReviewMarketProbability * 100)}%</div>
            )}
          </LWTooltip>
          <PostsItem post={p} index={i} showKarma={true} showIcons={false} dense={true} showCommentsIcon={false} />
        </React.Fragment>
      ))}
    </>
  );
};

export default function PredictedTopPostsList({ year }: { year: number }) {
  const { data, loading: postsLoading, error: postsError } = useQuery(ReviewPredictionPosts, {
    variables: { year, limit: 50 },
  });
  const posts = data?.reviewPredictionPosts ?? [];

  if (postsError) {
    return (
      <div className="mx-auto my-0 grid max-w-section">
        <PredictedTop50Intro />
        <ErrorMessage message={`Error loading predictions: ${postsError.message}`} />
      </div>
    );
  }

  return (
    <div className="mx-auto my-0 grid max-w-section">
      <PredictedTop50Intro />
      <div className="grid w-full grid-cols-[45px_minmax(200px,1fr)] items-center px-4 type-body2 md:px-0">
        {postsLoading ? <div className="col-2"><Loading /></div> : <PostsList posts={posts} />}
      </div>
    </div>
  );
}


