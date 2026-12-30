import React from 'react';
import classNames from 'classnames';
import FormatDate from '@/components/common/FormatDate';
import { getReportSubject } from './reports';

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
      className={classNames(
        "flex min-w-0 cursor-pointer items-center overflow-hidden border-b border-b-grey-alpha/10 px-5 py-3 transition-[background-color] duration-100 hover:bg-grey-50",
        // 20 - 3 to account for border
        isFocused && "border-l-[3px] border-l-primary-main bg-grey-100 pl-[17px]",
      )}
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
