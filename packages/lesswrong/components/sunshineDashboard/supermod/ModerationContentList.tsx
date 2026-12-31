import React from 'react';
import ModerationUserContentItem from './ModerationUserContentItem';
import type { InboxAction } from './inboxReducer';
import { isMapPin, type ModerationContentItem } from './helpers';
import { ModerationMapPinListItem } from './ModerationMapPin';
import { EMPTY_PANEL_CLASSES } from './supermodClasses';

const ModerationContentList = ({
  items,
  title,
  focusedItemId,
  runningLlmCheckId,
  appealStatusByContentId,
  dispatch,
}: {
  items: ModerationContentItem[];
  title: string;
  focusedItemId: string | null;
  runningLlmCheckId: string | null;
  appealStatusByContentId: ReadonlyMap<string, RejectionAppealStatus>;
  dispatch: React.ActionDispatch<[action: InboxAction]>;
}) => {
  return (
    <div className="h-fit overflow-y-auto border-r border-grey-alpha/20 bg-paper">
      <div className="sticky top-0 z-1 border-b border-grey-alpha/20 bg-paper px-5 py-3">
        <span className="text-[14px] font-semibold tracking-[0.5px] text-grey-600 uppercase">
          {title}
          <span className="ml-1 text-[13px] text-grey-600">({items.length})</span>
        </span>
      </div>
      {items.length === 0 ? (
        <div className={EMPTY_PANEL_CLASSES}>
          No {title.toLowerCase()}
        </div>
      ) : (
        <div>
          {items.map((item, idx) => (
            isMapPin(item)
              ? <ModerationMapPinListItem
                key={item._id}
                item={item}
                isFocused={item._id === focusedItemId}
                onOpen={() => dispatch({ type: 'OPEN_CONTENT', contentIndex: idx })}
              />
              : <ModerationUserContentItem
                key={item._id}
                item={item}
                isFocused={item._id === focusedItemId}
                isRunningLlmCheck={item._id === runningLlmCheckId}
                onOpen={() => dispatch({ type: 'OPEN_CONTENT', contentIndex: idx })}
                onReject={() => dispatch({ type: 'OPEN_CONTENT', contentIndex: idx, sidebarTab: 'reject' })}
                appealStatus={appealStatusByContentId.get(item._id)}
                dispatch={dispatch}
              />
          ))}
        </div>
      )}
    </div>
  );
};

export default ModerationContentList;
