import React, { useState } from "react";
import { SEQUENCE_EDITOR_BUTTON_CLASSES, SEQUENCE_EDITOR_BUTTON_SECONDARY_CLASSES, SEQUENCE_EDITOR_BUTTON_PRIMARY_CLASSES } from "./editorButtonStyles";
import ForumIcon from "../common/ForumIcon";
import { useSequenceEditor } from "./SequenceEditorContext";
import type { SaveStatus } from "./useSequentialSaveQueue";
import SequenceSettingsDialog from "./SequenceSettingsDialog";
import SequenceDeleteDialog from "./SequenceDeleteDialog";
import { useDoneEditing } from "./SequenceEditHeader";
import classNames from 'classnames';

const statusLabels: Record<SaveStatus, string> = {
  idle: "",
  saving: "Saving…",
  saved: "Saved",
  error: "",
};

/**
 * The bar fixed to the bottom of the page in edit mode: Done editing and
 * the save status on the left, then the settings button, and Publish or Move
 * to Drafts. Like the account settings
 * page, the status says nothing until something saves, then "Saving…" and
 * "Saved"; a failed save is reported by the save queue's flash message. Those two include any
 * unsaved description changes in the same update, so the two can't get out
 * of step. Its dialogs are rendered here rather than through openDialog so
 * they stay inside the sequence editor's context.
 */
const SequenceEditBottomBar = ({ onDone }: { onDone: () => void }) => {
  const { sequence, saveStatus, saveSequenceNow, descriptionDraftRef } = useSequenceEditor();
  const { requestLeave, confirmDialog } = useDoneEditing(onDone);
  const [isChangingStatus, setIsChangingStatus] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const setDraft = async (draft: boolean) => {
    setIsChangingStatus(true);
    try {
      const unsavedContents = await descriptionDraftRef.current?.getUnsavedContents();
      const saved = await saveSequenceNow({ draft, ...(unsavedContents ? { contents: unsavedContents } : {}) });
      if (unsavedContents && saved) {
        descriptionDraftRef.current?.markSaved(unsavedContents);
      }
    } finally {
      setIsChangingStatus(false);
    }
  };

  return <div className="fixed bottom-4 left-1/2 z-[calc(--theme(--z-index-header)-1)] flex h-14 w-[calc(100%_-_32px)] max-w-section -translate-x-1/2 items-center justify-between gap-2 rounded-[12px] border border-grey-alpha/12 bg-panel-default py-0 pr-3 pl-5 shadow-[0_4px_16px_--alpha(var(--lw-color-grey-alpha)/12%)] max-sm:bottom-0 max-sm:w-full max-sm:rounded-none max-sm:border-r-0 max-sm:border-l-0 max-sm:pb-[env(safe-area-inset-bottom,0px)]">
    {settingsOpen && <SequenceSettingsDialog
      onClose={() => setSettingsOpen(false)}
      onDelete={() => {
        setSettingsOpen(false);
        setDeleteOpen(true);
      }}
    />}
    {deleteOpen && <SequenceDeleteDialog onClose={() => setDeleteOpen(false)} />}
    {confirmDialog}
    <div className="flex min-w-0 items-center gap-3">
      <button className={classNames(SEQUENCE_EDITOR_BUTTON_CLASSES, SEQUENCE_EDITOR_BUTTON_SECONDARY_CLASSES)} onClick={() => void requestLeave()}>
        Done editing
      </button>
      <span className="text-[13px] text-grey-alpha/55">
        {statusLabels[saveStatus]}
      </span>
    </div>
    <div className="flex items-center gap-2">
      <button className="flex size-[38px] cursor-pointer items-center justify-center rounded-full border border-grey-alpha/16 bg-panel-default text-grey-alpha/75 hover:border-grey-alpha/25 hover:text-grey-alpha/96" onClick={() => setSettingsOpen(true)} title="Settings">
        <ForumIcon icon="Settings" className="[--icon-size:18px]" />
      </button>
      {sequence.draft
        ? <button className={classNames(SEQUENCE_EDITOR_BUTTON_CLASSES, SEQUENCE_EDITOR_BUTTON_PRIMARY_CLASSES)} disabled={isChangingStatus} onClick={() => setDraft(false)}>
            {isChangingStatus ? "Publishing…" : "Publish"}
          </button>
        : <button className={classNames(
          SEQUENCE_EDITOR_BUTTON_CLASSES,
          SEQUENCE_EDITOR_BUTTON_SECONDARY_CLASSES,
        )} disabled={isChangingStatus} onClick={() => setDraft(true)}>
            {isChangingStatus ? "Saving…" : "Move to Drafts"}
          </button>
      }
    </div>
  </div>;
};

export default SequenceEditBottomBar;
