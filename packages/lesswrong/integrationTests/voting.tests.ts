import "./integrationTestSetup";
import { recalculateScore } from '../lib/scoring';
import { performVoteServer } from '../server/voteServer';
import { batchUpdateScore } from '../server/updateScores';
import { createDummyUser, createDummyPost, createDummyComment, createManyDummyVotes, waitUntilPgQueriesFinished } from './utils'
import { Users } from '../server/collections/users/collection'
import { Posts } from '../server/collections/posts/collection'
import { Comments } from '../server/collections/comments/collection'
import { Votes } from '../server/collections/votes/collection'
import { getKarmaChanges, getKarmaChangeDateRange } from '../server/karmaChanges';
import { sleep } from "../lib/utils/asyncUtils";
import omitBy from "lodash/omitBy";
import isNil from "lodash/isNil";
import { slugify } from "@/lib/utils/slugify";
import { createAnonymousContext } from "@/server/vulcan-lib/createContexts";
import { updatePost } from "@/server/collections/posts/mutations";
import { waitForBackgroundTasks } from "@/server/utils/backgroundTask";

describe('Voting', function() {
  describe('batchUpdating', function() {
    it('does not update if post is inactive', async () => {
      const user = await createDummyUser();
      const yesterday = new Date().getTime()-(1*24*60*60*1000)
      const post = await createDummyPost(user, {postedAt: new Date(yesterday)})
      await Posts.rawUpdateOne(post._id, {$set: {inactive: true}}); //Do after creation, since onInsert of inactive sets to false
      const preUpdatePost = await Posts.find({_id: post._id}).fetch();
      await batchUpdateScore({collection: Posts});
      const updatedPost = await Posts.find({_id: post._id}).fetch();

      (updatedPost[0] as any).score.should.be.closeTo(preUpdatePost[0].score, 0.001);
      (updatedPost[0] as any).postedAt.getTime().should.be.closeTo(yesterday, 1000);
      (updatedPost[0] as any).inactive.should.be.true;
    });
    it('sets post to inactive if it is older than sixty days', async () => {
      const user = await createDummyUser();
      const sixty_days_ago = new Date().getTime()-(60*24*60*60*1000)
      const post = await createDummyPost(user, {postedAt: new Date(sixty_days_ago), inactive: false})
      await waitForBackgroundTasks();
      await waitUntilPgQueriesFinished();

      await batchUpdateScore({ collection: Posts });

      const updatedPost = await Posts.find({_id: post._id}).fetch();
      (updatedPost[0].postedAt as any).getTime().should.be.closeTo(sixty_days_ago, 1000);
      (updatedPost[0].inactive as any).should.be.true;
    });
    it('gives curated posts a bonus but no bonus for frontpage placement alone', async () => {
      const user = await createDummyUser();
      const postedAt = new Date(Date.now() - (60 * 60 * 1000));
      const normalPost = await createDummyPost(user, {postedAt, baseScore: 10});
      const frontpagePost = await createDummyPost(user, {postedAt, frontpageDate: new Date(), baseScore: 10});
      const curatedPost = await createDummyPost(user, {postedAt, curatedDate: new Date(), frontpageDate: new Date(), baseScore: 10});
      await waitForBackgroundTasks();
      await waitUntilPgQueriesFinished();
      // Set the category explicitly after creation callbacks have finished.
      await Posts.rawUpdateOne({_id: normalPost._id}, {$set: {frontpageDate: null}});
      await batchUpdateScore({collection: Posts, forceUpdate: true});
      const updatedNormalPost = await Posts.findOne({_id: normalPost._id});
      const updatedFrontpagePost = await Posts.findOne({_id: frontpagePost._id});
      const updatedCuratedPost = await Posts.findOne({_id: curatedPost._id});
      if (!updatedNormalPost || !updatedFrontpagePost || !updatedCuratedPost) {
        throw new Error('Expected all three posts to exist');
      }

      expect(updatedFrontpagePost.score).toBeCloseTo(updatedNormalPost.score, 3);
      expect(updatedCuratedPost.score).toBeGreaterThan(updatedFrontpagePost.score + 1);
    });
    it('produces the same result as `recalculateScore`', async () => {
      const user = await createDummyUser();
      const [normalPost, frontpagePost, curatedPost] = await Promise.all([
        createDummyPost(user, {baseScore: 10}),
        createDummyPost(user, {frontpageDate: new Date(), baseScore: 10}),
        createDummyPost(user, {curatedDate: new Date(), frontpageDate: new Date(), baseScore: 10}),
      ]);
      await waitForBackgroundTasks();
      await waitUntilPgQueriesFinished();
      await batchUpdateScore({collection: Posts, forceUpdate: true});
      const [updatedNormalPost, updatedFrontpagePost, updatedCuratedPost] = await Promise.all([
        Posts.findOne({_id: normalPost._id}),
        Posts.findOne({_id: frontpagePost._id}),
        Posts.findOne({_id: curatedPost._id}),
      ]);

      for (const post of [updatedNormalPost, updatedFrontpagePost, updatedCuratedPost]) {
        if (!post) throw new Error('Expected the scored post to exist');
        expect(Math.abs(post.score - recalculateScore(post))).toBeLessThan(0.002);
      }
    });
  });
  describe('performVoteServer', () => {
    it('does not record a vote whose extended vote is invalid', async () => {
      const author = await createDummyUser();
      const voter = await createDummyUser();
      const post = await createDummyPost(author, {votingSystem: "namesAttachedReactions"});

      await expect(performVoteServer({
        context: createAnonymousContext({ forumType: "LessWrong" }),
        documentId: post._id,
        voteType: 'smallDownvote',
        extendedVote: {agreement: "bogus"},
        collection: Posts,
        user: voter,
        skipRateLimits: false,
      })).rejects.toThrow();

      const votes = await Votes.find({documentId: post._id, userId: voter._id}).fetch();
      expect(votes).toHaveLength(0);
    });
    describe('when voting fails partway through', () => {
      // A vote saved before extended votes were validated, which the post's
      // scores can't be calculated from.
      const makeScoreCalculationFail = async (post: DbPost) => {
        const earlierVoter = await createDummyUser();
        await createManyDummyVotes(1, earlierVoter, {documentId: post._id, extendedVoteType: {agreement: "bogus"}});
      };
      const castUpvote = (post: DbPost, voter: DbUser) => performVoteServer({
        context: createAnonymousContext({ forumType: "LessWrong" }),
        documentId: post._id,
        voteType: 'smallUpvote',
        collection: Posts,
        user: voter,
        skipRateLimits: false,
      });

      it('leaves no trace of a new vote', async () => {
        const author = await createDummyUser();
        const voter = await createDummyUser();
        const post = await createDummyPost(author, {votingSystem: "namesAttachedReactions"});
        await waitForBackgroundTasks();
        await makeScoreCalculationFail(post);
        const postBeforeVote = await Posts.findOne({_id: post._id});

        await expect(castUpvote(post, voter)).rejects.toThrow('Invalid vote type');
        await waitForBackgroundTasks();

        expect(await Votes.find({documentId: post._id, userId: voter._id}).fetch()).toHaveLength(0);
        const postAfterVote = await Posts.findOne({_id: post._id});
        expect(postAfterVote?.baseScore).toBe(postBeforeVote?.baseScore);
        expect(postAfterVote?.voteCount).toBe(postBeforeVote?.voteCount);
        expect((await Users.findOne({_id: author._id}))?.karma).toBe(0);
      });
      it('leaves a vote in place that it was cancelling', async () => {
        const author = await createDummyUser();
        const voter = await createDummyUser();
        const post = await createDummyPost(author, {votingSystem: "namesAttachedReactions"});
        await castUpvote(post, voter);
        await waitForBackgroundTasks();
        await makeScoreCalculationFail(post);
        const postBeforeCancelling = await Posts.findOne({_id: post._id});

        // Casting the same vote again cancels it
        await expect(castUpvote(post, voter)).rejects.toThrow('Invalid vote type');
        await waitForBackgroundTasks();

        const votes = await Votes.find({documentId: post._id, userId: voter._id}).fetch();
        expect(votes.map(vote => vote.cancelled)).toEqual([false]);
        const postAfterCancelling = await Posts.findOne({_id: post._id});
        expect(postAfterCancelling?.baseScore).toBe(postBeforeCancelling?.baseScore);
        expect((await Users.findOne({_id: author._id}))?.karma).toBe(1);
      });
    });
    it('sets post to active after voting', async () => {
      const user = await createDummyUser();
      const yesterday = new Date().getTime()-(1*24*60*60*1000)
      const post = await createDummyPost(user, {postedAt: new Date(yesterday)})
      await Posts.rawUpdateOne(post._id, {$set: {inactive: true}}); //Do after creation, since onInsert of inactive sets to false
      await performVoteServer({
      context: createAnonymousContext({ forumType: "LessWrong" }), documentId: post._id, voteType: 'smallUpvote', collection: Posts, user, skipRateLimits: false })
      const updatedPost = await Posts.find({_id: post._id}).fetch();

      (updatedPost[0].postedAt as any).getTime().should.be.closeTo(yesterday, 1000);
      (updatedPost[0].inactive as any).should.be.false;
    });
    it('increases score after upvoting', async () => {
      const user = await createDummyUser();
      const otherUser = await createDummyUser();
      const yesterday = new Date().getTime()-(1*24*60*60*1000)
      const post = await createDummyPost(user, {postedAt: new Date(yesterday)})
      const preUpdatePost = await Posts.find({_id: post._id}).fetch();
      await performVoteServer({
      context: createAnonymousContext({ forumType: "LessWrong" }), documentId: post._id, voteType: 'smallUpvote', collection: Posts, user: otherUser, skipRateLimits: false })
      const updatedPost = await Posts.find({_id: post._id}).fetch();

      (updatedPost[0].score as any).should.be.above(preUpdatePost[0].score);
    });
    it('decreases score after downvoting', async () => {
      const user = await createDummyUser();
      const otherUser = await createDummyUser();
      const yesterday = new Date().getTime()-(1*24*60*60*1000)
      const post = await createDummyPost(user, {postedAt: new Date(yesterday)})
      const preUpdatePost = await Posts.find({_id: post._id}).fetch();
      await performVoteServer({
      context: createAnonymousContext({ forumType: "LessWrong" }), documentId: post._id, voteType: 'smallDownvote', collection: Posts, user: otherUser, skipRateLimits: false })
      const updatedPost = await Posts.find({_id: post._id}).fetch();

      (updatedPost[0].score as any).should.be.below(preUpdatePost[0].score);
    });
    it('cancels upvote if downvoted after previous upvote', async () => {
      const user = await createDummyUser();
      const otherUser = await createDummyUser();
      const yesterday = new Date().getTime()-(1*24*60*60*1000)
      const post = await createDummyPost(user, {postedAt: new Date(yesterday)})
      const preUpdatePost = await Posts.find({_id: post._id}).fetch();
      await performVoteServer({
      context: createAnonymousContext({ forumType: "LessWrong" }), documentId: post._id, voteType: 'smallUpvote', collection: Posts, user: otherUser, skipRateLimits: false })
      await performVoteServer({
      context: createAnonymousContext({ forumType: "LessWrong" }), documentId: post._id, voteType: 'smallDownvote', collection: Posts, user: otherUser, skipRateLimits: false })
      const updatedPost = await Posts.find({_id: post._id}).fetch();
      await waitUntilPgQueriesFinished();

      (updatedPost[0].score as any).should.be.below(preUpdatePost[0].score);
      (updatedPost[0].baseScore as any).should.be.equal(0);
    });
    it('cancels downvote if upvoted after previous upvote', async () => {
      const user = await createDummyUser();
      const otherUser = await createDummyUser();
      const yesterday = new Date().getTime()-(1*24*60*60*1000)
      const post = await createDummyPost(user, {postedAt: new Date(yesterday)})
      const preUpdatePost = await Posts.find({_id: post._id}).fetch();
      await performVoteServer({
      context: createAnonymousContext({ forumType: "LessWrong" }), documentId: post._id, voteType: 'smallDownvote', collection: Posts, user: otherUser, skipRateLimits: false })
      await performVoteServer({
      context: createAnonymousContext({ forumType: "LessWrong" }), documentId: post._id, voteType: 'smallUpvote', collection: Posts, user: otherUser, skipRateLimits: false })
      const updatedPost = await Posts.find({_id: post._id}).fetch();

      (updatedPost[0].score as any).should.be.above(preUpdatePost[0].score);
      (updatedPost[0].baseScore as any).should.be.equal(2);
    });
    describe('twoAxis agreement voting', () => {
      it('increases agreement score after upvoting', async () => {
        const user = await createDummyUser();
        const otherUser = await createDummyUser();
        const yesterday = new Date().getTime()-(1*24*60*60*1000)
        const post = await createDummyPost(user, {postedAt: new Date(yesterday), votingSystem: 'twoAxis'})
        const comment = await createDummyComment(user, {postId: post._id})
        const preUpdateComment = await Comments.find({_id: comment._id}).fetch();
        await performVoteServer({
        context: createAnonymousContext({ forumType: "LessWrong" }), documentId: comment._id, voteType: 'neutral', extendedVote: { agreement: 'smallUpvote'}, collection: Comments, user: otherUser, skipRateLimits: false })
        await waitUntilPgQueriesFinished();
        const updatedComment = await Comments.find({_id: comment._id}).fetch();
  
        (updatedComment[0].extendedScore.agreement as any).should.be.above(preUpdateComment[0].extendedScore.agreement);
        (updatedComment[0].baseScore as any).should.be.equal(preUpdateComment[0].baseScore) // confirm it doesn't alter regular overall votes
      });
      it('decreases agreement score after downvoting', async () => {
        const user = await createDummyUser();
        const otherUser = await createDummyUser();
        const yesterday = new Date().getTime()-(1*24*60*60*1000)
        const post = await createDummyPost(user, {postedAt: new Date(yesterday), votingSystem: 'twoAxis'})
        const comment = await createDummyComment(user, {postId: post._id})
        const preUpdateComment = await Comments.find({_id: comment._id}).fetch();
        await performVoteServer({
        context: createAnonymousContext({ forumType: "LessWrong" }), documentId: comment._id, voteType: 'neutral', extendedVote: { agreement: 'smallDownvote'}, collection: Comments, user: otherUser, skipRateLimits: false })
        const updatedComment = await Comments.find({_id: comment._id}).fetch();
  
        (updatedComment[0].extendedScore.agreement as any).should.be.below(preUpdateComment[0].extendedScore.agreement);
        (updatedComment[0].baseScore as any).should.be.equal(preUpdateComment[0].baseScore)
      });
      it('cancels upvote if downvoted after previous upvote', async () => {
        const user = await createDummyUser();
        const otherUser = await createDummyUser();
        const yesterday = new Date().getTime()-(1*24*60*60*1000)
        const post = await createDummyPost(user, {postedAt: new Date(yesterday), votingSystem: 'twoAxis'})
        const comment = await createDummyComment(user, {postId: post._id})
        const preUpdateComment = await Comments.find({_id: comment._id}).fetch();
        await performVoteServer({
        context: createAnonymousContext({ forumType: "LessWrong" }), documentId: comment._id, voteType: 'neutral', extendedVote: { agreement: 'smallUpvote'}, collection: Comments, user: otherUser, skipRateLimits: false })
        await performVoteServer({
        context: createAnonymousContext({ forumType: "LessWrong" }), documentId: comment._id, voteType: 'neutral', extendedVote: { agreement: 'smallDownvote'}, collection: Comments, user: otherUser, skipRateLimits: false })
        const updatedComment = await Comments.find({_id: comment._id}).fetch();
        await waitUntilPgQueriesFinished();

        (updatedComment[0].extendedScore.agreement as any).should.be.below(preUpdateComment[0].extendedScore.agreement);
        (updatedComment[0].baseScore as any).should.be.equal(preUpdateComment[0].baseScore)
      });
      it('cancels downvote if upvoted after previous upvote', async () => {
        const user = await createDummyUser();
        const otherUser = await createDummyUser();
        const yesterday = new Date().getTime()-(1*24*60*60*1000)
        const post = await createDummyPost(user, {postedAt: new Date(yesterday), votingSystem: 'twoAxis'})
        const comment = await createDummyComment(user, {postId: post._id})
        const preUpdateComment = await Comments.find({_id: comment._id}).fetch();
        await performVoteServer({
        context: createAnonymousContext({ forumType: "LessWrong" }), documentId: comment._id, voteType: 'neutral', extendedVote: { agreement: 'smallDownvote'}, collection: Comments, user: otherUser, skipRateLimits: false })
        await performVoteServer({
        context: createAnonymousContext({ forumType: "LessWrong" }), documentId: comment._id, voteType: 'neutral', extendedVote: { agreement: 'smallUpvote'}, collection: Comments, user: otherUser, skipRateLimits: false })
        const updatedComment = await Comments.find({_id: comment._id}).fetch();

        (updatedComment[0].extendedScore.agreement as any).should.be.above(preUpdateComment[0].extendedScore.agreement);
        (updatedComment[0].baseScore as any).should.be.equal(preUpdateComment[0].baseScore)
      });
    });
    it('gives karma to author and co-authors', async () => {
      const author = await createDummyUser();
      const coauthor = await createDummyUser();
      const voter = await createDummyUser();
      const yesterday = new Date().getTime() - (1 * 24 * 60 * 60 * 1000);
      const post = await createDummyPost(author, {
        postedAt: new Date(yesterday),
        coauthorUserIds: [coauthor._id],
      });

      expect(author.karma).toBe(0);
      expect(coauthor.karma).toBe(0);

      await performVoteServer({
      context: createAnonymousContext({ forumType: "LessWrong" }), documentId: post._id, voteType: 'smallUpvote', collection: Posts, user: voter, skipRateLimits: false });
      await waitUntilPgQueriesFinished();

      const updatedAuthor = (await Users.find({_id: author._id}).fetch())[0];
      const updatedCoauthor = (await Users.find({_id: coauthor._id}).fetch())[0];
      (updatedAuthor.karma as any).should.be.equal(1);
      (updatedCoauthor.karma as any).should.be.equal(1);
    });
    it('cancelling an old vote after a new co-author is added doesn\'t affect their karma', async () => {
      const author = await createDummyUser({ karma: 0 });
      const coauthor = await createDummyUser({ karma: 0 });
      const voter = await createDummyUser();
      const yesterday = new Date().getTime() - (1 * 24 * 60 * 60 * 1000);
      const post = await createDummyPost(author, {
        postedAt: new Date(yesterday),
      });

      await performVoteServer({
      context: createAnonymousContext({ forumType: "LessWrong" }), documentId: post._id, voteType: 'smallUpvote', collection: Posts, user: voter, skipRateLimits: false });
      await waitUntilPgQueriesFinished();

      let updatedAuthor = (await Users.find({_id: author._id}).fetch())[0];
      let updatedCoauthor = (await Users.find({_id: coauthor._id}).fetch())[0];
      expect(updatedAuthor.karma).toBe(1);
      expect(updatedCoauthor.karma).toBe(0);

      await updatePost({
        data: {
          coauthorUserIds: [coauthor._id],
        },
        selector: { _id: post._id }
      }, createAnonymousContext());

      await performVoteServer({
      context: createAnonymousContext({ forumType: "LessWrong" }), documentId: post._id, voteType: 'smallUpvote', collection: Posts, user: voter, skipRateLimits: false });
      await waitUntilPgQueriesFinished();

      updatedAuthor = (await Users.find({_id: author._id}).fetch())[0];
      updatedCoauthor = (await Users.find({_id: coauthor._id}).fetch())[0];
      expect(updatedAuthor.karma).toBe(0);
      expect(updatedCoauthor.karma).toBe(0);
    });
  })
  describe('checkRateLimit', () => {
    it('limits votes on posts', async () => {
      const voter = await createDummyUser();
      const author = await createDummyUser();
      const post = await createDummyPost(author);
      const maxVotesPerHour = 100;
      await createManyDummyVotes(maxVotesPerHour, voter);
      await expect(async () => {
        await performVoteServer({
          context: createAnonymousContext({ forumType: "LessWrong" }), documentId: post._id, voteType: 'smallUpvote', collection: Posts, user: voter, skipRateLimits: false });
      }).rejects.toThrow("Voting rate limit exceeded: too many votes in one hour");
    });
    it("self-votes don't count towards rate limit", async () => {
      const voter = await createDummyUser();
      const post = await createDummyPost(voter);
      const maxVotesPerHour = 100;
      await createManyDummyVotes(maxVotesPerHour, voter);
      await performVoteServer({
        context: createAnonymousContext({ forumType: "LessWrong" }), documentId: post._id, voteType: 'smallUpvote', collection: Posts, user: voter, skipRateLimits: false });
    });
  })
  describe('getKarmaChanges', () => {
    it('includes authored posts in the selected date range', async () => {
      const postedAt = new Date(Date.now() - 30000);

      const poster = await createDummyUser();
      const voter = await createDummyUser();
      const post = await createDummyPost(poster, {createdAt: postedAt});

      await performVoteServer({
        context: createAnonymousContext({ forumType: "LessWrong" }),
        document: post,
        voteType: "smallUpvote",
        collection: Posts,
        user: voter,
        skipRateLimits: false,
      });

      const karmaChanges = await getKarmaChanges({
        user: poster,
        startDate: new Date(Date.now() - 10000),
        endDate: new Date(Date.now() + 10000),
        context: createAnonymousContext(),
      });

      (karmaChanges.totalChange as any).should.equal(1);
      karmaChanges.posts.length.should.equal(1);
      const resultPost = omitBy(karmaChanges.posts[0], isNil);
      resultPost.should.deep.equal({
        _id: post._id,
        postId: post._id,
        collectionName: "Posts",
        addedReacts: [],
        scoreChange: 1,
        title: post.title,
        slug: slugify(post.title),
      });
    });
    it('includes co-authored posts in the selected date range', async () => {
      const postedAt = new Date(Date.now() - 30000);

      const author = await createDummyUser();
      const coauthor = await createDummyUser();
      const voter = await createDummyUser();
      const post = await createDummyPost(author, {
        createdAt: postedAt,
        coauthorUserIds: [coauthor._id],
      });

      await performVoteServer({
        context: createAnonymousContext({ forumType: "LessWrong" }),
        document: post,
        voteType: "smallUpvote",
        collection: Posts,
        user: voter,
        skipRateLimits: false,
      });

      const karmaChanges = await getKarmaChanges({
        user: coauthor,
        startDate: new Date(Date.now() - 10000),
        endDate: new Date(Date.now() + 10000),
        context: createAnonymousContext(),
      });

      (karmaChanges.totalChange as any).should.equal(1);
      karmaChanges.posts.length.should.equal(1);
      const resultPost = omitBy(karmaChanges.posts[0], isNil);
      resultPost.should.deep.equal({
        _id: post._id,
        postId: post._id,
        collectionName: "Posts",
        addedReacts: [],
        scoreChange: 1,
        title: post.title,
        slug: slugify(post.title),
      });
    });
    it('does not include posts outside the selected date range', async () => {
      const postedAt = new Date(Date.now() - 30000);

      const poster = await createDummyUser();
      const voter = await createDummyUser();
      const post = await createDummyPost(poster, {createdAt: postedAt});

      await performVoteServer({
        context: createAnonymousContext({ forumType: "LessWrong" }),
        document: post,
        voteType: "smallUpvote",
        collection: Posts,
        user: voter,
        skipRateLimits: false,
      });

      await sleep(5);

      const karmaChanges = await getKarmaChanges({
        user: poster,
        startDate: new Date(Date.now() - 1),
        endDate: new Date(Date.now() + 10000),
        context: createAnonymousContext(),
      });

      (karmaChanges.totalChange as any).should.equal(0);
      karmaChanges.posts.length.should.equal(0);
    });
    it('includes comments in the selected date range', async () => {
      const postedAt = new Date(Date.now() - 30000);

      const poster = await createDummyUser();
      const voter = await createDummyUser();
      const post = await createDummyPost(poster, {createdAt: postedAt});
      const comment = await createDummyComment(poster, {postId: post._id});

      await performVoteServer({
        context: createAnonymousContext({ forumType: "LessWrong" }),
        document: comment,
        voteType: "smallUpvote",
        collection: Comments,
        user: voter,
        skipRateLimits: false,
      });

      const karmaChanges = await getKarmaChanges({
        user: poster,
        startDate: new Date(Date.now() - 10000),
        endDate: new Date(Date.now() + 10000),
        context: createAnonymousContext(),
      });

      (karmaChanges.totalChange as any).should.equal(1);
      karmaChanges.comments.length.should.equal(1);
      const resultComment = omitBy(karmaChanges.comments[0], isNil);
      resultComment.should.deep.equal({
        _id: comment._id,
        commentId: comment._id,
        collectionName: "Comments",
        addedReacts: [],
        scoreChange: 1,
        postId: post._id,
        postTitle: post.title,
        postSlug: slugify(post.title),
        tagCommentType: "DISCUSSION",
        description: "This is a test comment",
      });
    });
    it('only includes AF content in AF karma changes', async () => {
      const poster = await createDummyUser();
      const voter = await createDummyUser({ groups: ['alignmentVoters'], afKarma: 1 });
      const afPost = await createDummyPost(poster, { af: true });
      const nonAfPost = await createDummyPost(poster);

      for (const post of [afPost, nonAfPost]) {
        await performVoteServer({
          context: createAnonymousContext({ forumType: "LessWrong" }),
          document: post,
          voteType: "smallUpvote",
          collection: Posts,
          user: voter,
          skipRateLimits: false,
        });
      }

      const karmaChanges = await getKarmaChanges({
        user: poster,
        startDate: new Date(Date.now() - 10000),
        endDate: new Date(Date.now() + 10000),
        af: true,
        context: createAnonymousContext(),
      });

      expect(karmaChanges.posts.map(({ _id }) => _id)).toEqual([afPost._id]);
      expect(karmaChanges.totalChange).toBe(1);
    });
  });
  describe('getKarmaChangeDateRange', () => {
    it('computes daily update times correctly', async () => {
      const updateAt5AMSettings = {
        updateFrequency: "daily",
        timeOfDayGMT: 5,
      };
      
      (getKarmaChangeDateRange({
        settings: updateAt5AMSettings,
        now: new Date("1980-03-03T08:00:00Z"),
        lastOpened: new Date("1980-03-03T06:00:00Z"),
      }) as any).should.deep.equal({
        start: new Date("1980-03-02T05:00:00Z"),
        end: new Date("1980-03-03T05:00:00Z"),
      });
      
      (getKarmaChangeDateRange({
        settings: updateAt5AMSettings,
        now: new Date("1980-03-03T03:00:00Z"),
        lastOpened: new Date("1980-03-03T02:00:00Z"),
      }) as any).should.deep.equal({
        start: new Date("1980-03-01T05:00:00Z"),
        end: new Date("1980-03-02T05:00:00Z"),
      });
      
      (getKarmaChangeDateRange({
        settings: updateAt5AMSettings,
        now: new Date("1980-03-03T08:00:00Z"),
        lastOpened: new Date("1980-02-02T08:00:00Z"),
      }) as any).should.deep.equal({
        start: new Date("1980-02-02T08:00:00Z"),
        end: new Date("1980-03-03T05:00:00Z"),
      });
    });
    it('ignores a last-opened date in the future', async () => {
      const updateAt5AMSettings = {
        updateFrequency: "daily",
        timeOfDayGMT: 5,
      };
      const range = getKarmaChangeDateRange({
        settings: updateAt5AMSettings,
        now: new Date("1980-03-03T08:00:00Z"),
        lastOpened: new Date("1980-03-10T05:00:00Z"),
        lastBatchStart: new Date("1980-02-25T05:00:00Z"),
      });
      range!.should.deep.equal({
        start: new Date("1980-03-02T05:00:00Z"),
        end: new Date("1980-03-03T05:00:00Z"),
      });
    });
    it('computes weekly update times correctly', async () => {
      const updateSaturdayAt5AMSettings = {
        updateFrequency: "weekly",
        timeOfDayGMT: 5,
        dayOfWeekGMT: "Saturday",
      };
      (getKarmaChangeDateRange({
        settings: updateSaturdayAt5AMSettings,
        now: new Date("1980-05-03T08:00:00Z"), //Saturday
        lastOpened: new Date("1980-05-03T06:00:00Z"),
      }) as any).should.deep.equal({
        start: new Date("1980-04-26T05:00:00Z"),
        end: new Date("1980-05-03T05:00:00Z"),
      });
      (getKarmaChangeDateRange({
        settings: updateSaturdayAt5AMSettings,
        now: new Date("1980-05-07T08:00:00Z"), //Wednesday
        lastOpened: new Date("1980-05-07T06:00:00Z"),
      }) as any).should.deep.equal({
        start: new Date("1980-04-26T05:00:00Z"),
        end: new Date("1980-05-03T05:00:00Z"),
      })
    });
  });
})
