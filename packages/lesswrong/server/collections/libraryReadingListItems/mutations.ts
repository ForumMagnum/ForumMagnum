import schema from "@/lib/collections/libraryReadingListItems/newSchema";
import { accessFilterSingle } from "@/lib/utils/schemaUtils";
import { userIsAdmin, userOwns } from "@/lib/vulcan-users/permissions";
import { isLibraryReadingListStage } from "@/lib/collections/libraryReadingListItems/constants";
import { getCreatableGraphQLFields, getUpdatableGraphQLFields } from "@/server/vulcan-lib/apollo-server/graphqlTemplates";
import { getDocumentId, makeGqlCreateMutation, makeGqlUpdateMutation } from "@/server/vulcan-lib/apollo-server/helpers";
import { insertAndReturnDocument, updateAndReturnDocument } from "@/server/vulcan-lib/mutators";
import gql from "graphql-tag";

function newCheck(user: DbUser | null) {
  return !!user;
}

function editCheck(user: DbUser | null, document: DbLibraryReadingListItem | null) {
  if (!user || !document) return false;
  return userIsAdmin(user) || userOwns(user, document);
}

export async function createLibraryReadingListItem({ data }: CreateLibraryReadingListItemInput, context: ResolverContext) {
  const { currentUser, LibraryReadingListItems } = context;
  if (!currentUser) throw new Error("Not logged in");
  const { stage } = data;
  if (!isLibraryReadingListStage(stage)) throw new Error(`Invalid reading list stage: ${stage}`);

  // (userId, itemId) is unique, so adding an item that was removed before brings its row back.
  const removed = await LibraryReadingListItems.findOne({ userId: currentUser._id, itemId: data.itemId });
  if (removed) {
    return await updateAndReturnDocument({ ...data, deleted: false }, LibraryReadingListItems, { _id: removed._id }, context);
  }
  return await insertAndReturnDocument({ ...data, stage, author: data.author ?? null, img: data.img ?? null, userId: currentUser._id, deleted: false }, 'LibraryReadingListItems', context);
}

export async function updateLibraryReadingListItem({ selector, data }: { data: UpdateLibraryReadingListItemDataInput | Partial<DbLibraryReadingListItem>; selector: SelectorInput }, context: ResolverContext) {
  const { LibraryReadingListItems } = context;
  const _id = getDocumentId(selector);
  return await updateAndReturnDocument(data, LibraryReadingListItems, { _id }, context);
}

export const createLibraryReadingListItemGqlMutation = makeGqlCreateMutation('LibraryReadingListItems', createLibraryReadingListItem, {
  newCheck,
  accessFilter: (rawResult, context) => accessFilterSingle(context.currentUser, 'LibraryReadingListItems', rawResult, context),
});

export const updateLibraryReadingListItemGqlMutation = makeGqlUpdateMutation('LibraryReadingListItems', updateLibraryReadingListItem, {
  editCheck,
  accessFilter: (rawResult, context) => accessFilterSingle(context.currentUser, 'LibraryReadingListItems', rawResult, context),
});

export const graphqlLibraryReadingListItemTypeDefs = gql`
  input CreateLibraryReadingListItemDataInput ${ getCreatableGraphQLFields(schema) }

  input CreateLibraryReadingListItemInput {
    data: CreateLibraryReadingListItemDataInput!
  }

  input UpdateLibraryReadingListItemDataInput ${ getUpdatableGraphQLFields(schema) }

  input UpdateLibraryReadingListItemInput {
    selector: SelectorInput!
    data: UpdateLibraryReadingListItemDataInput!
  }

  type LibraryReadingListItemOutput {
    data: LibraryReadingListItem
  }

  extend type Mutation {
    createLibraryReadingListItem(data: CreateLibraryReadingListItemDataInput!): LibraryReadingListItemOutput
    updateLibraryReadingListItem(selector: SelectorInput!, data: UpdateLibraryReadingListItemDataInput!): LibraryReadingListItemOutput
  }
`;
