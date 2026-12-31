import React from 'react';
import classNames from 'classnames';
import FormatDate from '@/components/common/FormatDate';
import { FOCUSED_LIST_ITEM_CLASSES, getKarmaColorClass, LIST_ITEM_CLASSES } from './supermodClasses';

const CurationPostItem = ({post, isFocused, onFocus}: {
  post: SunshineCurationPostsListItem;
  isFocused: boolean;
  onFocus: () => void;
}) => {
  const karma = post.baseScore;
  const karmaClass = getKarmaColorClass(karma);

  const curationNotices = post.curationNotices ?? [];
  const suggesterNames = post.suggestForCuratedUsernames?.split(',').map(s => s.trim()).filter(Boolean) ?? [];

  return (
    <div
      className={classNames(LIST_ITEM_CLASSES, "py-2!", isFocused && FOCUSED_LIST_ITEM_CLASSES)}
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
