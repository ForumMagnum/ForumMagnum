import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { EditorContents, getEditorsForUser } from './Editor';
import { useCurrentUser } from '../common/withUser';
import { isEmptyEditorMarkup } from '@/lib/editor/utils';
import ForumIcon from "../common/ForumIcon";
import { useEffectOnce } from '../hooks/useEffectOnce';

const LocalStorageCheckPreview = dynamic(() => import('./LocalStorageCheckPreview'), { ssr: false });

type RestorableState = {
  savedDocument: EditorContents,
}
const restorableStateHasMetadata = (savedState: any) => {
  return typeof savedState === "object"
}
type GetLocalStorageHandlers = (editorType?: string) => any;

const getRestorableState = (currentUser: UsersCurrent|null, getLocalStorageHandlers: GetLocalStorageHandlers): RestorableState|null => {
  const editors = getEditorsForUser(currentUser)

  for (const editorType of editors) {
    const savedState = getLocalStorageHandlers(editorType).get();
    if (savedState) {
      if (restorableStateHasMetadata(savedState)) {
        // Skip corrupt saved states that are missing an editor type
        if (savedState.type) {
          return {
            savedDocument: savedState,
          }
        }
        continue;
      }
      return {
        savedDocument: {type: editorType, value: savedState}
      }
    }
  }
  return null;
};

const isSameContents = (a: EditorContents, b: EditorContents) => a.type === b.type && a.value === b.value;

/**
 * Whether a backup has nothing in it to restore. Only the markup of an emptied
 * editor counts as nothing, so that content without text, such as an embedded
 * video or a poll, is still offered.
 */
const hasNothingToRestore = (contents: EditorContents) => {
  return typeof contents.value !== 'string' || isEmptyEditorMarkup(contents.value);
};

type LocalStorageCheckProps = {
  /** What the editor opened with, e.g. the saved contents. */
  currentContents: EditorContents,
  getLocalStorageHandlers: GetLocalStorageHandlers,
  onRestore: (newState: EditorContents) => void,
  getNewPostLocalStorageHandlers: GetLocalStorageHandlers,
  onRestoreNewPostLegacy: (newState: EditorContents) => void,
}

const LocalStorageCheck = (props: LocalStorageCheckProps) => {
  const {currentContents, getLocalStorageHandlers, getNewPostLocalStorageHandlers} = props;
  const [restorableState, setRestorableState] = useState<{restorableState: RestorableState|null, newPostRestorableState: RestorableState|null} | null>(null);
  const currentUser = useCurrentUser();
  
  useEffectOnce(() => {
    const backup = getRestorableState(currentUser, getLocalStorageHandlers);
    // A backup identical to what the editor already has (e.g. of text that
    // was then saved), or of an emptied editor, has nothing to restore.
    const restorableState = backup && !isSameContents(backup.savedDocument, currentContents) && !hasNothingToRestore(backup.savedDocument) ? backup : null;
    const newPostRestorableState = getRestorableState(currentUser, getNewPostLocalStorageHandlers);
    if (restorableState || newPostRestorableState) {
      setRestorableState({
        restorableState,
        newPostRestorableState,
      });
    }
  });

  const restorableDocument = restorableState?.restorableState?.savedDocument ?? null;
  const newPostRestorableDocument = restorableState?.newPostRestorableState?.savedDocument ?? null;
  
  if (!restorableDocument && !newPostRestorableDocument)
    return null;

  return <LocalStorageCheckVisible
    {...props} restorableDocument={restorableDocument} newPostRestorableDocument={newPostRestorableDocument}
    clearRestorableState={() => setRestorableState(null)}
  />
}

const LocalStorageCheckVisible = (props: LocalStorageCheckProps & {
  restorableDocument: EditorContents|null
  newPostRestorableDocument: EditorContents|null
  clearRestorableState: () => void
}) => {
  const {onRestore, onRestoreNewPostLegacy, restorableDocument, newPostRestorableDocument, clearRestorableState} = props;

  return <div className="LocalStorageCheck-root mb-2 flex items-center justify-between gap-x-2.5 rounded-[4px] bg-primary-translucent px-2 py-2.5 font-sans text-[14px] leading-[18px] font-medium text-primary-alert [&_a]:hover:text-primary-dark [&_a]:hover:opacity-100">
    <div>
      <a className="pr-0.5 pl-1.5 whitespace-nowrap text-primary-alert" onClick={() => {
        clearRestorableState();
        if (restorableDocument) {
          onRestore(restorableDocument);
        } else if (newPostRestorableDocument) {
          onRestoreNewPostLegacy(newPostRestorableDocument);
        } else {
          // eslint-disable-next-line no-console
          console.error("Error restoring from localStorage");
        }
      }}>Restore Autosave</a>
    </div>
    <div className="max-h-[1.5em] overflow-hidden px-1 py-0 text-[1.1rem] leading-[1.5em] text-grey-500">
      <LocalStorageCheckPreview contents={restorableDocument ?? newPostRestorableDocument}/>
    </div>

    <ForumIcon icon="Close" className="ml-auto cursor-pointer [--icon-size:16px] hover:text-primary-dark" onClick={() => clearRestorableState()}/>
  </div>
}

export default LocalStorageCheck;


