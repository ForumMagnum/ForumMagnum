import { DEFAULT_CREATED_AT_FIELD, DEFAULT_ID_FIELD } from "@/lib/collections/helpers/sharedFieldConstants";

const schema = {
  _id: DEFAULT_ID_FIELD,
  createdAt: DEFAULT_CREATED_AT_FIELD,
  collectionName: {database: {type: "TEXT", typescriptType: "CollectionNameString", nullable: false}},
  documentId: {database: {type: "VARCHAR(27)", nullable: false}},
  inputHash: {database: {type: "TEXT", nullable: false}},
  version: {database: {type: "TEXT", nullable: false}},
  model: {database: {type: "TEXT", nullable: false}},
} satisfies Record<string, CollectionFieldSpecification<"ContentEmbeddingDocuments">>;

export default schema;
