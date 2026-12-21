import { removeUrlParameters } from "@/lib/routeUtil";

describe("removeUrlParameters", () => {
  it("removes the listed parameters and keeps the rest of the URL", () => {
    expect(removeUrlParameters("/users/foo?from=post_header", ["from"])).toBe("/users/foo");
    expect(removeUrlParameters("/users/foo?a=1&from=x&b=2#section", ["from"])).toBe("/users/foo?a=1&b=2#section");
    expect(removeUrlParameters("https://www.lesswrong.com/w/foo?useTagName=true", ["useTagName"])).toBe("https://www.lesswrong.com/w/foo");
  });

  it("keeps repeated parameters as repeated parameters", () => {
    expect(removeUrlParameters("/community?filters=a&filters=b&from=x", ["from"])).toBe("/community?filters=a&filters=b");
  });

  it("returns the URL unchanged when none of the parameters are present", () => {
    expect(removeUrlParameters("/users/foo?flag&title=a%20b#section", ["from"])).toBe("/users/foo?flag&title=a%20b#section");
    expect(removeUrlParameters("/users/foo", ["from"])).toBe("/users/foo");
  });
});
