import * as Y from 'yjs';

export const LEXICAL_ROOT_KEY = 'root';
export const RESTORE_TRANSACTION_ORIGIN = 'restore';

type ClonedValue =
  | Y.XmlText
  | Y.Text
  | LexicalXmlElement
  | Y.Map<ClonedValue>
  | Y.Array<ClonedValue>
  | string
  | number
  | boolean
  | object
  | null;

// @types/yjs defines Y.XmlElement<KV> as KV extends Record<string, string>,
// which forbids objects (which Lexical's XML representation uses instead of
// string-valued attributes) doesn't allow.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LexicalXmlElement = Y.XmlElement<Record<string, any>>;

interface DeltaOperation {
  insert: unknown;
  attributes?: Record<string, unknown>;
}

interface CopyWork {
  source: unknown;
  target: ClonedValue;
}

function assertSupportedValue(rootValue: unknown): void {
  const stack: Array<{ value: unknown; xmlChildOnly: boolean }> = [{ value: rootValue, xmlChildOnly: false }];
  while (stack.length > 0) {
    const { value, xmlChildOnly } = stack.pop()!;
    if (xmlChildOnly && !(value instanceof Y.XmlText) && !(value instanceof Y.XmlElement)) {
      throw new Error('Unsupported Y.XmlHook in restored document');
    }
    if (value instanceof Y.XmlText) {
      for (const attrValue of Object.values(value.getAttributes())) {
        stack.push({ value: attrValue, xmlChildOnly: false });
      }
      for (const op of value.toDelta() as DeltaOperation[]) {
        stack.push({ value: op.insert, xmlChildOnly: false });
      }
    } else if (value instanceof Y.Text) {
      for (const op of value.toDelta() as DeltaOperation[]) {
        stack.push({ value: op.insert, xmlChildOnly: false });
      }
    } else if (value instanceof Y.XmlElement) {
      for (const attrValue of Object.values(value.getAttributes())) {
        stack.push({ value: attrValue, xmlChildOnly: false });
      }
      for (const child of value.toArray()) {
        stack.push({ value: child, xmlChildOnly: true });
      }
    } else if (value instanceof Y.XmlHook || value instanceof Y.XmlFragment) {
      throw new Error(`Unsupported ${value.constructor.name} in restored document`);
    } else if (value instanceof Y.Map) {
      value.forEach((entry: unknown) => {
        stack.push({ value: entry, xmlChildOnly: false });
      });
    } else if (value instanceof Y.Array) {
      for (const item of value.toArray()) {
        stack.push({ value: item, xmlChildOnly: false });
      }
    } else if (value instanceof Y.AbstractType || value instanceof Y.Doc) {
      throw new Error(`Unsupported ${value.constructor.name} in restored document`);
    } else if (
      value !== null &&
      typeof value !== 'string' &&
      typeof value !== 'number' &&
      typeof value !== 'boolean' &&
      typeof value !== 'object'
    ) {
      throw new Error(`Unsupported value of type ${typeof value} in restored document`);
    }
  }
}

function createShallowValue(value: unknown, pending: CopyWork[]): ClonedValue {
  if (value instanceof Y.XmlText) {
    const shell = new Y.XmlText();
    pending.push({ source: value, target: shell });
    return shell;
  }
  if (value instanceof Y.Text) {
    const shell = new Y.Text();
    pending.push({ source: value, target: shell });
    return shell;
  }
  if (value instanceof Y.XmlElement) {
    const shell: LexicalXmlElement = new Y.XmlElement(value.nodeName);
    pending.push({ source: value, target: shell });
    return shell;
  }
  if (value instanceof Y.Map) {
    const shell = new Y.Map<ClonedValue>();
    pending.push({ source: value, target: shell });
    return shell;
  }
  if (value instanceof Y.Array) {
    const shell = new Y.Array<ClonedValue>();
    pending.push({ source: value, target: shell });
    return shell;
  }
  return value as ClonedValue;
}

/**
 * Iteratively deep-copies validated Yjs structures top-down into already-integrated
 * target containers inside a transaction, keeping Yjs integration depth bounded to
 * one level per insertion.
 */
function copyIntoIntegrated(initialWork: CopyWork[]): void {
  const stack: CopyWork[] = [...initialWork];
  while (stack.length > 0) {
    const { source, target } = stack.pop()!;
    if (source instanceof Y.XmlText && target instanceof Y.XmlText) {
      for (const [name, attrValue] of Object.entries(source.getAttributes())) {
        target.setAttribute(name, createShallowValue(attrValue, stack));
      }
      const shallowDelta = (source.toDelta() as DeltaOperation[]).map(({ insert, attributes }) => ({
        insert: createShallowValue(insert, stack),
        ...(attributes ? { attributes: { ...attributes } } : {}),
      }));
      target.applyDelta(shallowDelta, { sanitize: false });
    } else if (source instanceof Y.Text && target instanceof Y.Text) {
      const shallowDelta = (source.toDelta() as DeltaOperation[]).map(({ insert, attributes }) => ({
        insert: createShallowValue(insert, stack),
        ...(attributes ? { attributes: { ...attributes } } : {}),
      }));
      target.applyDelta(shallowDelta, { sanitize: false });
    } else if (source instanceof Y.XmlElement && target instanceof Y.XmlElement) {
      const targetEl = target as LexicalXmlElement;
      for (const [name, attrValue] of Object.entries(source.getAttributes())) {
        targetEl.setAttribute(name, createShallowValue(attrValue, stack));
      }
      const shallowChildren = source.toArray().map(
        (child) => createShallowValue(child, stack) as LexicalXmlElement | Y.XmlText
      );
      targetEl.insert(0, shallowChildren);
    } else if (source instanceof Y.Map && target instanceof Y.Map) {
      source.forEach((entry: unknown, key: string) => {
        target.set(key, createShallowValue(entry, stack));
      });
    } else if (source instanceof Y.Array && target instanceof Y.Array) {
      const shallowItems = source.toArray().map((item) => createShallowValue(item, stack));
      target.push(shallowItems);
    }
  }
}

/**
 * Replaces the Lexical content of `target` with a copy of the Lexical content
 * of `source`, as an ordinary Yjs transaction on `target`.
 *
 * This is how a restore is applied to a live document. Replacing the
 * document's stored state wholesale doesn't work: any client still holding the
 * pre-restore Y.Doc (another open tab, a collaborator, an IndexedDB cache)
 * would sync its newer history back on reconnect and undo the restore. As a
 * forward edit, the restore is newer than everything those clients have, so
 * it survives the merge.
 */
export function replaceLexicalContents(target: Y.Doc, source: Y.Doc): void {
  const targetRoot = target.get(LEXICAL_ROOT_KEY, Y.XmlText);
  const sourceRoot = source.get(LEXICAL_ROOT_KEY, Y.XmlText);
  assertSupportedValue(sourceRoot);

  const sourceAttributes = sourceRoot.getAttributes();

  target.transact(() => {
    for (const name of Object.keys(targetRoot.getAttributes())) {
      if (!(name in sourceAttributes)) {
        targetRoot.removeAttribute(name);
      }
    }
    const pending: CopyWork[] = [];
    for (const [name, value] of Object.entries(sourceAttributes)) {
      targetRoot.setAttribute(name, createShallowValue(value, pending));
    }
    targetRoot.delete(0, targetRoot.length);
    const shallowDelta = (sourceRoot.toDelta() as DeltaOperation[]).map(({ insert, attributes }) => ({
      insert: createShallowValue(insert, pending),
      ...(attributes ? { attributes: { ...attributes } } : {}),
    }));
    targetRoot.applyDelta(shallowDelta, { sanitize: false });
    copyIntoIntegrated(pending);
  }, RESTORE_TRANSACTION_ORIGIN);
}
