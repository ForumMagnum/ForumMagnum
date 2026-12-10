import { compilePersonLookup, PersonCandidate, resolvePersonSearch } from "../../server/search/elastic/ElasticPersonSearch";
import { parseDocumentUrl } from "../../server/search/elastic/ElasticSearchReading";

const user = (objectID: string, displayName: string, karma: number): PersonCandidate => ({objectID, displayName, slug: displayName.toLowerCase().replace(/ /g, "-"), karma});

const lookup = (search: string) => JSON.stringify(compilePersonLookup(search));

describe("resolvePersonSearch", () => {
  it("matches a prominent first name even when it is a stopword", () => {
    expect(resolvePersonSearch("will robotics", [user("w", "Will Smith", 1000)])).toEqual({
      candidates: [{userId: "w", confidence: "strong"}],
      topic: "robotics",
    });
  });

  it("breaks ties by the order Elasticsearch ranked the accounts", () => {
    const result = resolvePersonSearch("alice bob", [user("b", "Bob", 2000), user("a", "Alice", 1000)]);
    expect(result).toEqual({candidates: [{userId: "b", confidence: "exact"}], topic: "alice"});
  });

  it("breaks ties within an account by the rule that matched, not by position", () => {
    const raemon = {objectID: "r", displayName: "Raemon", username: "raymond_arnold", karma: 5000};
    expect(resolvePersonSearch("raemo raymond", [raemon])).toEqual({candidates: [{userId: "r", confidence: "weak"}], topic: "raemo"});
    const alexandr = {objectID: "a", displayName: "Alexandr", username: "gwern", karma: 50};
    const gwern = {objectID: "g", displayName: "Gwern Branwen", slug: "gwern", karma: 30000};
    expect(resolvePersonSearch("gwern alexandr", [alexandr, gwern])).toEqual({candidates: [{userId: "a", confidence: "exact"}], topic: "gwern"});
  });
});

describe("compilePersonLookup", () => {
  it("looks up a name inside a longer query with its punctuation", () => {
    expect(lookup("A.J. Smith interpretability")).toContain(`{"term":{"displayName.sort":{"value":"A.J. Smith"`);
  });

  it("finds prominent accounts by a stopword that begins their name", () => {
    expect(lookup("meditation with")).toContain(`{"prefix":{"displayName.sort":{"value":"with"`);
  });
});

describe("parseDocumentUrl", () => {
  it("prefers the commentId query parameter over the comment in the path", () => {
    const path = "/posts/AAAAAAAAAAAAAAAAA/title/comment/BBBBBBBBBBBBBBBBB?commentId=CCCCCCCCCCCCCCCCC";
    expect(parseDocumentUrl(path)?.commentId).toBe("CCCCCCCCCCCCCCCCC");
  });
});
