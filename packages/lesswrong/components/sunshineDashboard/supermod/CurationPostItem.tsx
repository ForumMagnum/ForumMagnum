import React from 'react';
import classNames from 'classnames';
import FormatDate from '@/components/common/FormatDate';

const CurationPostItem = ({post, isFocused, onFocus}: {
  post: SunshineCurationPostsListItem;
  isFocused: boolean;
  onFocus: () => void;
}) => {
  const karma = post.baseScore;
  const karmaClass = karma < 0 ? "text-error-main" : karma < 10 ? "text-grey-600" : "text-primary-main";

  const curationNotices = post.curationNotices ?? [];
  const suggesterNames = post.suggestForCuratedUsernames?.split(',').map(s => s.trim()).filter(Boolean) ?? [];

  return (
    <div
      className={classNames(
        "flex min-w-0 cursor-pointer items-center overflow-hidden border-b border-b-grey-alpha/10 px-5 py-2 transition-[background-color] duration-100 hover:bg-grey-50",
        isFocused && "border-l-[3px] border-l-primary-main bg-grey-100 pl-[17px]",
      )}
      onClick={onFocus}
    >
      <div className={classNames("mr-4 min-w-[30px] shrink-0 text-center text-[13px]", karmaClass)}>
        {karma}
      </div>
      <div className="mr-4 min-w-0 truncate text-[14px] font-medium text-grey-900">
        {post.title}
      </div>
      <div className="ml-auto max-w-[120px] flex-1 truncate text-right text-[13px] text-grey-500">
        {post.user?.displayName ?? 'Unknown'}
      </div>
      <div className="mx-2 flex shrink-0 flex-wrap gap-1">
        {curationNotices.map(notice => (
          <span key={notice._id} className="bg-primary-translucent px-1.5 py-px text-[11px] whitespace-nowrap text-primary-main">
            {notice.user?.displayName ?? 'Curator'}
          </span>
        ))}
        {suggesterNames.map(name => (
          <span key={name} className="bg-grey-alpha/8 px-1.5 py-px text-[11px] whitespace-nowrap text-grey-alpha/60">
            {name}
          </span>
        ))}
      </div>
      <div className="w-6 shrink-0 text-center text-[13px] text-grey-600">
        <FormatDate date={post.postedAt} />
      </div>
    </div>
  );
};

export default CurationPostItem;
