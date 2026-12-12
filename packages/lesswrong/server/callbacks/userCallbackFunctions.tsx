import type { ForumTypeString } from '@/lib/instanceSettings';
import React from "react";
import Users from "@/server/collections/users/collection";
import { isAnyTest } from "@/lib/executionEnvironment";
import { forumTitleSetting, recombeeEnabledSetting, siteThemeSetting } from '@/lib/instanceSettings';
import { encodeIntlError, getSiteUrl } from "@/lib/vulcan-lib/utils";
import { ConfirmEmailBody } from "../osai/ConfirmEmailBody";
import { userIsAdminOrMod, userOwns } from "@/lib/vulcan-users/permissions";
import { userFindOneByEmail } from "../commonQueries";
import { changesAllowedSetting, forumTeamUserId, sinceDaysAgoSetting, welcomeEmailPostId } from "../databaseSettings";
import { EventDebouncer } from "../debouncer";
import { wrapAndSendEmail } from "../emails/renderEmail";
import { fetchFragmentSingle } from "../fetchFragment";
import { UpdateCallbackProperties } from "../mutationCallbacks";
import { bellNotifyEmailVerificationRequired } from "../notificationCallbacks";
import { recombeeApi } from "../recombee/client";
import ElasticClient from "../search/elastic/ElasticClient";
import ElasticExporter from "../search/elastic/ElasticExporter";
import { hasType3ApiAccess, regenerateAllType3AudioForUser } from "../type3";
import { editableUserProfileFields, simpleUserProfileFields } from "../userProfileUpdates";
import { userDeleteContent } from "../users/moderationUtils";
import { getAdminTeamAccount } from "../utils/adminTeamAccount";
import { nullifyVotesForUser } from '../nullifyVotesForUser';
import { triggerReviewAndMaybeAutoPurgeProfileSpam } from "../profileSpamClassifier/autoPurge";
import isEqual from "lodash/isEqual";
import { FieldChanges } from "@/server/collections/fieldChanges/collection";
import { createConversation } from "../collections/conversations/mutations";
import { createMessage } from "../collections/messages/mutations";
import { computeContextFromUser } from "@/server/vulcan-lib/apollo-server/context";
import { createAnonymousContext } from "@/server/vulcan-lib/createContexts";
import { updatePost } from "../collections/posts/mutations";
import { updateComment } from "../collections/comments/mutations";
import { createUser, updateUser } from "../collections/users/mutations";
import { EmailContentItemBody } from "../emailComponents/EmailContentItemBody";
import { PostsHTML } from "@/lib/collections/posts/fragments";
import { emailTokenTypesByName } from "../emails/emailTokens";
import { backgroundTask } from "../utils/backgroundTask";
import { persistentDisplayedModeratorActions, reviewTriggerModeratorActions } from "@/lib/collections/moderatorActions/constants";
import { updateModeratorAction } from "../collections/moderatorActions/mutations";
import { invalidateLoginTokensFor } from "../vulcan-lib/apollo-server/authentication";
import { isUserSelectableVoice } from "../narration/narrationVoices";
import { validateNamePronunciation } from "../narration/namePronunciation";

async function sendWelcomeMessageTo(userId: string, forumType: ForumTypeString) {
  const context = createAnonymousContext({ forumType });
  const postId = welcomeEmailPostId.get(context);
  if (!postId || !postId.length) {
    // eslint-disable-next-line no-console
    console.log("Not sending welcome email, welcomeEmailPostId setting is not configured");
    return;
  }
  const welcomePost = await fetchFragmentSingle({
    context,
    collectionName: "Posts",
    fragmentDoc: PostsHTML,
    selector: {_id: postId},
    currentUser: null,
  });
  if (!welcomePost) {
    // eslint-disable-next-line no-console
    console.error(`Not sending welcome email, welcomeEmailPostId of ${postId} does not match any post`);
    return;
  }
  
  const user = await Users.findOne(userId);
  if (!user) throw new Error(`Could not find ${userId}`);
  
  // try to use forumTeamUserId as the sender,
  // and default to the admin account if not found
  const adminUserId = forumTeamUserId.get(context)
  let adminsAccount = adminUserId ? await Users.findOne({_id: adminUserId}) : null
  if (!adminsAccount) {
    adminsAccount = await getAdminTeamAccount(context)
    if (!adminsAccount) {
      throw new Error("Could not find admin account")
    }
  }
  
  const subjectLine = welcomePost.title;
  const welcomeMessageBody = welcomePost.contents?.html ?? "";
  
  const conversationData = {
    participantIds: [user._id, adminsAccount._id],
    title: subjectLine,
  }

  const adminAccountContext = computeContextFromUser({ user: adminsAccount, isSSR: context.isSSR, forumType: context.forumType });
  const conversation = await createConversation({ data: conversationData }, adminAccountContext);
  
  const messageDocument: CreateMessageDataInput = {
    userId: adminsAccount._id,
    contents: {
      originalContents: {
        type: "html",
        data: welcomeMessageBody,
      }
    },
    conversationId: conversation._id,
    noEmail: true,
  };

  await createMessage({ data: messageDocument }, adminAccountContext);
  
  await wrapAndSendEmail({
    forumType,
    user,
    subject: subjectLine,
    body: (emailContext) => <EmailContentItemBody dangerouslySetInnerHTML={{ __html: welcomeMessageBody }}/>
  })
}

export const welcomeMessageDelayer = new EventDebouncer({
  name: "welcomeMessageDelay",
  
  // Delay is by default 5 minutes between when you create an account, and
  // when we send the welcome email. The theory is that users creating new
  // accounts are often doing so because they're about to write a comment or
  // something, and derailing them with a bunch of stuff to read at that
  // particular moment could be bad.
  defaultTiming: {type: "delayed", delayMinutes: 5},
  
  callback: (userId: string, events, forumType) => {
    backgroundTask(sendWelcomeMessageTo(userId, forumType));
  },
});

async function sendVerificationEmail(user: DbUser, forumType: ForumTypeString) {
  const verifyEmailLink = await emailTokenTypesByName.verifyEmail.generateLink(user._id, forumType);
  if (siteThemeSetting.get(forumType) === 'osai') {
    await wrapAndSendEmail({
      forumType,
      user,
      force: true,
      subject: "Confirm your email",
      body: () => <ConfirmEmailBody confirmUrl={verifyEmailLink} siteUrl={getSiteUrl(forumType)} />,
    });
    return;
  }
  await wrapAndSendEmail({
    forumType,
    user,
    force: true,
    subject: `Verify your ${forumTitleSetting.get(forumType)} email`,
    body: (emailContext) => <div>
      <p>
        Click here to verify your {forumTitleSetting.get(emailContext.resolverContext)} email
      </p>
      <p>
        <a href={verifyEmailLink}>
          {verifyEmailLink}
        </a>
      </p>
    </div>
  });
}

const utils = {
  enforceDisplayNameRateLimit: async ({userToUpdate, currentUser}: {userToUpdate: DbUser, currentUser: DbUser}, context: ResolverContext) => {
    if (userIsAdminOrMod(currentUser)) return;
  
    if (!userOwns(currentUser, userToUpdate)) {
      throw new Error(`You do not have permission to update this user`)
    }
  
    const sinceDaysAgo = sinceDaysAgoSetting.get(context);
    const MS_PER_DAY = 24*60*60*1000;
    const sinceDate = new Date(new Date().getTime() - (sinceDaysAgo*MS_PER_DAY))
    const changesAllowed = changesAllowedSetting.get(context);
  
    // Count username changes in the relevant timeframe
    const nameChangeCount = await FieldChanges.find({
      documentId: userToUpdate._id,
      fieldName: "displayName",
      userId: userToUpdate._id, // Only count changes the user made themself (ie, not changes by admins)
      createdAt: {$gt: sinceDate},
    }).count();
    
    // If `usernameUnset` changed, that means one of the changes was setting
    // your displayName for the first time, which doesn't count towards the limit
    const changesThatWereSettingForTheFirstTime = await FieldChanges.find({
      documentId: userToUpdate._id,
      fieldName: "usernameUnset",
      createdAt: {$gt: sinceDate},
      newValue: "false",
    }).count();
  
    if (nameChangeCount - changesThatWereSettingForTheFirstTime >= changesAllowed) {
      const times = changesAllowed === 1 ? 'time' : 'times';
      throw new Error(`You can only change your display name ${changesAllowed} ${times} every ${sinceDaysAgo} days. Please contact support if you would like to change it again`);
    }
  },

  getAlignmentForumAccount: async (context: ResolverContext) => {
    const { Users } = context;

    let account = await Users.findOne({username: "AI Alignment Forum"});
    if (!account) {
      const userData = {
        username: "AI Alignment Forum",
        displayName: "AI Alignment Forum",
        email: "aialignmentforum@lesswrong.com",
      }
      const response = await createUser({ data: userData }, context);
      account = response
    }
    return account;
  },

  isAlignmentForumMember: (user: DbUser|null) => {
    return user?.groups?.includes('alignmentForum')
  },

  sendVerificationEmailConditional: async (user: DbUser, forumType: ForumTypeString) => {
    if (!isAnyTest) {
      backgroundTask(sendVerificationEmail(user, forumType));
      await bellNotifyEmailVerificationRequired(user, createAnonymousContext({ forumType }));
    }
  },
};

/* NEW SYNC */
export async function makeFirstUserAdminAndApproved(user: CreateUserDataInput, context: ResolverContext) {
  const { Users } = context;

  if (isAnyTest) return user;
  const realUsersCount = await Users.find({}).count();
  if (realUsersCount === 0) {
    user.reviewedByUserId = "firstAccount"; //HACK
    
    // Add the first user to the Sunshine Regiment
    if (!user.groups) user.groups = [];
    user.groups.push("sunshineRegiment");

    if (typeof user.isAdmin === 'undefined') {
      user.isAdmin = true;
    }
  }
  return user;
}

/* CREATE ASYNC */
export function createRecombeeUser({ document }: {document: DbUser}, forumType: ForumTypeString) {
  if (!recombeeEnabledSetting.get(forumType)) return;

  // Skip users without email addresses because that means they're imported
  if (!document.email)
    return;

  backgroundTask(recombeeApi.createUser(document, forumType)
    // eslint-disable-next-line no-console
    .catch(e => console.log('Error when sending created user to recombee', { e }))
  );
}

/* NEW ASYNC */
export async function subscribeOnSignup(user: DbUser, forumType: ForumTypeString) {
  // Skip email confirmation if no email address is attached to the account.
  // An email address is required when signing up normally, but might not exist
  // for users created by data import, eg importing Arbital
  if (!user.email)
    return;

  await utils.sendVerificationEmailConditional(user, forumType);
}

export async function sendWelcomingPM(user: Pick<DbUser, '_id'>, context: ResolverContext) {
  await welcomeMessageDelayer.recordEvent({
    key: user._id,
    // LW wants people to see the site intro before posting.
    timing: context.forumType === 'LessWrong' ? {type: "none"} : undefined,
  });
}

/* UPDATE VALIDATE */
export async function changeDisplayNameRateLimit({ oldDocument, newDocument, currentUser, context }: UpdateCallbackProperties<"Users">) {
  if (oldDocument.displayName !== newDocument.displayName) {
    await utils.enforceDisplayNameRateLimit({ userToUpdate: oldDocument, currentUser: currentUser! }, context);
  }
}

export function validateNarrationSettings({ oldDocument, newDocument }: UpdateCallbackProperties<"Users">) {
  const { narrationVoiceId, narrationNamePronunciation } = newDocument;
  if (narrationVoiceId && narrationVoiceId !== oldDocument.narrationVoiceId && !isUserSelectableVoice(narrationVoiceId)) {
    throw new Error("That narration voice isn't available");
  }
  if (narrationNamePronunciation !== oldDocument.narrationNamePronunciation) {
    validateNamePronunciation(narrationNamePronunciation);
  }
}

/* UPDATE BEFORE */

export async function updateDisplayName(data: UpdateUserDataInput, { oldDocument, newDocument, context }: UpdateCallbackProperties<"Users">) {
  const { Posts } = context;

  if (data.displayName !== undefined && data.displayName !== oldDocument.displayName) {
    if (!data.displayName) {
      throw new Error("You must enter a display name");
    }
    if (await Users.findOne({displayName: data.displayName})) {
      throw new Error("This display name is already taken");
    }

  }
  return data;
}

/* EDIT SYNC */
export function maybeSendVerificationEmail(modifier: MongoModifier, user: DbUser, forumType: ForumTypeString) {
  const { $set: { whenConfirmationEmailSent } } = modifier;
  if (!whenConfirmationEmailSent) {
    return;
  }

  const lastSent = user.whenConfirmationEmailSent;

  if (!lastSent || (lastSent.getTime() !== whenConfirmationEmailSent.getTime())) {
    backgroundTask(utils.sendVerificationEmailConditional(user, forumType));
  }
}

export function clearKarmaChangeBatchOnSettingsChange(modifier: MongoModifier, user: DbUser) {
  const updatedKarmaChangeNotifierSettings = modifier.$set?.karmaChangeNotifierSettings;
  if (updatedKarmaChangeNotifierSettings) {
    const lastSettings = user.karmaChangeNotifierSettings;
    if (!lastSettings.updateFrequency || (updatedKarmaChangeNotifierSettings.updateFrequency !== lastSettings.updateFrequency)) {
      modifier.$set.karmaChangeLastOpened = null;
      modifier.$set.karmaChangeBatchStart = null;
    }
  }
  return modifier;
}

export async function usersEditCheckEmail(modifier: MongoModifier, user: DbUser, forumType: ForumTypeString) {
  // if email is being modified, update user.emails too
  if (modifier.$set && modifier.$set.email && modifier.$set.email !== user.email) {
    const newEmail = modifier.$set.email;

    // check for existing emails and throw error if necessary
    const userWithSameEmail = await userFindOneByEmail(newEmail);
    if (userWithSameEmail && userWithSameEmail._id !== user._id) {
      throw new Error(encodeIntlError({id:'users.email_already_taken', value: newEmail}));
    }

    // if user.emails exists, change it too
    if (!!user.emails && user.emails.length) {
      if (user.emails[0].address !== newEmail) {
        user.emails[0].address = newEmail;
        user.emails[0].verified = false;
        modifier.$set.emails = user.emails;
        await utils.sendVerificationEmailConditional(user, forumType)
      }
    } else {
      modifier.$set.emails = [{address: newEmail, verified: false}];
      await utils.sendVerificationEmailConditional(user, forumType)
    }
  }
  return modifier;
}

export function syncProfileUpdatedAt(modifier: MongoModifier, user: DbUser) {
  for (const field of simpleUserProfileFields) {
    if (
      (field in modifier.$set && !isEqual(modifier.$set[field], user[field])) ||
      (field in modifier.$unset && (user[field] !== null && user[field] !== undefined))
    ) {
      modifier.$set.profileUpdatedAt = new Date();
      return modifier;
    }
  }
  for (const field of editableUserProfileFields) {
    if (field in modifier.$set && modifier.$set[field]?.html !== user[field]?.html) {
      modifier.$set.profileUpdatedAt = new Date();
      return modifier;
    }
  }
  return modifier;
}

/* UPDATE ASYNC */
export function updateUserMayTriggerReview({newDocument, data, context, oldDocument}: UpdateCallbackProperties<"Users">) {
  const reviewTriggerFields = ['biography', 'mapLocation', 'mapMarkerText', 'profileImageId'] as const;

  const updatedField = reviewTriggerFields.find(field => {
    if (!(field in data)) return false;

    const fieldValue = data[field];
    const oldFieldValue = oldDocument[field];

    if (isEqual(fieldValue, oldFieldValue)) return false;

    // Don't trigger review if the profileImageId is removed.
    if (field === 'profileImageId') {
      return !!fieldValue;
    }

    // A map pin's location and public description are reviewed together. In
    // particular, a description-only edit can contain the spam we're looking
    // for even when the selected location is unchanged.
    if (field === 'mapLocation' || field === 'mapMarkerText') {
      return true;
    }

    // Biography is an editable field and I don't want to trigger review if the value
    // is updated to an empty string.
    if (field === 'biography') {
      return !!fieldValue?.originalContents?.data;
    }
  });

  if (updatedField) {
    const reviewTrigger = updatedField === 'mapMarkerText' ? 'mapLocation' : updatedField;
    backgroundTask(triggerReviewAndMaybeAutoPurgeProfileSpam(newDocument._id, reviewTrigger, context));
  }
}

// Runs whenever an update sets these flags, not only when they change, so that
// re-purging a user also removes votes and content from after the first purge.
export async function userEditDeleteContentCallbacksAsync({ data, newDocument, currentUser, context }: UpdateCallbackProperties<"Users">) {
  if (data.nullifyVotes) {
    await nullifyVotesForUser(newDocument, context.forumType);
  }
  if (data.deleteContent && currentUser) {
    backgroundTask(userDeleteContent(newDocument, currentUser, context));
  }
}

export async function approveUnreviewedSubmissions(userId: string, context: ResolverContext) {
  const { Comments, Posts } = context;

  // For each non-rejected post by this author which has the authorIsUnreviewed
  // flag set, clear the flag so it's visible. For non-draft posts, also update
  // postedAt to now so they appear in the right place in the latest posts list.
  // Drafts keep their original postedAt since it will be set when they're undrafted.
  const unreviewedPosts = await Posts.find({userId, authorIsUnreviewed: true, rejected: {$ne: true}}).fetch();
  for (let post of unreviewedPosts) {
    const data: UpdatePostDataInput = { authorIsUnreviewed: false };
    if (!post.draft) {
      data.postedAt = new Date();
    }
    await updatePost({
      data,
      selector: { _id: post._id }
    }, context);
  }
  
  // For each comment by this author which has the authorIsUnreviewed flag set, clear the authorIsUnreviewed flag.
  // This only matters if the hideUnreviewedAuthorComments setting is active -
  // in that case, we want to trigger the relevant comment notifications once the author is reviewed.
  const unreviewedComments = await Comments.find({userId, authorIsUnreviewed: true}).fetch();
  for (let comment of unreviewedComments) {
    await updateComment({
      data: { authorIsUnreviewed: false },
      selector: { _id: comment._id }
    }, context);
  }
}

export async function approveUnreviewedSubmissionsOnApproval(newUser: DbUser, oldUser: DbUser, context: ResolverContext) {
  // Purging a user also sets reviewedByUserId, but their content is about to be
  // deleted, so don't approve it. (Approving it here would also race with the
  // background deletion in userDeleteContent, which can leave denormalized
  // comment counts too high.)
  if (newUser.reviewedByUserId && !oldUser.reviewedByUserId && !newUser.deleteContent) {
    await approveUnreviewedSubmissions(newUser._id, context);
  }
}

export async function handleSetShortformPost(newUser: DbUser, oldUser: DbUser, context: ResolverContext) {
  const { Posts } = context;
  
  if (newUser.shortformFeedId !== oldUser.shortformFeedId)
  {
    const post = await Posts.findOne({_id: newUser.shortformFeedId});
    if (!post)
      throw new Error("Invalid post ID for shortform");
    if (post.userId !== newUser._id)
      throw new Error("Post can only be an author's short-form post if they are the post's author");
    if (post.draft)
      throw new Error("Draft post cannot be a user's short-form post");
    // @ts-ignore -- this should be something with post.status; post.deleted doesn't exist
    if (post.deleted)
      throw new Error("Deleted post cannot be a user's short-form post");
    
    // In theory, we should check here whether the user already had a short-form
    // post which is getting un-set, and clear the short-form flag from it. But
    // in the long run we won't need to do this, because creation of short-form
    // posts will be automatic-only, and as admins we can just not click the
    // set-as-shortform button on posts for users that already have a shortform.
    // So, don't bother checking for an old post in the shortformFeedId field.
    
    // Mark the post as shortform
    await updatePost({ data: { shortform: true }, selector: { _id: post._id } }, createAnonymousContext({ forumType: context.forumType }));
  }
}

export async function updatingPostAudio(newUser: DbUser, oldUser: DbUser, forumType: ForumTypeString) {
  if (!hasType3ApiAccess(forumType)) {
    return;
  }
  const deletedChanged = newUser.deleted !== oldUser.deleted;
  const nameChanged = newUser.displayName !== oldUser.displayName;
  if (nameChanged || deletedChanged) {
    await regenerateAllType3AudioForUser(newUser._id, forumType);
  }
}

export async function userEditChangeDisplayNameCallbacksAsync(user: DbUser, oldUser: DbUser, context: ResolverContext) {
  // if the user is setting up their profile and their username changes from that form,
  // we don't want this action to count toward their one username change
  const isSettingUsername = oldUser.usernameUnset && !user.usernameUnset
  if (user.displayName !== oldUser.displayName && !isSettingUsername) {
    await updateUser({ data: {previousDisplayName: oldUser.displayName}, selector: { _id: user._id } }, context);
  }
}

export function userEditBannedCallbacksAsync(user: DbUser, oldUser: DbUser, context: ResolverContext) {
  const currentBanDate = user.banned
  const previousBanDate = oldUser.banned
  const now = new Date()
  const updatedUserIsBanned = !!(currentBanDate && new Date(currentBanDate) > now)
  const previousUserWasBanned = !!(previousBanDate && new Date(previousBanDate) > now)
  
  if (updatedUserIsBanned && !previousUserWasBanned) {
    backgroundTask(invalidateLoginTokensFor(user._id));
  }
}

export async function newAlignmentUserSendPMAsync(newUser: DbUser, oldUser: DbUser, context: ResolverContext) {
  const { Conversations, Messages } = context;
  
  if (utils.isAlignmentForumMember(newUser) && !utils.isAlignmentForumMember(oldUser)) {
    const lwAccount = await utils.getAlignmentForumAccount(context);
    if (!lwAccount) throw Error("Unable to find the lwAccount to send the new alignment user message")
    const conversationData = {
      participantIds: [newUser._id, lwAccount._id],
      title: `Welcome to the AI Alignment Forum!`
    }

    const lwAccountContext = computeContextFromUser({ user: lwAccount, isSSR: context.isSSR, forumType: context.forumType });
    const conversation = await createConversation({ data: conversationData }, lwAccountContext);

    let firstMessageContent =
        `<div>
            <p>You've been approved for posting on https://alignment-forum.com.</p>
            <p>You can now:</p>
            <ul>
              <li> Create alignment posts</li>
              <li> Suggest other posts for the Alignment Forum</li>
              <li> Move comments to the AI Alignment Forum</li>
            </ul>
        </div>`

    const firstMessageData: CreateMessageDataInput = {
      userId: lwAccount._id,
      contents: {
        originalContents: {
          type: "html",
          data: firstMessageContent
        }
      },
      conversationId: conversation._id
    };

    backgroundTask(createMessage({ data: firstMessageData }, lwAccountContext));
  }
}

export async function newAlignmentUserMoveShortform(newUser: DbUser, oldUser: DbUser, context: ResolverContext) {
  const { Posts } = context;
  if (utils.isAlignmentForumMember(newUser) && !utils.isAlignmentForumMember(oldUser)) {
    if (newUser.shortformFeedId) {
      await updatePost({ data: {
        af: true
      }, selector: { _id: newUser.shortformFeedId } }, createAnonymousContext({ forumType: context.forumType }))
    }
  }
}

export async function closeReviewTriggerModeratorActionsOnReview(newUser: DbUser, oldUser: DbUser, context: ResolverContext) {
  if (!newUser.needsReview && oldUser.needsReview) {
    const { ModeratorActions } = context;
    const autoCloseableModeratorActionTypes = [...reviewTriggerModeratorActions].filter(type => !persistentDisplayedModeratorActions.has(type));

    const moderatorActions = await ModeratorActions.find({
      userId: newUser._id,
      type: { $in: autoCloseableModeratorActionTypes },
      $or: [{ endedAt: null }, { endedAt: { $gt: new Date() } }]
    }).fetch();

    const endedAt = new Date();

    await Promise.all(moderatorActions.map(action => 
      updateModeratorAction({
        data: { endedAt },
        selector: { _id: action._id }
      }, context)
    ));
  }
}

export async function reindexDeletedUserContent(newUser: DbUser, oldUser: DbUser, context: ResolverContext) {
  const { repos } = context;
  
  if (!!newUser.deleted !== !!oldUser.deleted) {
    const [
      postIds,
      commentIds,
      sequenceIds,
    ] = await Promise.all([
      repos.users.getAllUserPostIds(newUser._id),
      repos.users.getAllUserCommentIds(newUser._id),
      repos.users.getAllUserSequenceIds(newUser._id),
    ]);

    const client = new ElasticClient();
    const exporter = new ElasticExporter(client);
    await Promise.all([
      ...postIds.map((id) => exporter.updateDocument("Posts", id)),
      ...commentIds.map((id) => exporter.updateDocument("Comments", id)),
      ...sequenceIds.map((id) => exporter.updateDocument("Sequences", id)),
    ]);
  }
}
