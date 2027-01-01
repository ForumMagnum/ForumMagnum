jest.mock("../server/scripts/convertImagesToCloudinary", () => ({
  convertImagesInHTML: jest.fn(async (html: string) => ({ html })),
}));

import { arbitalMarkdownToCkEditorMarkup } from "../server/scripts/arbitalImport/markdownService";

const conversionContext = {
  database: { pathPages: [] },
  options: {},
  matchedUsers: {},
  defaultUser: {},
  slugsByPageId: {},
  summariesByPageId: {},
  linksById: {},
  titlesByPageId: {},
  pageIdsByTitle: {},
  pageInfosByPageId: {},
  domainsByPageId: {},
  imageUrlsCache: {},
  pagesToConvertToLenses: [],
  liveRevisionsByPageId: {},
  outRedLinks: [],
} as any;

describe("Arbital hidden block conversion", () => {
  it("escapes button text before emitting HTML", async () => {
    const html = await arbitalMarkdownToCkEditorMarkup({
      markdown: "%hidden(<svg onload=alert(1)>x</svg>): Hidden content%",
      pageId: "test",
      conversionContext,
    });

    expect(html).toContain("&lt;svg onload=alert(1)&gt;x&lt;&#x2F;svg&gt;");
    expect(html).not.toContain("<svg onload=alert(1)>");
  });
});
