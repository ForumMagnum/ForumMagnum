import { DEFAULT_CREATED_AT_FIELD, DEFAULT_ID_FIELD } from "@/lib/collections/helpers/sharedFieldConstants";

const schema = {
  _id: DEFAULT_ID_FIELD,
  createdAt: DEFAULT_CREATED_AT_FIELD,
  collectionName: {database: {type: "TEXT", typescriptType: "CollectionNameString", nullable: false}},
  documentId: {database: {type: "VARCHAR(27)", nullable: false}},
  // The title that was embedded with the text. Null for comments.
  title: {database: {type: "TEXT"}},
  inputHash: {database: {type: "TEXT", nullable: false}},
  revisionId: {database: {type: "VARCHAR(27)", nullable: false, foreignKey: "Revisions"}},
  model: {database: {type: "TEXT", nullable: false}},
} satisfies Record<string, CollectionFieldSpecification<"ContentEmbeddingDocuments">>;

export default schema;
