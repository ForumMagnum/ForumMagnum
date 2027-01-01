import { htmlToTextDefault } from "../lib/htmlToText";
import { MAX_HTML_INPUT_LENGTH, parseDocumentFromString } from "../lib/domParser";

const oversizedText = "x".repeat(MAX_HTML_INPUT_LENGTH + 100);
const oversizedHtml = `<p>${oversizedText}</p>`;
const oversizedImageAltHtml = `<img alt="${oversizedText}">`;

describe("bounded HTML processing", () => {
  it("caps HTML before plain-text conversion", () => {
    const text = htmlToTextDefault(oversizedHtml);
    expect(text.length).toBeLessThanOrEqual(MAX_HTML_INPUT_LENGTH);
  });

  it("caps HTML before DOM parsing", () => {
    const { document } = parseDocumentFromString(oversizedHtml);
    expect(document.body?.textContent?.length ?? 0).toBeLessThanOrEqual(MAX_HTML_INPUT_LENGTH);
  });

  it("caps HTML before image-text fallback parsing", () => {
    const text = htmlToTextDefault(oversizedImageAltHtml, { fallbackToImageText: true });
    expect(text.length).toBeLessThanOrEqual(MAX_HTML_INPUT_LENGTH);
  });
});
