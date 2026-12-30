import React, { useState } from 'react';
import classNames from 'classnames';
import LWTooltip from "../common/LWTooltip";
import LoadMore from "../common/LoadMore";
import ForumIcon from "../common/ForumIcon";
import KeystrokeDisplay from "@/components/sunshineDashboard/supermod/KeystrokeDisplay";
import { TAG_CHIP_CLASSES } from '@/components/tagging/tagChipStyles';

export interface ChecklistTag {
  _id: string;
  name: string;
  shortName: string | null;
  parentTag?: ChecklistTag;
}

interface TagsChecklistItem {
  tag: ChecklistTag,
  selected: boolean,
}

const TagsChecklist = ({onTagSelected = () => {}, onTagRemoved = () => {}, selectedTagIds: selectedTagIds = [], tags, displaySelected = "hide", tooltips = true, truncate = false, smallText = false, shortNames = false, keyboardShortcuts}: {
  onTagSelected?: (
    tag: { tagId: string; tagName: string; parentTagId?: string },
    existingTagIds: Array<string>
  ) => void;
  onTagRemoved?: (tag: { tagId: string; tagName: string; parentTagId?: string }, existingTagIds: Array<string>) => void;
  selectedTagIds?: Array<string | undefined>;
  tags: Pick<TagFragment, "_id" | "name" | "shortName">[];
  displaySelected?: "highlight" | "hide";
  tooltips?: boolean;
  truncate?: boolean;
  smallText?: boolean,
  shortNames?: boolean,
  keyboardShortcuts?: Record<string, string>,
}) => {
  const [loadMoreClicked, setLoadMoreClicked] = useState(false);

  const getTagsToDisplay = (): TagsChecklistItem[] => {
    if (displaySelected === "hide") {
      return tags
        .filter((tag) => !selectedTagIds.includes(tag._id))
        .map((tag) => ({ tag, selected: false }));
    } else {
      return tags.map((tag) => ({ tag, selected: selectedTagIds.includes(tag._id) }));
    }
  };

  const actuallyTruncate = truncate && !loadMoreClicked;

  const allRelevantTags = getTagsToDisplay();
  const selectedTags = allRelevantTags.filter((tag) => tag.selected);

  let tagsToDisplay = allRelevantTags;
  // The first 5 tags can always be displayed if the list is truncated.
  // If another tag beyond this is selected, it should be added to the front of the list.
  if (actuallyTruncate) {
    const initialTagsToDisplay = allRelevantTags.slice(0, 5);
    const selectedHiddenTags = selectedTags.filter((tag) => !initialTagsToDisplay.includes(tag));

    // Add hidden tags to the front of the list
    tagsToDisplay = selectedHiddenTags.length > 0 ? selectedHiddenTags.concat(initialTagsToDisplay) : initialTagsToDisplay;
  }
  const shouldDisplayLoadMore = actuallyTruncate && tagsToDisplay.length < allRelevantTags.length;
  const numHidden = allRelevantTags.length - tagsToDisplay.length;

  const handleOnTagSelected = (tag: AnyBecauseTodo, existingTagIds: AnyBecauseTodo) => onTagSelected({ tagId: tag._id, tagName: tag.name, parentTagId: tag.parentTag?._id }, existingTagIds)
  const handleOnTagRemoved = (tag: AnyBecauseTodo, existingTagIds: AnyBecauseTodo) => onTagRemoved({ tagId: tag._id, tagName: tag.name, parentTagId: tag.parentTag?._id }, existingTagIds)

  const getTagName = ({tag}: TagsChecklistItem) => smallText || shortNames
    ? tag.shortName ?? tag.name
    : tag.name;

  return (
    <>
      {tagsToDisplay?.map((tagChecklistItem, i) => {
        const shortcut = keyboardShortcuts?.[tagChecklistItem.tag._id];
        
        return tagChecklistItem.selected ? (
          <div
            key={tagChecklistItem.tag._id}
            className={classNames(
              "TagsChecklist-selectedTag relative inline-flex cursor-default items-baseline gap-x-1 rounded-sm border border-grey-200 bg-grey-200 px-1.5 py-[5px] font-normal text-slightly-intense2 type-content-numerals",
              smallText && "mb-0 pt-px pb-0.5 text-[12px]",
              i === tagsToDisplay.length - 1 && "TagsChecklist-finalTag mr-2",
            )}
          >
            {getTagName(tagChecklistItem)}
            {shortcut ? (
              <KeystrokeDisplay keystroke={shortcut} withMargin />
            ) : null}
            <button
              className={classNames(
                "w-[15px] bg-transparent text-inherit hover:opacity-50 [&_svg]:absolute [&_svg]:right-1.5 [&_svg]:size-[13px]",
                smallText ? "[&_svg]:top-0.5" : "[&_svg]:top-[7px]",
              )}
              onClick={() => handleOnTagRemoved(tagChecklistItem.tag, selectedTagIds)}
            >
              <ForumIcon icon="Close" />
            </button>
          </div>
        ) : (
          <LWTooltip
            key={tagChecklistItem.tag._id}
            disabled={!tooltips}
            title={
              <div>
                Click to assign <em>{tagChecklistItem.tag.name}</em> {"wikitag"}
                {!!tagChecklistItem.tag.parentTag && <span>. Its parent {"wikitag"} <em>{tagChecklistItem.tag.parentTag.name}</em> will also be assigned automatically</span>}
              </div>
            }
            hideOnTouchScreens
          >
            <div
              className={classNames(
                TAG_CHIP_CLASSES,
                "TagsChecklist-tag border-grey-alpha/8 text-grey-500 hover:border-grey-300 hover:text-grey-800",
                smallText && "mb-0 pt-px pb-0.5 text-[12px]",
                i === tagsToDisplay.length - 1 && "TagsChecklist-finalTag mr-2",
                shortcut && "relative inline-flex items-baseline",
              )}
              onClick={() => handleOnTagSelected(tagChecklistItem.tag, selectedTagIds)}
            >
              {getTagName(tagChecklistItem)}
              {shortcut ? (
                <KeystrokeDisplay keystroke={shortcut} withMargin />
              ) : null}
            </div>
          </LWTooltip>
        );
      })}
      {shouldDisplayLoadMore && <LoadMore
        message={`${numHidden} more`}
        loadMore={() => setLoadMoreClicked(true)}
        className={classNames("whitespace-nowrap text-grey-500!", smallText && "text-[13px] font-semibold")}
      />}
    </>
  );
};


export default TagsChecklist


