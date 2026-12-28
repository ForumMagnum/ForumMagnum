import { Kind, parse, type DefinitionNode, type DocumentNode, type SelectionSetNode } from "graphql";
import keyBy from "lodash/keyBy";
import memoize from "lodash/memoize";

function parseSource(source: string) {
  const { definitions } = parse(source, { noLocation: true });
  const fragments = definitions.filter(definition => definition.kind === Kind.FRAGMENT_DEFINITION);
  return { definitions, fragmentsByName: keyBy(fragments, fragment => fragment.name.value) };
}

function getFragmentSpreads(selectionSet?: SelectionSetNode): string[] {
  return selectionSet?.selections.flatMap(selection => selection.kind === Kind.FRAGMENT_SPREAD
    ? [selection.name.value]
    : getFragmentSpreads(selection.selectionSet)
  ) ?? [];
}

// Memoized because most fragments are used by many queries
const getUsedFragmentNames = memoize((definition: DefinitionNode) => (
  "selectionSet" in definition ? getFragmentSpreads(definition.selectionSet) : []
));

/**
 * Returns the function that the generated `gql` function uses. It parses a
 * GraphQL query, mutation or fragment, and adds the definitions of all of the
 * fragments that it uses, directly or indirectly. If it's called repeatedly with
 * the same source, it returns the same object.
 *
 * This is done at runtime because the source is much smaller than the parsed
 * documents, and is quick to parse.
 */
export function createGqlParser(fragmentSources: Record<string, string>) {
  const { fragmentsByName: allFragments } = parseSource(Object.values(fragmentSources).join("\n"));

  return memoize((source: string): DocumentNode => {
    const { definitions, fragmentsByName } = parseSource(source);
    // Sets are iterated in insertion order, including what's added while iterating
    const usedDefinitions = new Set(definitions);
    for (const definition of usedDefinitions) {
      for (const name of getUsedFragmentNames(definition)) {
        const fragment = fragmentsByName[name] ?? allFragments[name];
        if (!fragment) {
          throw new Error(`Unknown GraphQL fragment: ${name}. If it was just added, run 'npm run generate'.`);
        }
        usedDefinitions.add(fragment);
      }
    }
    return { kind: Kind.DOCUMENT, definitions: [...usedDefinitions] };
  });
}
