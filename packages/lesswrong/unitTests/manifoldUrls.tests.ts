import { getManifoldEmbedUrl } from "@/lib/manifoldUrls";

describe("getManifoldEmbedUrl", () => {
  it("embeds markets", () => {
    expect(getManifoldEmbedUrl(new URL("https://manifold.markets/Austin/will-it-rain?tab=comments")))
      .toBe("https://manifold.markets/embed/Austin/will-it-rain");
  });
  it("does not treat posts as markets", () => {
    expect(getManifoldEmbedUrl(new URL("https://manifold.markets/post/in-defense-of-sbf"))).toBeNull();
  });
});
