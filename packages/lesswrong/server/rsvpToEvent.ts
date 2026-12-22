import { createNotification } from './notificationCallbacksHelpers';
import { accessFilterSingle } from '../lib/utils/schemaUtils';
import sortBy from 'lodash/sortBy';
import partition from 'lodash/partition';
import gql from 'graphql-tag';
import { createAnonymousContext } from "@/server/vulcan-lib/createContexts";
import { updatePost } from './collections/posts/mutations';
import { userCanCancelRsvp, type RSVPType } from '@/lib/collections/posts/helpers';

const responseSortOrder = {
  yes: 1,
  maybe: 2,
  no: 3
}

type ValidResponse = keyof typeof responseSortOrder;
const isValidResponse = (response: string): response is ValidResponse => {
  return Object.prototype.hasOwnProperty.call(responseSortOrder, response);
}

const sortRsvps = (rsvps: RSVPType[]) => sortBy(rsvps, [
  rsvp => Object.prototype.hasOwnProperty.call(responseSortOrder, rsvp.response) ? responseSortOrder[rsvp.response] : 0,
  rsvp => new Date(rsvp.createdAt).getTime(),
]);

function addRsvp(rsvps: RSVPType[], newRsvp: RSVPType): RSVPType[] {
  const { name, email } = newRsvp;
  if (email && rsvps.some(r => r.email === email && r.name === name)) {
    return [...rsvps.filter(r => (r.email !== email || r.name !== name)), newRsvp];
  }
  if (rsvps.some(r => r.name === name && !r.email)) {
    return [...rsvps.filter(r => (r.name !== name || r.email)), newRsvp];
  }
  return [...rsvps, newRsvp];
}

export const rsvpToEventsTypeDefs = gql`
  input RSVPInput {
    name: String!
    email: String
    nonPublic: Boolean
    response: String!
    userId: String
    createdAt: Date!
  }
  extend type Mutation {
    RSVPToEvent(postId: String, name: String, email: String, private: Boolean, response: String): Post
    CancelRSVPToEvent(postId: String, name: String, userId: String): Post
    RestoreRSVPToEvent(postId: String!, rsvp: RSVPInput!): Post
  }
`

export const rsvpToEventsMutations = {
  async RSVPToEvent(root: void, {postId, name, email, nonPublic, response}: {postId: string, name: string, email: string, nonPublic: boolean, response: string}, context: ResolverContext) {
    const { currentUser } = context;

    if (!isValidResponse(response)) {
      throw new Error('Error submitting RSVP: Invalid response');
    }

    // The generated db type expects null, not undefined, for an absent value
    const userId = currentUser?._id ?? null;

    const post = await context.loaders.Posts.load(postId);
    const newRSVP = {name, email, nonPublic, response, userId, createdAt: new Date()}

    if (!post.isEvent) {
      throw new Error('Post is not an event');
    }

    const updatedPost = await updatePost({
      data: {
        // This creates a race condition where two users could sign up at the
        // same time, and only one would be rsvped, but this should be rare,
        // and the user will immediately not see their name and try again
        rsvps: sortRsvps(addRsvp(post.rsvps ?? [], newRSVP))
      },
      selector: { _id: postId }
    }, createAnonymousContext({ forumType: context.forumType }));

    await createNotification({userId: post.userId, notificationType: "newRSVP", documentType: "post", documentId: post._id, context})
    return await accessFilterSingle(currentUser, 'Posts', updatedPost, context);
},
// TODO: An RSVP is identified only by its name and userId, so cancelling one also cancels any other RSVP that shares both (eg two logged-out RSVPs with the same name). We decided to merge this anyway because this feature isn't used much and overall seemed low priority, but if we ever put more time into the event system we should redo the architecture here.
async CancelRSVPToEvent(root: void, {postId, name, userId}: {postId: string, name: string, userId?: string|null}, context: ResolverContext) {
    const { currentUser } = context;
    const post = await context.loaders.Posts.load(postId);

    const [cancelledRsvps, remainingRsvps] = partition(
      post.rsvps ?? [],
      rsvp => rsvp.name === name && (rsvp.userId ?? null) === (userId ?? null)
    );
    if (!cancelledRsvps.length) {
      throw new Error("There is no matching RSVP to cancel on this event")
    }
    if (!cancelledRsvps.every(rsvp => userCanCancelRsvp(currentUser, post, rsvp))) {
      throw new Error("user does not have permission to remove rsvps of this userId")
    }

    const updatedPost = await updatePost({
      data: {
        // maybe analagous race condition? See RSVPToEvent comments- Ray
        rsvps: sortRsvps(remainingRsvps)
      },
      selector: { _id: postId }
    }, createAnonymousContext({ forumType: context.forumType }));

    if (currentUser?._id !== post.userId) {
      await createNotification({userId: post.userId, notificationType: "cancelledRSVP", documentType: "post", documentId: post._id, context})
    }
    return accessFilterSingle(currentUser, 'Posts', updatedPost, context);
  },
  async RestoreRSVPToEvent(root: void, {postId, rsvp}: {postId: string, rsvp: RSVPInput}, context: ResolverContext) {
    const { currentUser } = context;
    const { name, response, createdAt } = rsvp;
    const post = await context.loaders.Posts.load(postId);

    if (!isValidResponse(response)) {
      throw new Error('Error restoring RSVP: Invalid response');
    }
    if (!post.isEvent) {
      throw new Error('Post is not an event');
    }

    const restoredRsvp = {
      name,
      email: rsvp.email ?? "",
      nonPublic: rsvp.nonPublic ?? false,
      response,
      userId: rsvp.userId ?? null,
      createdAt,
    };
    if (!userCanCancelRsvp(currentUser, post, restoredRsvp)) {
      throw new Error("user does not have permission to restore rsvps of this userId")
    }

    const updatedPost = await updatePost({
      data: {
        rsvps: sortRsvps(addRsvp(post.rsvps ?? [], restoredRsvp))
      },
      selector: { _id: postId }
    }, createAnonymousContext({ forumType: context.forumType }));

    return accessFilterSingle(currentUser, 'Posts', updatedPost, context);
  }
}
