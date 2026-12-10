import schema from "@/lib/collections/libraryReadingListItems/newSchema";
import { getAllGraphQLFields } from "@/server/vulcan-lib/apollo-server/graphqlTemplates";
import { getFieldGqlResolvers } from "@/server/vulcan-lib/apollo-server/helpers";
import { getDefaultResolvers } from "@/server/resolvers/defaultResolvers";
import { LibraryReadingListItemsViews } from "@/lib/collections/libraryReadingListItems/views";
import gql from "graphql-tag";

export const graphqlLibraryReadingListItemQueryTypeDefs = gql`
  type LibraryReadingListItem ${ getAllGraphQLFields(schema) }

  input SingleLibraryReadingListItemInput {
    selector: SelectorInput
    resolverArgs: JSON
  }

  type SingleLibraryReadingListItemOutput {
    result: LibraryReadingListItem
  }

  input LibraryReadingListItemSelector {
    myLibraryReadingList: EmptyViewInput
  }

  input MultiLibraryReadingListItemInput {
    terms: JSON
    resolverArgs: JSON
    enableTotal: Boolean
    enableCache: Boolean
  }

  type MultiLibraryReadingListItemOutput {
    results: [LibraryReadingListItem!]!
    totalCount: Int
  }

  extend type Query {
    libraryReadingListItem(
      selector: SelectorInput
    ): SingleLibraryReadingListItemOutput
    libraryReadingListItems(
      selector: LibraryReadingListItemSelector,
      limit: Int,
      offset: Int,
      enableTotal: Boolean
    ): MultiLibraryReadingListItemOutput
  }
`;

export const libraryReadingListItemGqlQueryHandlers = getDefaultResolvers('LibraryReadingListItems', LibraryReadingListItemsViews);
export const libraryReadingListItemGqlFieldResolvers = getFieldGqlResolvers('LibraryReadingListItems', schema);
