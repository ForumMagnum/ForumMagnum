
import schema from "@/lib/collections/messages/newSchema";
import { accessFilterSingle } from "@/lib/utils/schemaUtils";
import { userCanDo, userIsAdmin } from "@/lib/vulcan-users/permissions";
import { updateCountOfReferencesOnOtherCollectionsAfterCreate, updateCountOfReferencesOnOtherCollectionsAfterUpdate } from "@/server/callbacks/countOfReferenceCallbacks";
import { addParticipantIfNew, checkIfNewMessageIsEmpty, sendMessageNotifications, unArchiveConversations, updateConversationActivity, updateUserNotesOnModMessage } from "@/server/callbacks/messageCallbacks";
import { getIdForNewDocument, createInitialRevisionsForEditableFields, reuploadImagesIfEditableFieldsChanged, uploadImagesInEditableFields, notifyUsersOfNewPingbackMentions, createRevisionsForEditableFields, runInitialRevisionCallbacks } from "@/server/editor/make_editable_callbacks";
import { getCreatableGraphQLFields, getUpdatableGraphQLFields } from "@/server/vulcan-lib/apollo-server/graphqlTemplates";
import { makeGqlCreateMutation, makeGqlUpdateMutation } from "@/server/vulcan-lib/apollo-server/helpers";
import { getLegacyCreateCallbackProps, getLegacyUpdateCallbackProps, insertAndReturnCreateAfterProps, runFieldOnCreateCallbacks, runFieldOnUpdateCallbacks, updateAndReturnDocument, assignUserIdToData } from "@/server/vulcan-lib/mutators";
import { loadByIds } from "@/lib/loaders";
import gql from "graphql-tag";
import { sendAppealLinkReplyIfFirstReply } from "@/server/collections/rejectionAppeals/helpers";
import { backgroundTask } from "@/server/utils/backgroundTask";
import { captureException } from "@/lib/sentryWrapper";

async function newCheck(user: DbUser | null, document: DbMessage | null, context: ResolverContext) {
  const { Conversations } = context;
  if (!user || !document) return false;
  const conversation = await Conversations.findOne({_id: document.conversationId})
  if (!conversation) return false;

  if (user.conversationsDisabled) {
    const participants = await loadByIds(context, "Users", conversation.participantIds);
    const hasAdminParticipant = participants.some(userIsAdmin);
    if (!hasAdminParticipant) return false;
  }

  return conversation.participantIds.includes(user._id)
    ? userCanDo(user, 'messages.new.own')
    : userCanDo(user, `messages.new.all`)
}

async function editCheck(user: DbUser | null, document: DbMessage | null, context: ResolverContext) {
  const { Conversations } = context;
  if (!user || !document) return false;
  const conversation = await Conversations.findOne({_id: document.conversationId})
  return conversation && conversation.participantIds.includes(user._id)
    ? userCanDo(user, 'messages.edit.own')
    : userCanDo(user, `messages.edit.all`)
}

export async function createMessage({ data }: CreateMessageInput, context: ResolverContext) {
  const { currentUser } = context;
  const documentId = getIdForNewDocument(data);

  const callbackProps = await getLegacyCreateCallbackProps('Messages', {
    context,
    data,
    schema,
  });

  assignUserIdToData(data, currentUser, schema);

  data = callbackProps.document;

  checkIfNewMessageIsEmpty(data);

  data = await runFieldOnCreateCallbacks(schema, data, callbackProps);

  data = await createInitialRevisionsForEditableFields({
    documentId,
    doc: data,
    props: callbackProps,
  });

  const dataWithId = { ...data, _id: documentId };
  const afterCreateProperties = await insertAndReturnCreateAfterProps(dataWithId, 'Messages', callbackProps);
  let documentWithId = afterCreateProperties.document;

  documentWithId = await runInitialRevisionCallbacks({
    newDoc: documentWithId,
    props: afterCreateProperties,
  });

  await updateCountOfReferencesOnOtherCollectionsAfterCreate('Messages', documentWithId);

  const asyncProperties = {
    ...afterCreateProperties,
    document: documentWithId,
    newDocument: documentWithId,
  };

  unArchiveConversations(asyncProperties);
  await updateUserNotesOnModMessage(asyncProperties);
  await addParticipantIfNew(asyncProperties);  

  await updateConversationActivity(documentWithId, context);
  await sendMessageNotifications(documentWithId, context);
  // An optional automated reply must not make a delivered message appear unsent.
  backgroundTask(sendAppealLinkReplyIfFirstReply(documentWithId, context).catch(captureException));

  uploadImagesInEditableFields({
    newDoc: documentWithId,
    props: asyncProperties,
  });

  return documentWithId;
}

export async function updateMessage({ selector, data }: UpdateMessageInput, context: ResolverContext) {
  const { currentUser, Messages } = context;

  const {
    documentSelector: messageSelector,
    updateCallbackProperties,
  } = await getLegacyUpdateCallbackProps('Messages', { selector, context, data, schema });

  data = await runFieldOnUpdateCallbacks(schema, data, updateCallbackProperties);

  data = await createRevisionsForEditableFields({
    docData: data,
    props: updateCallbackProperties,
  });

  let updatedDocument = await updateAndReturnDocument(data, Messages, messageSelector, context);

  updatedDocument = await notifyUsersOfNewPingbackMentions({
    newDoc: updatedDocument,
    props: updateCallbackProperties,
  });

  await updateCountOfReferencesOnOtherCollectionsAfterUpdate('Messages', updatedDocument, updateCallbackProperties.oldDocument);

  reuploadImagesIfEditableFieldsChanged({
    newDoc: updatedDocument,
    props: updateCallbackProperties,
  });

  return updatedDocument;
}

export const createMessageGqlMutation = makeGqlCreateMutation('Messages', createMessage, {
  newCheck,
  accessFilter: (rawResult, context) => accessFilterSingle(context.currentUser, 'Messages', rawResult, context)
});

export const updateMessageGqlMutation = makeGqlUpdateMutation('Messages', updateMessage, {
  editCheck,
  accessFilter: (rawResult, context) => accessFilterSingle(context.currentUser, 'Messages', rawResult, context)
});




export const graphqlMessageTypeDefs = gql`
  input CreateMessageDataInput ${
    getCreatableGraphQLFields(schema)
  }

  input CreateMessageInput {
    data: CreateMessageDataInput!
  }
  
  input UpdateMessageDataInput ${
    getUpdatableGraphQLFields(schema)
  }

  input UpdateMessageInput {
    selector: SelectorInput!
    data: UpdateMessageDataInput!
  }
  
  type MessageOutput {
    data: Message
  }

  extend type Mutation {
    createMessage(data: CreateMessageDataInput!): MessageOutput
    updateMessage(selector: SelectorInput!, data: UpdateMessageDataInput!): MessageOutput
  }
`;
