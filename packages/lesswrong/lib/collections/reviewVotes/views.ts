import { DEFAULT_QUALITATIVE_VOTE } from '@/lib/collections/posts/helpers';
import { CollectionViewSet } from '../../../lib/views/collectionViewSet';

declare global {
  interface ReviewVotesViewTerms extends ViewTermsBase {
    view: ReviewVotesViewName
    postId?: string
    userId?: string
    year?: string
    positiveOnly?: boolean
  }
}

function reviewVotesFromUser(terms: ReviewVotesViewTerms) {
  return {
    selector: {
      userId: terms.userId,
      year: terms.year,
      dummy: false,
      ...(terms.positiveOnly && { $or: [{ qualitativeScore: { $gt: DEFAULT_QUALITATIVE_VOTE } }, { quadraticScore: { $gt: 0 } }] }),
    }
  };
}

function reviewVotesForPost({postId}: ReviewVotesViewTerms) {
  return {
    selector: {postId},
  };
}

function reviewVotesForPostAndUser({postId, userId}: ReviewVotesViewTerms) {
  return {
    selector: {postId, userId}
  };
}

function reviewVotesAdminDashboard({year}: ReviewVotesViewTerms) {
  return {
    selector: {
      year: year,
      dummy: false
    },
    options: {
      sort: {
        createdAt: -1
      }
    }
  };
}

export const ReviewVotesViews = new CollectionViewSet('ReviewVotes', {
  reviewVotesFromUser,
  reviewVotesForPost,
  reviewVotesForPostAndUser,
  reviewVotesAdminDashboard
});
