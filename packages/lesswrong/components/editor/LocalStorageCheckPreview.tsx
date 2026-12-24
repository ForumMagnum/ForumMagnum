import type { EditorContents } from './Editor';
import { htmlToTextDefault } from '@/lib/htmlToText';

const LocalStorageCheckPreview = ({restorableDocument, newPostRestorableDocument}: {
  restorableDocument: EditorContents|null
  newPostRestorableDocument: EditorContents|null
}) => {
  const displayedRestore = restorableDocument ? htmlToTextDefault(restorableDocument.value ?? '') : null;
  const legacyRestored = newPostRestorableDocument ? htmlToTextDefault(newPostRestorableDocument.value ?? '') : null;

  return displayedRestore || legacyRestored;
}

export default LocalStorageCheckPreview;
