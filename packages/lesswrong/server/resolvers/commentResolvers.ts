import { encodeIntlError} from '../../lib/vulcan-lib/utils';
import { userCanModerateComment } from "../../lib/collections/users/helpers";
import { accessFilterMultiple, accessFilterSingle } from '../../lib/utils/schemaUtils';
import CommentsRepo from '../repos/CommentsRepo';
import { createPaginatedResolver } from './paginatedResolver';
import { filterNonnull } from '../../lib/utils/typeGuardUtils';
import gql from 'graphql-tag';
import { updateComment } from '../collections/comments/mutations';
import { getEmbeddingsFromApi } from '../voyage/client';
import { userIsAdmin } from '@/lib/vulcan-users/permissions';
import { maxDocumentsPerRequestSetting } from '@/lib/instanceSettings';
import { viewTermsToQuery } from '@/lib/utils/viewUtils';
import { CommentsViews } from '@/lib/collections/comments/views';
import { loadByIds } from '@/lib/loaders';
import difference from 'lodash/difference';

const { Query: commentsWithReactsQuery, typeDefs: commentsWithReactsTypeDefs } = createPaginatedResolver({
  name: "CommentsWithReacts",
  graphQLType: "Comment",
  callback: async (context: ResolverContext, limit: number): Promise<DbComment[]> => {
    const commentsRepo = new CommentsRepo()
    const commentsWithReacts = await commentsRepo.getCommentsWithReacts(limit);
    return filterNonnull(commentsWithReacts);
  }
})

const { Query: popularCommentsQuery, typeDefs: popularCommentsTypeDefs } = createPaginatedResolver({
  name: "PopularComments",
  graphQLType: "Comment",
  callback: async (
    context: ResolverContext,
    limit: number,
  ): Promise<DbComment[]> => {
    const recencyFactor = 175_000;
    return context.repos.comments.getPopularComments({limit, recencyFactor, forumType: context.forumType});
  },
  cacheMaxAgeMs: 300000, // 5 mins
});

export const graphqlMutations = {
  async moderateComment(root: void, { commentId, deleted, deletedPublic, deletedReason}: {
    commentId: string, deleted: boolean, deletedPublic: boolean, deletedReason: string
  }, context: ResolverContext) {
    const {currentUser} = context;
    const comment = await context.Comments.findOne(commentId)
    if (!comment) throw new Error("Invalid commentId");
    const post = comment.postId ? await context.Posts.findOne(comment.postId) : null;
    const tag = comment.tagId ? await context.Tags.findOne(comment.tagId) : null;
    
    if (currentUser && userCanModerateComment(currentUser, post, tag, comment).canModerate)
    {
      let set: Record<string,any> = {deleted: deleted}
      if (deleted) {
        if(deletedPublic !== undefined) {
          set.deletedPublic = deletedPublic;
        }
        set.deletedDate = comment.deletedDate || new Date();
        if(deletedReason !== undefined) {
          set.deletedReason = deletedReason;
        }
        set.deletedByUserId = currentUser._id;
      } else { //When you undo delete, reset all delete-related fields
        set.deletedPublic = false;
        set.deletedDate = null;
        set.deletedReason = "";
        set.deletedByUserId = null;
      }
      
      const updatedComment = await updateComment({
        data: set,
        selector: { _id: commentId },
      }, context);
      return await accessFilterSingle(context.currentUser, 'Comments', updatedComment, context);
    } else {
      throw new Error(encodeIntlError({id: `app.user_cannot_moderate_post`}));
    }
  }
}

export const graphqlQueries = {
  ...commentsWithReactsQuery,
  ...popularCommentsQuery,
  async CommentsWithAncestors(root: void, { commentIds }: { commentIds: string[] }, context: ResolverContext) {
    const { Comments, repos, currentUser } = context;

    const maxComments = maxDocumentsPerRequestSetting.get(context);
    if (commentIds.length > maxComments) {
      throw new Error(`Cannot load the ancestors of more than ${maxComments} comments`);
    }

    const commentAndAncestorIds = await repos.comments.getCommentIdsWithAncestors(commentIds);
    const ancestorIds = difference(commentAndAncestorIds, commentIds);
    const { selector, options } = await viewTermsToQuery(CommentsViews, { view: "default", commentIds: ancestorIds, limit: maxComments }, undefined, context);
    const [comments, ancestors] = await Promise.all([
      loadByIds(context, "Comments", commentIds),
      Comments.find(selector, options).fetch(),
    ]);
    return await accessFilterMultiple(currentUser, 'Comments', [...filterNonnull(comments), ...ancestors], context);
  },
  async CommentEmbeddingSearch(root: void, args: { query: string, scoreBias: number | null }, context: ResolverContext) {
    const { repos, currentUser } = context;

    if (!userIsAdmin(currentUser)) {
      throw new Error('You must be an admin to search comments by embedding');
    }

    const { query, scoreBias } = args;
    // TODO: figure out what we want to do about caching or long-term storage of "search query" embeddings
    const { embeddings } = await getEmbeddingsFromApi(query, 'query');

    const comments = await repos.commentEmbeddings.searchCommentsByEmbedding(embeddings, { scoreBias: scoreBias ?? 0 });
    return await accessFilterMultiple(context.currentUser, 'Comments', comments, context);
  },
  async CommentEmbeddingSimilaritySearch(root: void, args: { commentId: string, scoreBias: number | null }, context: ResolverContext) {
    const { CommentEmbeddings, repos, currentUser } = context;

    if (!userIsAdmin(currentUser)) {
      throw new Error('You must be an admin to search comments by embedding');
    }

    const { commentId, scoreBias } = args;
    
    // Get the comment's embeddings from the database
    const commentEmbedding = await CommentEmbeddings.findOne({ commentId });
    if (!commentEmbedding || !commentEmbedding.embeddings) {
      throw new Error(`No embedding found for comment ${commentId}`);
    }

    const comments = await repos.commentEmbeddings.searchCommentsByEmbedding(commentEmbedding.embeddings, { scoreBias: scoreBias ?? 0 });
    return await accessFilterMultiple(context.currentUser, 'Comments', comments, context);
  }
}

export const graphqlTypeDefs = gql`
  extend type Query {
    """
    The given comments, as long as the current user can access them, and the
    comments above them in their threads. The ones above are only there for
    context, so any that lists of comments leave out (eg rejected ones, or on AF,
    ones that aren't on AF) are left out here too.
    """
    CommentsWithAncestors(commentIds: [String!]!): [Comment!]!
    CommentEmbeddingSearch(query: String!, scoreBias: Float): [Comment!]!
    CommentEmbeddingSimilaritySearch(commentId: String!, scoreBias: Float): [Comment!]!
  }
  extend type Mutation {
    moderateComment(commentId: String, deleted: Boolean, deletedPublic: Boolean, deletedReason: String): Comment
  }
  ${commentsWithReactsTypeDefs}
  ${popularCommentsTypeDefs}
`

