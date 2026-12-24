import difference from "lodash/difference";
import { Kind, parse, print, stripIgnoredCharacters, type DefinitionNode, type DocumentNode, type SelectionSetNode } from "graphql";

type FragmentSources = Record<string, string>;

interface ParsedSource {
  definitions: readonly DefinitionNode[]
  /** Not including any that are defined in the same source */
  usedFragments: string[]
}

const documentsBySource = new Map<string, DocumentNode>();
const parsedFragments = new Map<string, ParsedSource>();

export function getCompactGqlSource(definition: DefinitionNode): string {
  return stripIgnoredCharacters(print(definition));
}

function getFragmentSpreads(selectionSet: SelectionSetNode | undefined): string[] {
  return selectionSet?.selections.flatMap(selection => selection.kind === Kind.FRAGMENT_SPREAD
    ? [selection.name.value]
    : getFragmentSpreads(selection.selectionSet)
  ) ?? [];
}

function parseSource(source: string): ParsedSource {
  const { definitions } = parse(source, { noLocation: true });
  const fragmentSpreads = definitions.flatMap(definition => "selectionSet" in definition ? getFragmentSpreads(definition.selectionSet) : []);
  const definedFragments = definitions.flatMap(definition => definition.kind === Kind.FRAGMENT_DEFINITION ? [definition.name.value] : []);
  return { definitions, usedFragments: difference(fragmentSpreads, definedFragments) };
}

function getParsedFragment(name: string, fragmentSources: FragmentSources): ParsedSource {
  const alreadyParsed = parsedFragments.get(name);
  if (alreadyParsed) {
    return alreadyParsed;
  }
  if (!(name in fragmentSources)) {
    throw new Error(`Unknown GraphQL fragment: ${name}. If it was just added, run 'npm run generate'.`);
  }
  const parsed = parseSource(fragmentSources[name]);
  parsedFragments.set(name, parsed);
  return parsed;
}

function warnIfFragmentIsStale(definition: DefinitionNode, fragmentSources: FragmentSources) {
  if (definition.kind === Kind.FRAGMENT_DEFINITION && fragmentSources[definition.name.value] !== getCompactGqlSource(definition)) {
    // eslint-disable-next-line no-console
    console.warn(`The GraphQL fragment ${definition.name.value} has changed; run 'npm run generate'.`);
  }
}

/**
 * Parse a GraphQL query, mutation or fragment, and add the definitions of all of
 * the fragments that it uses, directly or indirectly. The result is cached, so
 * calling this repeatedly with the same source returns the same object.
 *
 * This is what the generated `gql` function does. It's done at runtime because
 * the source is much smaller than the parsed documents, and is quick to parse.
 */
export function getGqlDocument(source: string, fragmentSources: FragmentSources): DocumentNode {
  const existingDocument = documentsBySource.get(source);
  if (existingDocument) {
    return existingDocument;
  }

  const { definitions, usedFragments } = parseSource(source);
  if (process.env.NODE_ENV !== "production") {
    definitions.forEach(definition => warnIfFragmentIsStale(definition, fragmentSources));
  }

  // Sets are iterated in insertion order, including what's added while iterating
  const fragmentNames = new Set(usedFragments);
  const fragmentDefinitions: DefinitionNode[] = [];
  for (const name of fragmentNames) {
    const fragment = getParsedFragment(name, fragmentSources);
    fragmentDefinitions.push(...fragment.definitions);
    fragment.usedFragments.forEach(usedFragment => fragmentNames.add(usedFragment));
  }

  const document: DocumentNode = { kind: Kind.DOCUMENT, definitions: [...definitions, ...fragmentDefinitions] };
  documentsBySource.set(source, document);
  return document;
}
