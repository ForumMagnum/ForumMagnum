import { invalidatePostPageCache } from '@/server/postPageCache/invalidatePostPageCache';
import { filterNonnull } from '@/lib/utils/typeGuardUtils';
import schema from "@/lib/collections/sequences/newSchema";
import { isElasticEnabled } from "@/lib/instanceSettings";
import { accessFilterSingle } from "@/lib/utils/schemaUtils";
import { userOwns, userCanDo } from "@/lib/vulcan-users/permissions";
import { updateCountOfReferencesOnOtherCollectionsAfterCreate, updateCountOfReferencesOnOtherCollectionsAfterUpdate } from "@/server/callbacks/countOfReferenceCallbacks";
import { createFirstChapter, triggerReviewForPublishedSequenceIfNeeded } from "@/server/callbacks/sequenceCallbacks";
import { getIdForNewDocument, createInitialRevisionsForEditableFields, reuploadImagesIfEditableFieldsChanged, uploadImagesInEditableFields, notifyUsersOfNewPingbackMentions, createRevisionsForEditableFields, runInitialRevisionCallbacks } from "@/server/editor/make_editable_callbacks";
import { logFieldChanges } from "@/server/fieldChanges";
import { elasticSyncDocument } from "@/server/search/elastic/elasticCallbacks";
import { backgroundTask } from "@/server/utils/backgroundTask";
import { getCreatableGraphQLFields, getUpdatableGraphQLFields } from "@/server/vulcan-lib/apollo-server/graphqlTemplates";
import { makeGqlCreateMutation, makeGqlUpdateMutation } from "@/server/vulcan-lib/apollo-server/helpers";
import { getLegacyCreateCallbackProps, getLegacyUpdateCallbackProps, insertAndReturnCreateAfterProps, runFieldOnCreateCallbacks, runFieldOnUpdateCallbacks, updateAndReturnDocument, assignUserIdToData } from "@/server/vulcan-lib/mutators";
import gql from "graphql-tag";
import cloneDeep from "lodash/cloneDeep";

function newCheck(user: DbUser | null, document: DbSequence | null) {
  if (!user || !document) return false;
  // Either the document is unowned (and will be filled in with the userId
  // later), or the user owns the document, or the user is an admin
  return (!document.userId || userOwns(user, document)) ?
    userCanDo(user, 'sequences.new.own') :
    userCanDo(user, `sequences.new.all`)
}

export function editCheck(user: DbUser | null, document: DbSequence | null) {
  if (!user || !document) return false;
  return userOwns(user, document)
    ? userCanDo(user, 'sequences.edit.own')
    : userCanDo(user, `sequences.edit.all`)
}

// Post pages show their sequence's title and navigation. `removedPostIds` are
// posts that have just left the sequence, whose pages still show it.
export async function invalidateSequencePostPages(sequenceId: string, context: ResolverContext, removedPostIds: readonly string[] = []): Promise<void> {
  const chapters = await context.Chapters.find({ sequenceId }, {}, { postIds: 1 }).fetch();
  await invalidatePostPageCache(filterNonnull([...removedPostIds, ...chapters.flatMap((chapter) => chapter.postIds ?? [])]));
}

export async function createSequence({ data }: CreateSequenceInput, context: ResolverContext) {
  const { currentUser } = context;
  const documentId = getIdForNewDocument(data);

  const callbackProps = await getLegacyCreateCallbackProps('Sequences', {
    context,
    data,
    schema,
  });

  assignUserIdToData(data, currentUser, schema);

  data = callbackProps.document;

  data = await runFieldOnCreateCallbacks(schema, data, callbackProps);

  data = await createInitialRevisionsForEditableFields({
    documentId,
    doc: data,
    props: callbackProps,
  });

  const dataWithId = { ...data, _id: documentId };
  const afterCreateProperties = await insertAndReturnCreateAfterProps(dataWithId, 'Sequences', callbackProps);
  let documentWithId = afterCreateProperties.document;

  documentWithId = await runInitialRevisionCallbacks({
    newDoc: documentWithId,
    props: afterCreateProperties,
  });

  await updateCountOfReferencesOnOtherCollectionsAfterCreate('Sequences', documentWithId);

  const asyncProperties = {
    ...afterCreateProperties,
    document: documentWithId,
    newDocument: documentWithId,
  };

  if (isElasticEnabled()) {
    backgroundTask(elasticSyncDocument('Sequences', documentWithId._id));
  }

  await createFirstChapter(documentWithId, context);

  await triggerReviewForPublishedSequenceIfNeeded(documentWithId, null, context);

  uploadImagesInEditableFields({
    newDoc: documentWithId,
    props: asyncProperties,
  });

  await invalidateSequencePostPages(documentWithId._id, context);

  return documentWithId;
}

export async function updateSequence({ selector, data }: UpdateSequenceInput, context: ResolverContext) {
  const { currentUser, Sequences } = context;

  // Save the original mutation (before callbacks add more changes to it) for
  // logging in FieldChanges
  const origData = cloneDeep(data);

  const {
    documentSelector: sequenceSelector,
    updateCallbackProperties,
  } = await getLegacyUpdateCallbackProps('Sequences', { selector, context, data, schema });

  const { oldDocument } = updateCallbackProperties;

  data = await runFieldOnUpdateCallbacks(schema, data, updateCallbackProperties);

  data = await createRevisionsForEditableFields({
    docData: data,
    props: updateCallbackProperties,
  });

  let updatedDocument = await updateAndReturnDocument(data, Sequences, sequenceSelector, context);

  updatedDocument = await notifyUsersOfNewPingbackMentions({
    newDoc: updatedDocument,
    props: updateCallbackProperties,
  });

  await updateCountOfReferencesOnOtherCollectionsAfterUpdate('Sequences', updatedDocument, oldDocument);

  reuploadImagesIfEditableFieldsChanged({
    newDoc: updatedDocument,
    props: updateCallbackProperties,
  });

  if (isElasticEnabled()) {
    backgroundTask(elasticSyncDocument('Sequences', updatedDocument._id));
  }

  backgroundTask(logFieldChanges({ currentUser, collection: Sequences, oldDocument, data: origData }));

  await triggerReviewForPublishedSequenceIfNeeded(updatedDocument, oldDocument, context);

  await invalidateSequencePostPages(updatedDocument._id, context);

  return updatedDocument;
}

export const createSequenceGqlMutation = makeGqlCreateMutation('Sequences', createSequence, {
  newCheck,
  accessFilter: (rawResult, context) => accessFilterSingle(context.currentUser, 'Sequences', rawResult, context)
});

export const updateSequenceGqlMutation = makeGqlUpdateMutation('Sequences', updateSequence, {
  editCheck,
  accessFilter: (rawResult, context) => accessFilterSingle(context.currentUser, 'Sequences', rawResult, context)
});




export const graphqlSequenceTypeDefs = gql`
  input CreateSequenceDataInput ${
    getCreatableGraphQLFields(schema)
  }

  input CreateSequenceInput {
    data: CreateSequenceDataInput!
  }
  
  input UpdateSequenceDataInput ${
    getUpdatableGraphQLFields(schema)
  }

  input UpdateSequenceInput {
    selector: SelectorInput!
    data: UpdateSequenceDataInput!
  }
  
  type SequenceOutput {
    data: Sequence
  }

  extend type Mutation {
    createSequence(data: CreateSequenceDataInput!): SequenceOutput
    updateSequence(selector: SelectorInput!, data: UpdateSequenceDataInput!): SequenceOutput
  }
`;
