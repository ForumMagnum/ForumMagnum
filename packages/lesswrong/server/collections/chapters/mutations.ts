import { elasticSyncDocument } from "@/server/search/elastic/elasticCallbacks";
import { invalidatePostPageCache } from '@/server/postPageCache/invalidatePostPageCache';
import schema from "@/lib/collections/chapters/newSchema";
import { accessFilterSingle } from "@/lib/utils/schemaUtils";
import { userCanDo, userOwns } from "@/lib/vulcan-users/permissions";
import { canonizeChapterPostInfo, notifyUsersOfNewPosts, updateSequenceLastUpdated } from "@/server/callbacks/chapterCallbacks";
import { updateCountOfReferencesOnOtherCollectionsAfterCreate, updateCountOfReferencesOnOtherCollectionsAfterUpdate } from "@/server/callbacks/countOfReferenceCallbacks";
import { getIdForNewDocument, createInitialRevisionsForEditableFields, reuploadImagesIfEditableFieldsChanged, uploadImagesInEditableFields, notifyUsersOfNewPingbackMentions, createRevisionsForEditableFields, runInitialRevisionCallbacks } from "@/server/editor/make_editable_callbacks";
import { logFieldChanges } from "@/server/fieldChanges";
import { invalidateSequencePostPages } from "@/server/collections/sequences/mutations";
import { backgroundTask } from "@/server/utils/backgroundTask";
import { getCreatableGraphQLFields, getUpdatableGraphQLFields } from "@/server/vulcan-lib/apollo-server/graphqlTemplates";
import { makeGqlCreateMutation, makeGqlUpdateMutation } from "@/server/vulcan-lib/apollo-server/helpers";
import { getLegacyCreateCallbackProps, getLegacyUpdateCallbackProps, insertAndReturnCreateAfterProps, runFieldOnCreateCallbacks, runFieldOnUpdateCallbacks, updateAndReturnDocument } from "@/server/vulcan-lib/mutators";
import gql from "graphql-tag";
import cloneDeep from "lodash/cloneDeep";
import isEqual from "lodash/isEqual";

async function newCheck(user: DbUser|null, document: DbChapter|null, context: ResolverContext) {
  const { Sequences } = context;
  if (!user || !document) return false;
  let parentSequence = await Sequences.findOne({_id: document.sequenceId});
  if (!parentSequence) return false
  return userOwns(user, parentSequence) ? userCanDo(user, 'chapters.new.own') : userCanDo(user, `chapters.new.all`)
}

async function editCheck(user: DbUser|null, document: DbChapter|null, context: ResolverContext) {
  const { Sequences } = context;
  if (!user || !document) return false;
  let parentSequence = await Sequences.findOne({_id: document.sequenceId});
  if (!parentSequence) return false
  return userOwns(user, parentSequence) ? userCanDo(user, 'chapters.edit.own') : userCanDo(user, `chapters.edit.all`)
}

export async function createChapter({ data }: CreateChapterInput, context: ResolverContext) {
  const documentId = getIdForNewDocument(data);

  const callbackProps = await getLegacyCreateCallbackProps('Chapters', {
    context,
    data,
    schema,
  });

  data = callbackProps.document;

  data = await runFieldOnCreateCallbacks(schema, data, callbackProps);

  data = await createInitialRevisionsForEditableFields({
    documentId,
    doc: data,
    props: callbackProps,
  });

  const dataWithId = { ...data, _id: documentId };
  const afterCreateProperties = await insertAndReturnCreateAfterProps(dataWithId, 'Chapters', callbackProps);
  let documentWithId = afterCreateProperties.document;

  documentWithId = await runInitialRevisionCallbacks({
    newDoc: documentWithId,
    props: afterCreateProperties,
  });

  await updateCountOfReferencesOnOtherCollectionsAfterCreate('Chapters', documentWithId);

  const asyncProperties = {
    ...afterCreateProperties,
    document: documentWithId,
    newDocument: documentWithId,
  };

  await canonizeChapterPostInfo(documentWithId, context);

  uploadImagesInEditableFields({
    newDoc: documentWithId,
    props: asyncProperties,
  });

  if (documentWithId.sequenceId) backgroundTask(elasticSyncDocument("Sequences", documentWithId.sequenceId));
  await invalidatePostPageCache(documentWithId.postIds ?? []);

  return documentWithId;
}

export async function updateChapter({ selector, data }: UpdateChapterInput, context: ResolverContext) {
  const { currentUser, Chapters } = context;

  // Save the original mutation (before callbacks add more changes to it) for
  // logging in FieldChanges
  const origData = cloneDeep(data);

  const {
    documentSelector: chapterSelector,
    updateCallbackProperties,
  } = await getLegacyUpdateCallbackProps('Chapters', { selector, context, data, schema });

  const { oldDocument } = updateCallbackProperties;

  data = await runFieldOnUpdateCallbacks(schema, data, updateCallbackProperties);

  data = await createRevisionsForEditableFields({
    docData: data,
    props: updateCallbackProperties,
  });

  let updatedDocument = await updateAndReturnDocument(data, Chapters, chapterSelector, context);

  updatedDocument = await notifyUsersOfNewPingbackMentions({
    newDoc: updatedDocument,
    props: updateCallbackProperties,
  });

  await updateCountOfReferencesOnOtherCollectionsAfterUpdate('Chapters', updatedDocument, oldDocument);

  await updateSequenceLastUpdated(updateCallbackProperties);
  await notifyUsersOfNewPosts(updateCallbackProperties);

  await canonizeChapterPostInfo(updatedDocument, context);

  reuploadImagesIfEditableFieldsChanged({
    newDoc: updatedDocument,
    props: updateCallbackProperties,
  });

  backgroundTask(logFieldChanges({ currentUser, collection: Chapters, oldDocument, data: origData }));

  if (updatedDocument.sequenceId) backgroundTask(elasticSyncDocument("Sequences", updatedDocument.sequenceId));
  if (oldDocument.sequenceId && oldDocument.sequenceId !== updatedDocument.sequenceId) {
    backgroundTask(elasticSyncDocument("Sequences", oldDocument.sequenceId));
  }

  // Changing which posts the chapter has, their order, or the chapter's
  // position can change the previous/next links of posts in other chapters
  const { sequenceId } = updatedDocument;
  if (sequenceId && (oldDocument.number !== updatedDocument.number || !isEqual(oldDocument.postIds, updatedDocument.postIds))) {
    await invalidateSequencePostPages(sequenceId, context, oldDocument.postIds ?? []);
  } else {
    await invalidatePostPageCache([...(oldDocument.postIds ?? []), ...(updatedDocument.postIds ?? [])]);
  }

  return updatedDocument;
}

export const createChapterGqlMutation = makeGqlCreateMutation('Chapters', createChapter, {
  newCheck,
  accessFilter: (rawResult, context) => accessFilterSingle(context.currentUser, 'Chapters', rawResult, context)
});

export const updateChapterGqlMutation = makeGqlUpdateMutation('Chapters', updateChapter, {
  editCheck,
  accessFilter: (rawResult, context) => accessFilterSingle(context.currentUser, 'Chapters', rawResult, context)
});




export const graphqlChapterTypeDefs = gql`
  input CreateChapterDataInput ${
    getCreatableGraphQLFields(schema)
  }

  input CreateChapterInput {
    data: CreateChapterDataInput!
  }
  
  input UpdateChapterDataInput ${
    getUpdatableGraphQLFields(schema)
  }

  input UpdateChapterInput {
    selector: SelectorInput!
    data: UpdateChapterDataInput!
  }
  
  type ChapterOutput {
    data: Chapter
  }

  extend type Mutation {
    createChapter(data: CreateChapterDataInput!): ChapterOutput
    updateChapter(selector: SelectorInput!, data: UpdateChapterDataInput!): ChapterOutput
  }
`;
