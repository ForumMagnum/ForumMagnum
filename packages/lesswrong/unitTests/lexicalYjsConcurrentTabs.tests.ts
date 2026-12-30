import { $createParagraphNode, $createTextNode, $getRoot, $isElementNode, createEditor, type LexicalEditor } from 'lexical';
import { createBinding, syncLexicalUpdateToYjs, syncYjsChangesToLexical, type Provider } from '@lexical/yjs';
import * as Y from 'yjs';

interface EditorTab {
  editor: LexicalEditor
  doc: Y.Doc
}

const mockProvider: Provider = {
  awareness: {
    getLocalState: () => null,
    getStates: () => new Map(),
    off: () => {},
    on: () => {},
    setLocalState: () => {},
    setLocalStateField: () => {},
  },
  connect: () => {},
  disconnect: () => {},
  off: () => {},
  on: () => {},
};

function throwError(error: Error) {
  throw error;
}

function openTab(): EditorTab {
  const editor = createEditor({ onError: throwError });
  const doc = new Y.Doc();
  const binding = createBinding(editor, mockProvider, 'main', doc, new Map([['main', doc]]));

  binding.root.getSharedType().observeDeep((events, transaction) => {
    if (transaction.origin !== binding) {
      syncYjsChangesToLexical(binding, mockProvider, events, false, () => {});
    }
  });
  editor.registerUpdateListener(({ prevEditorState, editorState, dirtyElements, dirtyLeaves, normalizedNodes, tags }) => {
    syncLexicalUpdateToYjs(binding, mockProvider, prevEditorState, editorState, dirtyElements, dirtyLeaves, normalizedNodes, tags);
  });
  return { editor, doc };
}

async function commitPendingUpdates() {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

function sendChanges(from: EditorTab, to: EditorTab) {
  Y.applyUpdate(to.doc, Y.encodeStateAsUpdate(from.doc, Y.encodeStateVector(to.doc)));
}

async function syncTabs(a: EditorTab, b: EditorTab) {
  for (let i = 0; i < 2; i++) {
    sendChanges(a, b);
    sendChanges(b, a);
    await commitPendingUpdates();
  }
}

function appendParagraph({ editor }: EditorTab, text: string) {
  editor.update(() => {
    $getRoot().append($createParagraphNode().append($createTextNode(text)));
  });
}

function appendToParagraph({ editor }: EditorTab, index: number, text: string) {
  editor.update(() => {
    const paragraph = $getRoot().getChildAtIndex(index);
    if (!$isElementNode(paragraph)) throw new Error(`No paragraph at index ${index}`);
    paragraph.append($createTextNode(text));
  });
}

function getParagraphs({ editor }: EditorTab): string[] {
  return editor.getEditorState().read(() => $getRoot().getChildren().map((node) => node.getTextContent()));
}

describe('Editing a Lexical document in two tabs', () => {
  it("doesn't duplicate the document when both tabs resync it at once", async () => {
    const tabA = openTab();
    const tabB = openTab();
    ['one', 'two', 'three'].forEach((text) => appendParagraph(tabA, text));
    await commitPendingUpdates();
    await syncTabs(tabA, tabB);

    // A remote change that lands in the same batch as a local one keeps the
    // local one from being written to Yjs, so each tab's Lexical state is now
    // ahead of its Yjs state.
    appendToParagraph(tabA, 0, ' (edited in A)');
    appendToParagraph(tabB, 1, ' (edited in B)');
    await commitPendingUpdates();
    appendParagraph(tabA, 'skipped in A');
    appendParagraph(tabB, 'skipped in B');
    sendChanges(tabA, tabB);
    sendChanges(tabB, tabA);
    await commitPendingUpdates();

    appendParagraph(tabA, 'last from A');
    appendParagraph(tabB, 'last from B');
    await commitPendingUpdates();
    await syncTabs(tabA, tabB);

    expect(getParagraphs(tabA)).toEqual(getParagraphs(tabB));
    expect(getParagraphs(tabA).sort()).toEqual([
      'last from A', 'last from B', 'one (edited in A)',
      'skipped in A', 'skipped in B', 'three', 'two (edited in B)',
    ]);
  });
});
