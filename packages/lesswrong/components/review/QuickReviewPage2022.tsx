import React, { useState } from 'react';
import classNames from 'classnames';
import { getReviewPhase, REVIEW_YEAR } from '../../lib/reviewUtils';
import sortBy from 'lodash/sortBy';
import PostsItem from "../posts/PostsItem";
import ReviewVotingExpandedPost from "./ReviewVotingExpandedPost";
import FrontpageReviewWidget from "./FrontpageReviewWidget";
import SectionFooter from "../common/SectionFooter";
import Loading from "../vulcan-core/Loading";
import ReviewPhaseInformation from "./ReviewPhaseInformation";
import ReviewDashboardButtons from "./ReviewDashboardButtons";
import PostInteractionStripe from "./PostInteractionStripe";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { gql } from "@/lib/generated/gql-codegen";

const PostsReviewVotingListMultiQuery = gql(`
  query multiPostQuickReviewPage2022Query($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {
    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...PostsReviewVotingList
      }
      totalCount
    }
  }
`);

export const QuickReviewPage2022 = () => {
  const reviewYear = REVIEW_YEAR
  const [expandedPost, setExpandedPost] = useState<PostsReviewVotingList|null>(null)
  const [truncatePosts, setTruncatePosts] = useState<boolean>(true)

  const { data, loading, loadMoreProps: { loadMore } } = useQueryWithLoadMore(PostsReviewVotingListMultiQuery, {
    variables: {
      selector: { reviewQuickPage: { before: `${reviewYear + 1}-01-01`, after: `${reviewYear}-01-01` } },
      limit: 25,
      enableTotal: true,
    },
    skip: !reviewYear,
    fetchPolicy: 'cache-and-network',
    itemsPerPage: 1000,
  });

  const posts = data?.posts?.results;
  const totalCount = data?.posts?.totalCount;
  const sortedPostsResults = !!posts ? sortBy(posts, (post1,post2) => {
    return post1.currentUserVote === null
  }) : []

  const truncatedPostsResults = truncatePosts ? sortedPostsResults.slice(0,12) : sortedPostsResults

  const handleLoadMore = () => {
    if (truncatePosts) {
      setTruncatePosts(false)
    } else {
      void loadMore()
    }
  }

  return <div className="grid grid-cols-[minmax(10px,0.5fr)_minmax(100px,740px)_minmax(30px,0.5fr)_minmax(300px,740px)_minmax(30px,0.5fr)] items-start pb-[175px] [grid-template-areas:'..._leftColumn_..._rightColumn_...'] max-md:block">
    <div className="sticky top-[72px] pr-9 pl-6 [grid-area:leftColumn] max-md:tw-static max-md:h-auto max-md:overflow-visible max-md:px-0 max-md:[grid-area:unset]">
      {!expandedPost && <div>
        <FrontpageReviewWidget showFrontpageItems={false} reviewYear={reviewYear}/>
        <ReviewPhaseInformation reviewYear={reviewYear} reviewPhase={"REVIEWS"}/>
        <ReviewDashboardButtons 
          reviewYear={reviewYear} 
          reviewPhase={getReviewPhase()}
          showAdvancedDashboard
        />
      </div>}
      {expandedPost && <ReviewVotingExpandedPost
        post={expandedPost}
        setExpandedPost={setExpandedPost}
      />}
    </div>
    <div className="[grid-area:rightColumn] max-md:[grid-area:unset]">
      <div className="sticky top-0 z-review-voting-menu mb-0.5 flex flex-wrap items-center justify-between bg-panel-default p-2.5 type-body2">
        Top Unreviewed Posts
      </div>
      <div className={classNames(loading && "opacity-50")}>
        {truncatedPostsResults.map(post => {
          return <div key={post._id} onClick={() => setExpandedPost(post)} className="relative border-b-2 border-grey-alpha/5 bg-page-active-area-background pl-1.5 dark:border-b-grey-alpha/20">
            <PostsItem 
              post={post} 
              showKarma={false}
              showPostedAt={false}
            />
            <PostInteractionStripe post={post}/>
          </div>
        })}
      </div>
      <SectionFooter>
        <div className="mr-auto type-body2 text-primary-main">
          {loading && <Loading/>}
          <a onClick={() => handleLoadMore()}>Load More ({truncatedPostsResults.length}/{totalCount})</a>
        </div>
      </SectionFooter>
    </div>
  </div>;
}

export default QuickReviewPage2022;


