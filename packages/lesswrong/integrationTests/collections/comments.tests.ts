import "../integrationTestSetup";
import chai from 'chai';
import { runQuery } from '../../server/vulcan-lib/query';
import {
  createDummyUser,
  createDummyPost,
  createDummyComment,
  userUpdateFieldFails,
  userUpdateFieldSucceeds,
  catchGraphQLErrors,
  assertIsPermissionsFlavoredError,
  withNoLogs,
  createDummyUserRateLimit,
} from '../utils';
import moment from 'moment';
import { Comments } from "../../server/collections/comments/collection";
import { runSqlQuery } from "../../server/sql/sqlClient";

const { assert } = chai;

function createCommentQuery(postId: string) {
  return `
    mutation {
      createComment(
        data: {
          contents: { originalContents: { type: "markdown", data: "test" } }
          postId: "${postId}"
        }
      ){
        data {
          contents {
            markdown
          }
        }
      }
    }
  `;
}

describe('createComment – ', function() {
  it('should return data if a user is provided', async function() {
    const user = await createDummyUser()
    const post = await createDummyPost()
    const response = runQuery(createCommentQuery(post._id), {}, {currentUser: user})
    const expectedOutput = { data: { createComment: { data : {contents: {markdown: "test" } } } } }
    return (response as any).should.eventually.deep.equal(expectedOutput);
  });
  
  it('should fail if the user is banned', async function () {
    const user = await createDummyUser()
    const post = await createDummyPost()
    await withNoLogs(async () => {
      const queryPromise = runQuery(
        createCommentQuery(post._id),
        {},
        {currentUser: {...user, banned: moment().add(1, 'year').toDate()}}
      )
      await (queryPromise as any).should.be.rejected
    });
  })
});
describe('updateComment – ', () => {
  let graphQLerrors = catchGraphQLErrors(beforeEach, afterEach);
  it("fails when user updates another user's body", async () => {
    const user = await createDummyUser()
    const otherUser = await createDummyUser()
    const post = await createDummyPost()
    const comment = await createDummyComment(otherUser, {postId: post._id})
    await userUpdateFieldFails(
      { 
        user:user, 
        document:comment, 
        fieldName:'contents', 
        collectionType: 'Comment', 
        newValue: {originalContents: {type: "markdown", data: "stuff"}},
        fragment: `
          contents {
            originalContents {
              type
              data
            }
          }
        `
      }
    )
    assertIsPermissionsFlavoredError(graphQLerrors.getErrors());
  });
  it("fails when alignmentForum user updates another user's title", async () => {
    const user = await createDummyUser({groups: ['alignmentForum']})
    const otherUser = await createDummyUser()
    const post = await createDummyPost()
    const comment = await createDummyComment(otherUser, {postId: post._id})
    await userUpdateFieldFails({
      user,
      document: comment,
      fieldName: 'title',
      collectionType: 'Comment',
      newValue: "New title",
    })
    assertIsPermissionsFlavoredError(graphQLerrors.getErrors());
  });
  it("succeeds when user updates their own body", async () => {
    const user = await createDummyUser()
    const post = await createDummyPost()
    const comment = await createDummyComment(user, {postId: post._id})
    await userUpdateFieldSucceeds(
      { 
        user:user, 
        document:comment, 
        fieldName:'contents', 
        collectionType: 'Comment', 
        newValue: {originalContents: {type: "markdown", data: "stuff"}},
        fragment: `
          contents {
            originalContents {
              type
              data
            }
          }
        `
      }
    )
  });
});

describe('attempts to read hideKarma comment', () => {
  const query = `
    query ($id: String) {
      comment(input: {selector: {_id: $id}}) {
        result {
          _id
          hideKarma
          baseScore
        }
      }
    }
  `

  it('regular user cannot find hidden karma', async () => {
    const user = await createDummyUser()
    const post = await createDummyPost(null, {hideCommentKarma: true})
    const comment = await createDummyComment(null, {postId: post._id})

    const result = await runQuery(query, {id: comment._id}, {currentUser: user})
    const receivedComment = result?.data?.comment?.result
    if (!receivedComment) {
      assert.fail('Expected query to return comment')
      return
    }
    receivedComment._id.should.equal(comment._id)
    receivedComment.hideKarma.should.equal(true)
    const baseScoreMissing = receivedComment.baseScore === null || receivedComment.baseScore === undefined;
    (baseScoreMissing as any).should.equal(true);
  })

  it('regular user can find karma for normal posts', async () => {
    const user = await createDummyUser()
    const post = await createDummyPost(null)
    const comment = await createDummyComment(null, {postId: post._id})

    const result = await runQuery(query, {id: comment._id}, {currentUser: user})
    const receivedComment = result?.data?.comment?.result
    if (!receivedComment) {
      assert.fail('Expected query to return comment')
      return
    }
    receivedComment._id.should.equal(comment._id)
    receivedComment.hideKarma.should.equal(false)
    receivedComment.baseScore.should.equal(1)
  })

  it('admin user can find hidden karma', async () => {
    const user = await createDummyUser({isAdmin: true})
    const post = await createDummyPost(null, {hideCommentKarma: true})
    const comment = await createDummyComment(null, {postId: post._id})

    const result = await runQuery(query, {id: comment._id}, {currentUser: user})
    const receivedComment = result?.data?.comment?.result
    if (!receivedComment) {
      assert.fail('Expected query to return comment')
      return
    }
    receivedComment._id.should.equal(comment._id)
    receivedComment.hideKarma.should.equal(true)
    receivedComment.baseScore.should.equal(1)
  })
})

describe('moderator-applied user comment rate limit', () => {
  let graphQLerrors = catchGraphQLErrors(beforeEach, afterEach);
  it('should prevent rate-limited user from commenting and throw an error', async () => {
    const postAuthorUser = await createDummyUser({isAdmin: true})
    const rateLimitedUser = await createDummyUser()
    const post = await createDummyPost(postAuthorUser)

    const comment = await createDummyComment(rateLimitedUser, {postId: post._id})
    await Comments.rawUpdateOne(comment._id, {$set: {postedAt: moment().subtract(1, 'hour').toDate()}}); // (can't set postedAt in createDummyComment)

    await createDummyUserRateLimit(rateLimitedUser, {
      type: 'allComments',
      intervalUnit: 'days',
      intervalLength: 1,
      actionsPerInterval: 1,
      endedAt: moment().add(1, 'day').toDate(),
      schemaVersion: 1,
    } as unknown as CreateUserRateLimitDataInput)

    function createCommentQuery(postId: string) {
      return `
        mutation {
          createComment(
            data: {
              contents: { originalContents: { type: "markdown", data: "test" } }
              postId: "${postId}"
            }
          ){
            data {
              contents {
                markdown
              }
            }
          }
        }
      `;
    }

    const result = runQuery(createCommentQuery(post._id), {}, {currentUser: rateLimitedUser})
    await (result as any).should.be.rejected;

    graphQLerrors.getErrors()[0][0].message.startsWith("Rate limit: You cannot comment for 1d").should.equal(true)
  })
})
describe('Comment contents – ', () => {
  function commentContentsQuery(commentId: string) {
    return `
      query {
        comment(selector: {_id: "${commentId}"}) {
          result {
            contents {
              originalContents {
                type
                data
              }
            }
          }
        }
      }
    `;
  }

  it("loads originalContents from the comment's revision when the copy on the comment is null", async () => {
    const user = await createDummyUser()
    const post = await createDummyPost()
    const comment = await createDummyComment(user, {postId: post._id})
    await runSqlQuery(`
      UPDATE "Comments" SET contents = JSONB_SET(contents, '{originalContents}', 'null'::JSONB) WHERE _id = $1
    `, [comment._id])

    const response = await runQuery(commentContentsQuery(comment._id), {}, {currentUser: user})
    expect(response.data?.comment?.result?.contents?.originalContents).toEqual({type: "markdown", data: "This is a test comment"})
  });

  it("loads originalContents from the comment's revision, not from an outdated copy on the comment", async () => {
    const user = await createDummyUser()
    const post = await createDummyPost()
    const comment = await createDummyComment(user, {postId: post._id})
    await Comments.rawUpdateOne({_id: comment._id}, {$set: {"contents.originalContents": {type: "markdown", data: "outdated"}}})

    const response = await runQuery(commentContentsQuery(comment._id), {}, {currentUser: user})
    expect(response.data?.comment?.result?.contents?.originalContents).toEqual({type: "markdown", data: "This is a test comment"})
  });

  it("falls back to the copy on the comment when there's no revision", async () => {
    const user = await createDummyUser()
    const post = await createDummyPost()
    const comment = await createDummyComment(user, {postId: post._id})
    await Comments.rawUpdateOne({_id: comment._id}, {$set: {
      contents_latest: null,
      "contents.originalContents": {type: "markdown", data: "legacy"},
    }})

    const response = await runQuery(commentContentsQuery(comment._id), {}, {currentUser: user})
    expect(response.data?.comment?.result?.contents?.originalContents).toEqual({type: "markdown", data: "legacy"})
  });
})
