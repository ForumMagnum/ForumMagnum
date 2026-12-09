import { isStorableDocumentId } from "../../server/search/elastic/ElasticExporter";

describe("ElasticExporter - isStorableDocumentId", () => {
  it("rejects the ids Elasticsearch can't store", () => {
    expect(isStorableDocumentId("")).toBe(false);
    expect(isStorableDocumentId("a".repeat(513))).toBe(false);
  });
  it("accepts ordinary ids", () => {
    expect(isStorableDocumentId("MtyKDtHCqCtr4yypp")).toBe(true);
    expect(isStorableDocumentId("a".repeat(512))).toBe(true);
  });
});
