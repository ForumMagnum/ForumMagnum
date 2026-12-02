import schema from "@/lib/collections/narrationRecordings/newSchema";
import { getAllGraphQLFields } from "@/server/vulcan-lib/apollo-server/graphqlTemplates";
import { getFieldGqlResolvers } from "@/server/vulcan-lib/apollo-server/helpers";
import gql from "graphql-tag";

export const graphqlNarrationRecordingQueryTypeDefs = gql`
  type NarrationRecording ${ getAllGraphQLFields(schema) }
`;

export const narrationRecordingGqlFieldResolvers = getFieldGqlResolvers('NarrationRecordings', schema);
