import React, { useEffect, useMemo, useState } from "react";
import Input from "@/lib/vendor/@material-ui/core/src/Input";
import AutoSavedEditorField from "../editor/AutoSavedEditorField";
import ForumIcon from "../common/ForumIcon";
import LWTooltip from "../common/LWTooltip";
import SequenceEditMenu from "./SequenceEditMenu";
import type { ChapterDescription, EditableChapter } from "./sequenceStructure";

/**
 * One chapter in the sequence editor: its title, description, menu and delete
 * button, then its posts (passed as children). The title and description
 * save when they lose focus.
 */
const SequenceEditChapter = ({
  chapter,
  canMoveUp,
  canMoveDown,
  canDelete,
  isOnlyChapter,
  autoFocusTitle,
  onTitleChange,
  onDescriptionCommit,
  onMove,
  onDelete,
  children,
}: {
  chapter: EditableChapter,
  canMoveUp: boolean,
  canMoveDown: boolean,
  canDelete: boolean,
  isOnlyChapter: boolean,
  autoFocusTitle: boolean,
  onTitleChange: (title: string) => void,
  onDescriptionCommit: (description: ChapterDescription) => Promise<boolean>,
  onMove: (direction: "up" | "down") => void,
  onDelete: () => void,
  children: React.ReactNode,
}) => {
  const [title, setTitle] = useState(chapter.title ?? "");
  useEffect(() => setTitle(chapter.title ?? ""), [chapter.title]);
  const descriptionDocument = useMemo(
    () => ({ _id: chapter._id, contents: chapter.description }),
    [chapter._id, chapter.description],
  );

  const deleteTooltip = canDelete
    ? (isOnlyChapter ? "Remove chapter (keeps its posts)" : "Delete chapter")
    : "Move or remove this chapter's posts first";

  return <div className="mt-7">
    <div className="flex items-center gap-1">
      <Input
        className="-mx-1 my-0 min-w-0 grow rounded-[4px] px-1 py-0.5 [font-family:inherit] text-inherit focus-within:bg-grey-alpha/6! hover:bg-grey-alpha/4 [&_input]:m-0 [&_input]:font-serif [&_input]:text-[18.2px] [&_input]:text-grey-800! [&_input]:uppercase"
        value={title}
        placeholder="Chapter title"
        autoFocus={autoFocusTitle}
        disableUnderline
        onChange={(event) => setTitle(event.target.value)}
        onBlur={() => onTitleChange(title)}
      />
      <SequenceEditMenu
        label="Chapter options"
        items={[
          { title: "Move chapter up", onClick: () => onMove("up"), disabled: !canMoveUp },
          { title: "Move chapter down", onClick: () => onMove("down"), disabled: !canMoveDown },
        ]}
      />
      <LWTooltip title={deleteTooltip}>
        <button className="flex cursor-pointer rounded-[4px] border-none bg-transparent p-1 text-grey-alpha/40 hover:enabled:bg-grey-alpha/5 hover:enabled:text-grey-alpha/85 disabled:cursor-default disabled:opacity-40" disabled={!canDelete} onClick={onDelete} aria-label={deleteTooltip}>
          <ForumIcon icon="Close" className="[--icon-size:16px]" />
        </button>
      </LWTooltip>
    </div>
    <div className="mt-2">
      <AutoSavedEditorField
        document={descriptionDocument}
        fieldName="contents"
        collectionName="Chapters"
        hintText="Add chapter description"
        commentEditor
        commentStyles={false}
        hideControls
        fitToContent
        onCommit={onDescriptionCommit}
      />
    </div>
    <div className="mt-2">
      {children}
    </div>
  </div>;
};

export default SequenceEditChapter;
