import type { EditorContents } from './Editor';
import { htmlToTextDefault } from '@/lib/htmlToText';

const LocalStorageCheckPreview = ({ contents }: { contents: EditorContents|null }) => {
  return contents && htmlToTextDefault(contents.value ?? '');
}

export default LocalStorageCheckPreview;
