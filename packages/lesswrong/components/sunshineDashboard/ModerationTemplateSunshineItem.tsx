import React, { useState } from 'react';
import LWTooltip from '../common/LWTooltip';
import { ModerationTemplatesForm } from '../moderationTemplates/ModerationTemplateForm';
import BasicFormStyles from '../form-components/BasicFormStyles';
import { ContentItemBody } from '../contents/ContentItemBody';
import classNames from 'classnames';
import { useLocation } from '../../lib/routeUtil';
import ContentStyles from '../common/ContentStyles';
import ForumIcon from '../common/ForumIcon';
import type { DragHandleProps } from '../form-components/sortableList';

const ACTION_BUTTON_CLASSES = "flex cursor-pointer items-center hover:opacity-70";
const ACTION_ICON_CLASSES = "p-1 opacity-0 [--icon-size:22px] group-hover/template-item:opacity-50 hover:opacity-100!";

export const ModerationTemplateSunshineItem = ({template, onTemplateClick, highlighted, selected, checked, dragHandleProps, onHide, onUnhide}: {
  template: ModerationTemplateFragment,
  onTemplateClick: (template: ModerationTemplateFragment) => void,
  highlighted?: boolean,
  selected?: boolean,
  // Omit to hide the checkbox
  checked?: boolean,
  dragHandleProps?: DragHandleProps,
  onHide?: (template: ModerationTemplateFragment) => void,
  onUnhide?: (template: ModerationTemplateFragment) => void,
}) => {
  const [edit, setEdit] = useState<boolean>(false);
  const {hash} = useLocation();

  if (edit) {
    return (
        <div className={classNames(
          "my-4 bg-panel-default p-4 type-body2",
          hash === `#${template._id}` ? "border-2 border-grey-alpha/50" : "border border-[light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))]",
          template.deleted && "text-grey-500",
        )}>
          <BasicFormStyles>
            <ModerationTemplatesForm
              initialData={template}
              hideMetadataFields
              onSuccess={() => setEdit(false)}
              onCancel={() => setEdit(false)}
            />
          </BasicFormStyles>
        </div>
    );
  }

  return (
    <LWTooltip
      tooltip={false}
      placement="left-start"
      // Pushes the card left past the sidebar section's padding, so its
      // right edge clears the column boundary rather than overlapping the list
      distance={13}
      // Not inline-block, so the row fills the sidebar width
      As="div"
      inlineBlock={false}
      title={
        <ContentStyles contentType="comment" className={classNames(
          "max-w-[400px] rounded-sm border border-grey-alpha/40 bg-panel-default p-4",
          // Large soft halo so the preview is readable over the busy page behind it
          "shadow-[0_0_200px_200px_--alpha(var(--lw-color-grey-alpha)/3%)]",
          // Crop the halo at the card's right edge so it doesn't dim the sidebar
          // column the card floats next to. 500px comfortably exceeds the shadow's
          // blur+spread (400px), so the other three sides show no hard edge. Assumes
          // the card stays on the left of its row (left-start only flips to the
          // right if there's no room on the left, which this layout doesn't hit).
          "[clip-path:inset(-500px_0_-500px_-500px)]",
          // The comment ContentStyles on this element add vertical margins, which
          // push the card out of flush left-start alignment with the hovered row.
          "my-0",
        )}>
          <ContentItemBody
            dangerouslySetInnerHTML={{__html: template.contents?.html ?? ''}}
          />
        </ContentStyles>
      }
    >
      <div
        className={classNames(
          "ModerationTemplateSunshineItem-templateItem group/template-item relative flex w-full cursor-pointer items-center justify-between gap-0.5 py-0.5 pr-0.5 pl-6 hover:bg-grey-alpha/10",
          highlighted && "font-semibold",
          selected && "bg-grey-alpha/10",
        )}
        onClick={() => onTemplateClick(template)}
      >
        {dragHandleProps && (
          <span
            className="absolute top-1/2 left-[5px] flex -translate-y-1/2 cursor-grab items-center text-inherit opacity-0 group-hover/template-item:opacity-50 hover:opacity-100!"
            ref={dragHandleProps.ref}
            {...dragHandleProps.attributes}
            {...dragHandleProps.listeners}
            onClick={(e) => e.stopPropagation()}
          >
            <ForumIcon icon="DragIndicator" className="[--icon-size:16px]" />
          </span>
        )}
        {checked !== undefined && (
          <span className={classNames(
            "ModerationTemplateSunshineItem-checkbox mr-1 flex size-3 shrink-0 items-center justify-center rounded-[2px] border",
            checked ? "border-grey-800" : "border-grey-400",
          )}>
            {checked && <ForumIcon icon="Check" className="text-grey-800 [--icon-size:11px]" />}
          </span>
        )}
        <span className="min-w-0 flex-1">{template.name}</span>
        <span className="ml-2 flex shrink-0 items-center">
          {onHide && (
            <LWTooltip title="Hide this template for you. Other admins will still see it" placement="top">
              <a
                className={ACTION_BUTTON_CLASSES}
                onClick={(e) => {
                  e.stopPropagation();
                  onHide(template);
                }}
              >
                <ForumIcon icon="NarrowArrowDown" className={ACTION_ICON_CLASSES} />
              </a>
            </LWTooltip>
          )}
          {onUnhide && (
            <LWTooltip title="Unhide this template" placement="top">
              <a
                className={ACTION_BUTTON_CLASSES}
                onClick={(e) => {
                  e.stopPropagation();
                  onUnhide(template);
                }}
              >
                <ForumIcon icon="NarrowArrowUp" className={ACTION_ICON_CLASSES} />
              </a>
            </LWTooltip>
          )}
          <LWTooltip title="Edit this template" placement="top">
            <a
              className={ACTION_BUTTON_CLASSES}
              onClick={(e) => {
                e.stopPropagation();
                setEdit(true);
              }}
            >
              <ForumIcon icon="Edit" className={ACTION_ICON_CLASSES} />
            </a>
          </LWTooltip>
        </span>
      </div>
    </LWTooltip>
  );
};
