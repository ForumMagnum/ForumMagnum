import type { CollectionVoteOptions } from '../../make_voteable';

export const commentVotingOptions: CollectionVoteOptions = {
  timeDecayScoresCronjob: true,
  userCanVoteOn: (user: DbUser|null, comment: DbComment, voteType: string, extendedVote: any) => {
    if (!user) {
      return {fail: true, reason: 'You must be logged in to vote.'};
    }
    if (comment.userId === user._id) {
      if (["bigUpvote", "bigDownvote"].includes(voteType)) {
        return {fail: true, reason: 'You cannot cast strong votes on your own comments'};
      }
      if (extendedVote?.agreement && extendedVote?.agreement !== "neutral") {
        return {fail: true, reason: 'You cannot cast agreement votes on your own comments'};
      }
    }
    return {fail: false};
  }
};
