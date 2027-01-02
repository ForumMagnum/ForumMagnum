import cheerio from "cheerio";
import { arbitalMarkdownToCkEditorMarkup } from "@/server/scripts/arbitalImport/markdownService";
import type { ArbitalConversionContext } from "@/server/scripts/arbitalImport/arbitalImport";

const conversionContext = {
  database: { pathPages: [] },
  slugsByPageId: {},
  titlesByPageId: {},
  pageInfosByPageId: {},
  domainsByPageId: {},
  imageUrlsCache: {},
  outRedLinks: [],
} as unknown as ArbitalConversionContext;

async function convert(markdown: string, pageId = "page-1") {
  return arbitalMarkdownToCkEditorMarkup({ markdown, pageId, conversionContext });
}

function getCustomScriptBlock(html: string) {
  const $ = cheerio.load(html);
  return $("div").filter((_, element) => ($(element).attr("class") ?? "").startsWith("arb-custom-script-")).first();
}

describe("arbital requisites HTML attributes", () => {
  it("keeps apostrophes inside the JSON value without breaking later requisites parsing", async () => {
    const markdown = `[multiple-choice(q): Question?\na: Answer A\nwants: ["target' onmouseover='alert(1)"]\nb: Answer B\n]\n\n%wants-requisite([target]): Hidden%`;
    const html = await convert(markdown);
    const block = getCustomScriptBlock(html);

    expect(block.attr("onmouseover")).toBeUndefined();
    expect(JSON.parse(block.attr("data-requisites") ?? "{}").wants).toEqual(["target' onmouseover='alert(1)"]);
  });

  it("does not allow page IDs to add attributes to the custom script block", async () => {
    const markdown = `[multiple-choice(q): Question?\na: Answer A\nb: Answer B\n]`;
    const html = await convert(markdown, 'page-1" onmouseover="alert(1)');
    const block = getCustomScriptBlock(html);

    expect(block.attr("onmouseover")).toBeUndefined();
  });
});
