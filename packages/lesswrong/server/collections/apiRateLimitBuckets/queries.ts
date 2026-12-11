import schema from "@/lib/collections/apiRateLimitBuckets/newSchema";
import { getAllGraphQLFields } from "@/server/vulcan-lib/apollo-server/graphqlTemplates";
import { getFieldGqlResolvers } from "@/server/vulcan-lib/apollo-server/helpers";
import gql from "graphql-tag";

export const graphqlApiRateLimitBucketQueryTypeDefs = gql`
  type ApiRateLimitBucket ${ getAllGraphQLFields(schema) }
`;

export const apiRateLimitBucketGqlFieldResolvers = getFieldGqlResolvers('ApiRateLimitBuckets', schema);
