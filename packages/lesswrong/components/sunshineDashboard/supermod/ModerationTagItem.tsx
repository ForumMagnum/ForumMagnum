import React from 'react';
import classNames from 'classnames';
import FormatDate from '@/components/common/FormatDate';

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
      className={classNames(
        "flex min-w-0 cursor-pointer items-center overflow-hidden border-b border-b-grey-alpha/10 px-5 py-3 transition-[background-color] duration-100 hover:bg-grey-50",
        // 20 - 3 to account for border
        isFocused && "border-l-[3px] border-l-primary-main bg-grey-100 pl-[17px]",
      )}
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
