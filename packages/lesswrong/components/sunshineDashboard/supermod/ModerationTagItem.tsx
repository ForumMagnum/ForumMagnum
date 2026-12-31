import React from 'react';
import classNames from 'classnames';
import FormatDate from '@/components/common/FormatDate';
import { FOCUSED_LIST_ITEM_CLASSES, LIST_ITEM_CLASSES } from './supermodClasses';

const ModerationTagItem = ({
  tag,
  isFocused,
  onFocus,
}: {
  tag: SunshineTagFragment;
  isFocused: boolean;
  onFocus: () => void;
}) => {
  return (
    <div
      className={classNames(LIST_ITEM_CLASSES, isFocused && FOCUSED_LIST_ITEM_CLASSES)}
      onClick={onFocus}
    >
      <div className="mr-3 w-[120px] shrink-0 truncate text-[15px] font-medium text-grey-900">
        {tag.user?.displayName ?? 'Unknown'}
      </div>
      <div className="mr-3 min-w-7 shrink-0 text-right text-[13px] text-grey-600" title="Posts with this wikitag">
        {tag.postCount}
      </div>
      <div className="mr-3 min-w-0 flex-1 overflow-hidden">
        <div className="mb-1 truncate text-[14px] font-medium text-grey-900">
          {tag.name}
        </div>
        {tag.description?.plaintextDescription && (
          <div className="truncate text-[13px] text-grey-600">
            {tag.description.plaintextDescription}
          </div>
        )}
      </div>
      <div className="w-6 shrink-0 text-center text-[13px] text-grey-600">
        <FormatDate date={tag.createdAt} />
      </div>
    </div>
  );
};

export default ModerationTagItem;
