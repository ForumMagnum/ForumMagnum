import { DEFAULT_CREATED_AT_FIELD, DEFAULT_ID_FIELD } from "@/lib/collections/helpers/sharedFieldConstants";

const schema = {
  _id: DEFAULT_ID_FIELD,
  createdAt: DEFAULT_CREATED_AT_FIELD,

  key: {
    database: {
      type: "TEXT",
      nullable: false,
    },
  },
  tokens: {
    database: {
      type: "DOUBLE PRECISION",
      nullable: false,
    },
  },
  updatedAt: {
    database: {
      type: "TIMESTAMPTZ",
      nullable: false,
    },
  },
} satisfies Record<string, CollectionFieldSpecification<"ApiRateLimitBuckets">>;

export default schema;
