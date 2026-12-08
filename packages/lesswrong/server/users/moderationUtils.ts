import moment from "moment";
import { getAdminTeamAccount } from "@/server/utils/adminTeamAccount";
import { appendToSunshineNotes } from "@/server/users/sunshineNotes";
import { updateUser } from "@/server/collections/users/mutations";
import { createModeratorAction } from "@/server/collections/moderatorActions/mutations";
import { computeContextFromUser } from "@/server/vulcan-lib/apollo-server/context";
import { postStatuses } from "@/lib/collections/posts/constants";
import Reports from "@/server/collections/reports/collection";
import Sequences from "@/server/collections/sequences/collection";
import { getCollection } from "@/server/collections/allCollections";
import { syncDocumentWithLatestRevision } from "../editor/utils";
import { updateTag } from "../collections/tags/mutations";
import { updatePost } from "../collections/posts/mutations";
import { updateComment } from "../collections/comments/mutations";
import { updateReport } from "../collections/reports/mutations";
import { updateSequence } from "../collections/sequences/mutations";
import { updateNotification } from "../collections/notifications/mutations";
import { hardDeleteRevisions } from "../collections/revisions/mutations";


async function deleteUserTagsAndRevisions(user: DbUser, deletingUser: DbUser, context: ResolverContext) {
  const { Tags, Revisions } = context;
  const tags = await Tags.find({userId: user._id}).fetch()
  // eslint-disable-next-line no-console
  console.info("Deleting tags: ", tags)
  for (let tag of tags) {
    if (!tag.deleted) {
      try {
        await updateTag({ data: {deleted: true}, selector: { _id: tag._id } }, context)
      } catch(err) {
        // eslint-disable-next-line no-console
        console.error("Failed to delete tag")
        // eslint-disable-next-line no-console
        console.error(err)
      }
    }
  }
  
  const tagRevisions = await Revisions.find({userId: user._id, collectionName: 'Tags'}).fetch()
  // eslint-disable-next-line no-console
  console.info("Deleting tag revisions: ", tagRevisions)
  await hardDeleteRevisions(tagRevisions.map((revision) => revision._id), context)
  // Revert revision documents
  for (let revision of tagRevisions) {
    if (!revision.collectionName) {
      continue;
    }
    const collection = getCollection(revision.collectionName);
    const document = await collection.findOne({_id: revision.documentId})
    if (document && revision.fieldName) {
      await syncDocumentWithLatestRevision(
        collection,
        document,
        revision.fieldName,
        context
      )
    }
  }
}

export async function userDeleteContent(user: DbUser, deletingUser: DbUser, context: ResolverContext, deleteTags=true) {
  const { Posts, Comments, Notifications } = context;
  //eslint-disable-next-line no-console
  console.log("Deleting all content of user: ", user)
  const posts = await Posts.find({userId: user._id}).fetch();
  //eslint-disable-next-line no-console
  console.info("Deleting posts: ", posts);
  for (let post of posts) {
    if (post.status !== postStatuses.STATUS_DELETED) {
      await updatePost({ data: {status: postStatuses.STATUS_DELETED}, selector: { _id: post._id } }, context)
    }

    const notifications = await Notifications.find({documentId: post._id}).fetch();
    //eslint-disable-next-line no-console
    console.info(`Deleting notifications for post ${post._id}: `, notifications);
    for (let notification of notifications) {
      await updateNotification({ data: { deleted: true }, selector: { _id: notification._id } }, context);
    }

    const reports = await Reports.find({postId: post._id}).fetch();
    //eslint-disable-next-line no-console
    console.info(`Deleting reports for post ${post._id}: `, reports);
    for (let report of reports) {
      await updateReport({ data: {closedAt: new Date()}, selector: { _id: report._id } }, context)
    }
  }

  const comments = await Comments.find({userId: user._id}).fetch();
  //eslint-disable-next-line no-console
  console.info("Deleting comments: ", comments);
  for (let comment of comments) {
    if (!comment.deleted) {
      try {
        await updateComment({ data: {deleted: true, deletedDate: new Date()}, selector: { _id: comment._id } }, context)
      } catch(err) {
        //eslint-disable-next-line no-console
        console.error("Failed to delete comment")
        //eslint-disable-next-line no-console
        console.error(err)
      }
    }

    const notifications = await Notifications.find({documentId: comment._id}).fetch();
    //eslint-disable-next-line no-console
    console.info(`Deleting notifications for comment ${comment._id}: `, notifications);
    for (let notification of notifications) {
      await updateNotification({ data: { deleted: true }, selector: { _id: notification._id } }, context);
    }

    const reports = await Reports.find({commentId: comment._id}).fetch();
    //eslint-disable-next-line no-console
    console.info(`Deleting reports for comment ${comment._id}: `, reports);
    for (let report of reports) {
      await updateReport({ data: {closedAt: new Date()}, selector: { _id: report._id } }, context)
    }
  }
  
  const sequences = await Sequences.find({userId: user._id}).fetch();
  //eslint-disable-next-line no-console
  console.info("Deleting sequences: ", sequences);
  for (let sequence of sequences) {
    await updateSequence({ data: {isDeleted: true}, selector: { _id: sequence._id } }, context)
  }

  const flaggedUserReports = await Reports.find({reportedUserId: user._id, closedAt: {$exists: false}}).fetch();
  //eslint-disable-next-line no-console
  console.info(`Auto-closing reports for user ${user._id} due to user deletion: `, flaggedUserReports);
  for (let report of flaggedUserReports) {
    await updateReport({
      data: {
        closedAt: new Date(),
      },
      selector: { _id: report._id }
    }, context)
  }
  
  if (deleteTags) {
    await deleteUserTagsAndRevisions(user, deletingUser, context)
  }

  //eslint-disable-next-line no-console
  console.info("Deleted n posts and m comments: ", posts.length, comments.length);
}

export async function purgeSpamUser(
  user: DbUser,
  sunshineNote: string,
  moderatorActionType: ModeratorActionType,
  context: ResolverContext,
) {
  const adminTeamAccount = await getAdminTeamAccount(context);
  if (!adminTeamAccount) throw new Error("Spam purging requires an admin team account");
  const adminContext = computeContextFromUser({ user: adminTeamAccount, isSSR: false, forumType: context.forumType });

  await updateUser({
    selector: { _id: user._id },
    data: {
      sunshineFlagged: false,
      reviewedByUserId: adminTeamAccount._id,
      reviewedAt: new Date(),
      needsReview: false,
      nullifyVotes: true,
      deleteContent: true,
      banned: moment().add(1000, "years").toDate(),
    },
  }, adminContext);
  await appendToSunshineNotes({
    moderatedUserId: user._id,
    adminName: adminTeamAccount.displayName,
    text: sunshineNote,
    context: adminContext,
  });

  await createModeratorAction({ data: { userId: user._id, type: moderatorActionType } }, adminContext);
}
