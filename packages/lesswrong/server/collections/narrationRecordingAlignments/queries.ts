import schema from "@/lib/collections/narrationRecordingAlignments/newSchema";
import { getAllGraphQLFields } from "@/server/vulcan-lib/apollo-server/graphqlTemplates";
import { getFieldGqlResolvers } from "@/server/vulcan-lib/apollo-server/helpers";
import gql from "graphql-tag";

export const graphqlNarrationRecordingAlignmentQueryTypeDefs = gql`
  type NarrationRecordingAlignment ${ getAllGraphQLFields(schema) }
`;

export const narrationRecordingAlignmentGqlFieldResolvers = getFieldGqlResolvers('NarrationRecordingAlignments', schema);
