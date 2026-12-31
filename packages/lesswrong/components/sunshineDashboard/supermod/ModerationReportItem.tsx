import React from 'react';
import classNames from 'classnames';
import FormatDate from '@/components/common/FormatDate';
import { getReportSubject } from './reports';
import { FOCUSED_LIST_ITEM_CLASSES, LIST_ITEM_CLASSES } from './supermodClasses';

const ModerationReportItem = ({
  report,
  isFocused,
  onFocus,
}: {
  report: UnclaimedReportsList;
  isFocused: boolean;
  onFocus: () => void;
}) => {
  const subject = getReportSubject(report);

  return (
    <div
      className={classNames(LIST_ITEM_CLASSES, isFocused && FOCUSED_LIST_ITEM_CLASSES)}
      onClick={onFocus}
    >
      <div className="mr-3 w-[120px] shrink-0 truncate text-[15px] font-medium text-grey-900">
        {subject.author?.displayName ?? 'Unknown'}
      </div>
      <div className="mr-3 min-w-0 flex-1 overflow-hidden">
        <div className="mb-1 truncate text-[14px] font-medium text-grey-900">
          {subject.title}
        </div>
        <div className="truncate text-[13px] text-grey-600">
          {report.description ? `"${report.description}"` : 'No reason given'} – {report.user?.displayName ?? 'Unknown'}
        </div>
      </div>
      {report.reportedAsSpam && <span className="mr-2 bg-error-light px-1.5 py-px text-[11px] whitespace-nowrap text-error-contrast-text">Spam</span>}
      <span className="mr-2 bg-grey-alpha/8 px-1.5 py-px text-[11px] whitespace-nowrap text-grey-alpha/60">{subject.kind}</span>
      <div className="w-6 shrink-0 text-center text-[13px] text-grey-600">
        <FormatDate date={report.createdAt} />
      </div>
    </div>
  );
};

export default ModerationReportItem;
