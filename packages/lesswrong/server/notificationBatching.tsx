import type { ForumTypeString } from "@/lib/instanceSettings";
import React from 'react';
import { Notifications } from '../server/collections/notifications/collection';
import { userIsAdmin } from '../lib/vulcan-users/permissions';
import { getUserEmail } from "../lib/collections/users/helpers";
import Users from '@/server/collections/users/collection';
import { computeContextFromUser } from './vulcan-lib/apollo-server/context';
import gql from 'graphql-tag';
import { PostsEmail } from './emailComponents/PostsEmail';
import { EmailContextType } from './emailComponents/emailContext';
import toDictionary from '@/lib/utils/toDictionary';
import { getNotificationTypeByName, getNotificationTypes } from '@/lib/notificationTypes';
import type { NotificationChannel } from '@/lib/collections/users/notificationFieldHelpers';
import groupBy from 'lodash/groupBy';
import partition from 'lodash/partition';
import { EventDebouncer } from './debouncer';
import { backgroundTask } from './utils/backgroundTask';
import { getSiteUrlFromHeaders } from './utils/getSiteUrl';

// string (notification type name) => Debouncer
export const notificationDebouncers = toDictionary(getNotificationTypes(),
  notificationTypeName => notificationTypeName,
  notificationTypeName => {
    return new EventDebouncer({
      name: `notification_${notificationTypeName}`,
      defaultTiming: {
        type: "delayed",
        delayMinutes: 15,
      },
      callback: ({ userId, notificationType }: {userId: string, notificationType: string, channel: NotificationChannel}, notificationIds: Array<string>, forumType) => {
        backgroundTask(sendNotificationBatch({userId, notificationIds, notificationType, forumType}));
      }
    });
  }
);

const combineNotificationGroup = async (notifications: DbNotification[]) => {
  const keptNotification = notifications[notifications.length - 1];
  const supersededNotificationIds = notifications.slice(0, -1).map(n => n._id);
  await Notifications.rawUpdateOne(
    { _id: keptNotification._id },
    { $set: {
      extraData: {
        ...keptNotification.extraData,
        batchedExtraData: notifications.map(n => n.extraData),
      },
    } },
  );
  await Notifications.rawUpdateMany(
    { _id: {$in: supersededNotificationIds} },
    { $set: { deleted: true } },
  );
}

const combineOnsiteNotificationsByDocument = async (onsiteNotifications: DbNotification[]) => {
  const groupsToCombine = Object.values(groupBy(onsiteNotifications, n => n.documentId))
    .filter(group => group.length > 1);
  await Promise.all(groupsToCombine.map(combineNotificationGroup));
}

/**
 * Given a list of notifications (by ID) which had their sending delayed by
 * batching, send them. This could involve sending emails, or adding a
 * notification to the bell icon on-site, or both. In order to make the bell
 * icon notification count trigger, we reset `createdAt` on the notification,
 * so that it counts as newly created and is newer than the last notification
 * check.
 *
 * Precondition: All notifications in a batch share a notification type
 */
const sendNotificationBatch = async ({userId, notificationIds, notificationType, forumType}: {userId: string, notificationIds: Array<string>, notificationType: string, forumType: ForumTypeString}) => {
  const { wrapAndSendEmail } = await import('./emails/renderEmail');
  if (!notificationIds || !notificationIds.length)
    throw new Error("Missing or invalid argument: notificationIds (must be a nonempty array)");
  
  const user = await Users.findOne({_id: userId});
  if (!user) throw new Error(`Missing user: ID ${userId}`);
  const now = new Date();

  // Fetched before createdAt is reset below, because the original createdAt
  // is the only record of the order in which the notifications arrived
  const notifications = await Notifications.find(
    { _id: {$in: notificationIds}, deleted: false },
    { sort: {createdAt: 1} },
  ).fetch();
  const [notificationsToEmail, onsiteNotifications] = partition(notifications, n => n.emailed);

  if (getNotificationTypeByName(notificationType).canCombineOnsite) {
    await combineOnsiteNotificationsByDocument(onsiteNotifications);
  }

  await Notifications.rawUpdateMany(
    { _id: {$in: notificationIds} },
    {
      $set: {
        waitingForBatch: false,
        createdAt: now,
      }
    },
    { multi: true }
  );

  const context = await computeContextFromUser({ user, isSSR: false, forumType });
  if (notificationsToEmail.length) {
    const emails = await notificationBatchToEmails({
      user,
      notificationType,
      notifications: notificationsToEmail,
      context
    });
    
    for (let email of emails) {
      await wrapAndSendEmail(email);
    }
  }
}

const notificationBatchToEmails = async ({user, notificationType, notifications, context}: {
  user: DbUser,
  notificationType: string,
  notifications: Array<DbNotification>,
  context: ResolverContext,
}) => {
  const { getNotificationTypeByNameServer } = await import('./notificationTypesServer');
  const notificationTypeRenderer = getNotificationTypeByNameServer(notificationType);
  
  // Each call to emailSubject or emailBody takes a list of notifications.
  // If we can combine the emails this will be all the notifications in the batch, if we can't combine the emails, this will be a list containing a single notification.
  const groupedNotifications = notificationTypeRenderer.canCombineEmails ? [notifications] : notifications.map((notification) => [notification])

  const shouldSkip = await Promise.all(groupedNotifications.map(async notifications => notificationTypeRenderer.skip({ user, notifications })));
  return await Promise.all(
    groupedNotifications
      .filter((_, idx) => !shouldSkip[idx])
      .map(async (notifications: DbNotification[]) => ({
        user,
        forumType: context.forumType,
        to: getUserEmail(user),
        from: notificationTypeRenderer.from?.(context),
        subject: await notificationTypeRenderer.emailSubject({ user, notifications, context }),
        body: async (emailContext: EmailContextType) => await notificationTypeRenderer.emailBody({ user, notifications, emailContext }),

      }))
  );
}


export const graphqlQueries = {
  async EmailPreview(root: void, {notificationIds, postId}: {notificationIds?: Array<string>, postId?: string}, context: ResolverContext) {
    const { wrapAndRenderEmail } = await import('./emails/renderEmail');
    const { currentUser, Posts } = context;
    if (!currentUser || !userIsAdmin(currentUser)) {
      throw new Error("This debug feature is only available to admin accounts");
    }
    if (!notificationIds?.length && !postId) {
      return [];
    }
    if (notificationIds?.length && postId) {
      throw new Error("Please only specify notificationIds or postId in the query")
    }

    const userEmail = getUserEmail(currentUser);
    if (!userEmail) {
      throw new Error("User has no email address");
    }
    const mathImageSiteUrl = getSiteUrlFromHeaders(context.headers, context.forumType);
    
    if (notificationIds?.length) {
      const notifications = await Notifications.find(
        { _id: {$in: notificationIds} }
      ).fetch();

      // Assume they are all of the same type
      const notificationType = notifications[0].type;

      const emails = await notificationBatchToEmails({
        user: currentUser,
        notificationType,
        notifications,
        context
      });
      const renderedEmails = await Promise.all(emails.map(async email => await wrapAndRenderEmail({ ...email, to: email.to ?? userEmail, mathImageSiteUrl })));
      return renderedEmails;
    } else if (postId) {
      const post = await Posts.findOne(postId)
      if (!post) {
        return [];
      }
      const renderedEmail = await wrapAndRenderEmail({
        forumType: context.forumType,
        user: currentUser,
        subject: post.title,
        body: (emailContext: EmailContextType) => <PostsEmail postIds={[post._id]} reason='you have the "Email me new posts in Curated" option enabled' emailContext={emailContext} />,
        to: userEmail,
        mathImageSiteUrl,
      })
      return [renderedEmail];
    } else {
      return [];
    }
  }
};

export const graphqlTypeDefs = gql`
  type EmailPreview {
    to: String
    subject: String!
    html: String
    text: String
  }
  extend type Query {
    EmailPreview(notificationIds: [String], postId: String): [EmailPreview]
  }
`;
