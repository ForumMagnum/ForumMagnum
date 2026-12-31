import { $getRoot, type LexicalNode } from "lexical";
import { $isCodeNode } from "@lexical/code";
import { setupEditorWithHtml, walkLexicalNodes } from "./lexicalTestHelpers";

async function importCodeBlocks(html: string) {
  const editor = await setupEditorWithHtml(html);
  const codeBlocks: Array<{ text: string, language: string | null | undefined }> = [];
  editor.getEditorState().read(() => {
    walkLexicalNodes($getRoot(), (node: LexicalNode) => {
      if ($isCodeNode(node)) {
        codeBlocks.push({ text: node.getTextContent(), language: node.getLanguage() });
      }
    });
  });
  return codeBlocks;
}

describe("code block HTML import", () => {
  it.each([
    ["<code> with newlines in a <pre>", "<pre><code>for a\n  b\ndone</code></pre>"],
    ["<code> with <br>s in a <pre>", "<pre><code>for a<br>  b<br>done</code></pre>"],
    ["<pre> in a <pre>", "<pre><pre>for a\n  b\ndone</pre></pre>"],
  ])("imports %s as one code block", async (_name, html) => {
    const codeBlocks = await importCodeBlocks(html);
    expect(codeBlocks.map(({ text }) => text)).toEqual(["for a\n  b\ndone"]);
  });

  it("keeps the language of an inner <code>", async () => {
    const codeBlocks = await importCodeBlocks(`<pre><code data-language="python">a\nb</code></pre>`);
    expect(codeBlocks).toEqual([{ text: "a\nb", language: "python" }]);
  });
});
