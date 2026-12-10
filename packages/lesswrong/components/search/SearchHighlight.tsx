import React from "react";

const preTag = "<ais-highlight-0000000000>";
const postTag = "</ais-highlight-0000000000>";

export const searchHighlightTags = {highlightPreTag: preTag, highlightPostTag: postTag};

type Marked = Record<string, {value?: string} | undefined>;

interface MarkedHit {
  _highlightResult?: Marked;
  _snippetResult?: Marked;
}

function MarkedText({value}: {value: string}) {
  const [before, ...rest] = value.split(preTag);
  return <>
    {before}
    {rest.map((part, i) => {
      const [marked, after] = part.split(postTag);
      return <React.Fragment key={i}><mark>{marked}</mark>{after}</React.Fragment>;
    })}
  </>;
}

export default function SearchHighlight({hit, attribute, children}: {
  hit: MarkedHit;
  attribute: string;
  children: React.ReactNode;
}) {
  const value = hit._highlightResult?.[attribute]?.value;
  return value ? <MarkedText value={value} /> : <>{children}</>;
}

export function SearchSnippet({hit, attribute, className}: {
  hit: MarkedHit;
  attribute: string;
  className?: string;
}) {
  const value = hit._snippetResult?.[attribute]?.value;
  return <span className={className}>{value && <MarkedText value={value} />}</span>;
}
