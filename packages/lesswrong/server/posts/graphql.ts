/*

GraphQL config

*/

import gql from 'graphql-tag';

export const extraPostResolversGraphQLTypeDefs = gql`
  extend type Mutation {
    increasePostViewCount(postId: String): Float
  }
`

export const extraPostResolversGraphQLMutations = {
  // TODO: Delete this file after January 2027. Nothing has sent this mutation since December 2026 except
  // tabs that were already open.
  increasePostViewCount(root: void, {postId}: {postId: string}, context: ResolverContext) {
    //return context.Posts.rawUpdateOne({_id: postId}, { $inc: { viewCount: 1 }});
  }
}
