import { markdownClasses } from "../markdownApi/markdownResponse"

function indentMarkdown(markdown: string, indentLevel: number): string {
  const prefix = "\t".repeat(indentLevel);
  return markdown
    .split("\n")
    .map((line) => (line.length ? `${prefix}${line}` : line))
    .join("\n");
}

export function MarkdownNode({markdown, indentLevel = 0}: {
  markdown: string
  indentLevel?: number
}) {
  return (
    <div
      className={markdownClasses.markdown}
      data-markdown={indentMarkdown(markdown, indentLevel)}
    />
  );
}
