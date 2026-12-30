import React, { useRef, useState } from "react";
import classNames from "classnames";
import { useImageUpload } from "../hooks/useImageUpload";
import { useMessages } from "../common/withMessages";
import LWDialog from "../common/LWDialog";
import { DialogTitle } from "../widgets/DialogTitle";
import { DialogContent } from "../widgets/DialogContent";
import { DialogActions } from "../widgets/DialogActions";
import Button from "@/lib/vendor/@material-ui/core/src/Button";
import { useSequenceEditor } from "./SequenceEditorContext";
import Input from "@/lib/vendor/@material-ui/core/src/Input";

const BANNER_BUTTON_CLASSES = "cursor-pointer rounded-[6px] border-none bg-image-upload px-3 py-1.5 text-[13px] font-medium text-inverted-background-text hover:bg-image-upload-hover";

/** The title a new sequence is created with, before its author names it. */
export const NEW_SEQUENCE_TITLE = "Untitled Sequence";

/**
 * The sequence title, edited in place. Saves when the field loses focus,
 * like a post title (EditTitle). An empty title isn't allowed: it reverts to
 * the last title sent to be saved.
 *
 * If a save fails, the field goes back to the last title the server took,
 * unless a later title is already queued (its own save decides) or the
 * field has been edited again since.
 */
export const SequenceTitleInput = ({ className }: { className?: string }) => {
  const { flash } = useMessages();
  const { sequence, saveSequenceNow } = useSequenceEditor();
  const [title, setTitle] = useState(sequence.title);
  const queuedTitleRef = useRef(sequence.title);
  const savedTitleRef = useRef(sequence.title);
  const latestSaveRef = useRef(0);

  const save = () => {
    const trimmed = title.trim();
    if (!trimmed) {
      setTitle(queuedTitleRef.current);
      flash("A sequence needs a title.");
      return;
    }
    if (trimmed === queuedTitleRef.current) {
      return;
    }
    queuedTitleRef.current = trimmed;
    const saveNumber = ++latestSaveRef.current;
    void saveSequenceNow({ title: trimmed }).then((saved) => {
      if (saved) {
        savedTitleRef.current = trimmed;
      } else if (saveNumber === latestSaveRef.current) {
        queuedTitleRef.current = savedTitleRef.current;
        setTitle((current) => current.trim() === trimmed ? savedTitleRef.current : current);
      }
    });
  };

  return <Input
    className={classNames(
      "-mx-1 my-0 w-full rounded-[4px] px-1 py-0.5 tracking-[inherit] text-inherit [font:inherit] focus-within:bg-grey-alpha/6! hover:bg-grey-alpha/4 [&_textarea]:placeholder:text-inverse-grey-alpha/50 [&_textarea]:placeholder:opacity-100",
      className,
    )}
    value={title}
    placeholder="Sequence title"
    multiline
    disableUnderline
    inputProps={{ "aria-label": "Sequence title" }}
    onChange={(event) => setTitle(event.target.value)}
    onBlur={save}
  />;
};

/**
 * Leaving edit mode. Everything except the description has already been
 * saved, so `requestLeave` only asks (through `confirmDialog`, which the
 * caller renders) when the description has unsaved changes. It asks the
 * description editor itself rather than trusting the live "unsaved" flag,
 * which can lag a few seconds behind typing. Every way out waits for queued
 * live saves first, so reading mode loads the chapters after they've landed.
 */
export function useDoneEditing(onDone: () => void) {
  const { saveSequenceNow, drainSaves, descriptionDraftRef } = useSequenceEditor();
  const [asking, setAsking] = useState(false);

  const leave = async () => {
    await drainSaves();
    onDone();
  };

  const saveAndLeave = async () => {
    const contents = await descriptionDraftRef.current?.getUnsavedContents();
    if (contents) {
      if (!await saveSequenceNow({ contents })) {
        setAsking(false);
        return;
      }
      descriptionDraftRef.current?.markSaved(contents);
    }
    onDone();
  };

  const leaveWithoutSaving = async () => {
    descriptionDraftRef.current?.discard();
    await leave();
  };

  const requestLeave = async () => {
    if (await descriptionDraftRef.current?.getUnsavedContents()) {
      setAsking(true);
      return;
    }
    await leave();
  };

  const confirmDialog = asking && <LWDialog open onClose={() => setAsking(false)}>
    <DialogTitle>Save your description changes?</DialogTitle>
    <DialogContent>Everything else is already saved.</DialogContent>
    <DialogActions>
      <Button onClick={() => setAsking(false)}>Keep editing</Button>
      <Button onClick={() => void leaveWithoutSaving()}>Don't save</Button>
      <Button color="primary" onClick={() => void saveAndLeave()}>Save</Button>
    </DialogActions>
  </LWDialog>;

  return { requestLeave, confirmDialog };
}

/** The "Done editing" link beside the sequence's author line. */
export const DoneEditingButton = ({ className, onDone }: { className?: string, onDone: () => void }) => {
  const { requestLeave, confirmDialog } = useDoneEditing(onDone);
  return <>
    <a className={className} onClick={() => void requestLeave()}>Done editing</a>
    {confirmDialog}
  </>;
};

export const SequenceBannerControls = () => {
  const { sequence, updateSequence } = useSequenceEditor();
  const { uploadImage } = useImageUpload({
    imageType: "bannerImageId",
    onUploadSuccess: (bannerImageId: string) => updateSequence({ bannerImageId }),
    onUploadError: (error: Error) => {
      // eslint-disable-next-line no-console
      console.error("Banner image upload failed:", error);
    },
  });

  return <div className="absolute top-4 left-4 z-sequences-page-content flex gap-2">
    <button className={classNames(BANNER_BUTTON_CLASSES, "type-comment")} onClick={uploadImage}>
      {sequence.bannerImageId ? "Change banner" : "Add banner"}
    </button>
    {sequence.bannerImageId && <button className={classNames(BANNER_BUTTON_CLASSES, "type-comment")} onClick={() => updateSequence({ bannerImageId: null })}>
      Remove banner
    </button>}
  </div>;
};
