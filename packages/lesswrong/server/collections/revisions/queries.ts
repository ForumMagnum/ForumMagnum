import schema, { plaintextDescriptionFromHTML } from "@/lib/collections/revisions/newSchema";
import { getDefaultResolvers } from "@/server/resolvers/defaultResolvers";
import { getAllGraphQLFields } from "@/server/vulcan-lib/apollo-server/graphqlTemplates";
import { getFieldGqlResolvers } from "@/server/vulcan-lib/apollo-server/helpers";
import gql from "graphql-tag";
import { RevisionsViews } from "@/lib/collections/revisions/views";
import { highlightFromHTML } from "@/lib/editor/ellipsize";
import type { RevisionWithHtmlHead } from "@/server/repos/RevisionsRepo";

export const graphqlRevisionQueryTypeDefs = gql`
  type Revision ${ getAllGraphQLFields(schema) }

  type RevisionExcerpt {
    _id: String!
    version: String!
    wordCount: Float!
    htmlHighlight: String!
    plaintextDescription: String!
  }
  
  input SingleRevisionInput {
    selector: SelectorInput
    resolverArgs: JSON
  }
  
  type SingleRevisionOutput {
    result: Revision
  }
  
  input RevisionsRevisionsByUserInput {
    userId: String
  }
  
  input RevisionsRevisionsOnDocumentInput {
    documentId: String
    fieldName: String
    before: String
    after: String
  }
  
  input RevisionsRevisionByVersionNumberInput {
    documentId: String
    version: String
    fieldName: String
  }
  
  input RevisionSelector {
    default: EmptyViewInput
    revisionsByUser: RevisionsRevisionsByUserInput
    revisionsOnDocument: RevisionsRevisionsOnDocumentInput
    revisionByVersionNumber: RevisionsRevisionByVersionNumberInput
  }
  
  input MultiRevisionInput {
    terms: JSON
    resolverArgs: JSON
    enableTotal: Boolean
    enableCache: Boolean
  }
  
  type MultiRevisionOutput {
    results: [Revision!]!
    totalCount: Int
  }
  
  extend type Query {
    revision(
      input: SingleRevisionInput @deprecated(reason: "Use the selector field instead"),
      selector: SelectorInput
    ): SingleRevisionOutput
    revisions(
      input: MultiRevisionInput @deprecated(reason: "Use the selector field instead"),
      selector: RevisionSelector,
      limit: Int,
      offset: Int,
      enableTotal: Boolean
    ): MultiRevisionOutput
  }
`;
export const revisionGqlQueryHandlers = getDefaultResolvers('Revisions', RevisionsViews);
export const revisionGqlFieldResolvers = getFieldGqlResolvers('Revisions', schema);
export const revisionExcerptGqlFieldResolvers = {
  RevisionExcerpt: {
    htmlHighlight: ({ html }: RevisionWithHtmlHead) => highlightFromHTML(html),
    plaintextDescription: ({ html }: RevisionWithHtmlHead) => plaintextDescriptionFromHTML(html),
  },
};
