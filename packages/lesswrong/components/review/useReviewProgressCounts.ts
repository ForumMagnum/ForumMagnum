import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import type { ReviewYear } from '@/lib/reviewUtils';
import { useCurrentUser } from '../common/withUser';

const writtenReviewCountQuery = gql(`
  query writtenReviewCountQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {
    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        _id
      }
      totalCount
    }
  }
`);

const reviewVoteCountQuery = gql(`
  query reviewVoteCountQuery($selector: ReviewVoteSelector, $limit: Int, $enableTotal: Boolean) {
    reviewVotes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        _id
      }
      totalCount
    }
  }
`);

export function useWrittenReviewCount(reviewYear: ReviewYear, minimumKarma?: number) {
  const currentUser = useCurrentUser();
  const { data } = useQuery(writtenReviewCountQuery, {
    variables: {
      selector: { reviews: { userId: currentUser?._id, reviewYear, minimumKarma } },
      limit: 1,
      enableTotal: true,
    },
    skip: !currentUser,
  });
  return data?.comments?.totalCount ?? 0;
}

export function useReviewVoteCount(reviewYear: ReviewYear) {
  const currentUser = useCurrentUser();
  const { data } = useQuery(reviewVoteCountQuery, {
    variables: {
      selector: { reviewVotesFromUser: { userId: currentUser?._id, year: reviewYear.toString() } },
      limit: 1,
      enableTotal: true,
    },
    skip: !currentUser,
  });
  return data?.reviewVotes?.totalCount ?? 0;
}
