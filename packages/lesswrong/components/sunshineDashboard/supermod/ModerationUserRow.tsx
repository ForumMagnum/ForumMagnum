import React from 'react';
import classNames from 'classnames';
import FormatDate from '@/components/common/FormatDate';
import FlagIcon from '@/lib/vendor/@material-ui/icons/src/Flag';
import DescriptionIcon from '@/lib/vendor/@material-ui/icons/src/Description'
import MessageIcon from '@/lib/vendor/@material-ui/icons/src/Message'
import LWTooltip from '@/components/common/LWTooltip';
import { FOCUSED_LIST_ITEM_CLASSES, getKarmaColorClass, LIST_ITEM_CLASSES } from './supermodClasses';

const ICON_CLASSES = "relative top-[3px] mr-[3px] size-[13px] text-grey-500";

/** One user in a moderation list, with the stats moderators scan for */
const ModerationUserRow = ({
  user,
  age,
  badges,
  isFocused,
  onOpen,
  children,
}: {
  user: SunshineUsersList;
  /** How long the user has been waiting on moderators */
  age: React.ReactNode;
  badges: React.ReactNode;
  isFocused: boolean;
  onOpen: () => void;
  children: React.ReactNode;
}) => {
  const karma = user.karma;
  const karmaClass = getKarmaColorClass(karma);

  return (
    <div
      className={classNames(
        LIST_ITEM_CLASSES,
        "max-md:flex-wrap max-md:gap-y-1 max-md:py-2.5 max-md:pr-3",
        isFocused ? classNames(FOCUSED_LIST_ITEM_CLASSES, "max-md:pl-[9px]") : "max-md:pl-3",
        user.sunshineFlagged && "bg-panel-sunshine-flagged-user!",
      )}
      onClick={onOpen}
    >
      <div className="mr-3 w-[120px] max-w-[120px] min-w-[100px] shrink-0 truncate text-[15px] font-medium text-grey-900">
        {user.displayName}
      </div>
      {/* Rendered even when empty, to keep the columns aligned */}
      <div className="mr-2 w-8 shrink-0 text-right text-[13px]">
        {age}
      </div>
      <div className={classNames("mr-2 min-w-7 shrink-0 text-right text-[13px]", karmaClass)}>
        {karma}
      </div>
      <div className="mr-3 w-6 shrink-0 text-[13px] text-grey-600">
        <FormatDate date={user.createdAt} />
      </div>
      <div className="flex shrink-0 text-grey-600">
        {/* The tooltip's wrapper is the flex item, so it carries the column width */}
        <LWTooltip
          title="Posts awaiting review"
          placement="top"
          className={classNames("w-9", !user.pendingPostCount && "opacity-50")}
        >
          <DescriptionIcon className={ICON_CLASSES} />
          {user.pendingPostCount ?? 0}
        </LWTooltip>
        <LWTooltip
          title="Comments awaiting review"
          placement="top"
          className={classNames("w-9", !user.pendingCommentCount && "opacity-50")}
        >
          <MessageIcon className={ICON_CLASSES} />
          {user.pendingCommentCount ?? 0}
        </LWTooltip>
      </div>
      <div className="mr-3 flex w-5 shrink-0 items-center">
        {user.sunshineFlagged && <FlagIcon className="ml-1 size-3.5 text-error-main" />}
      </div>
      {badges}
      <div className="mr-3 min-w-0 flex-1 overflow-hidden max-md:mr-0 max-md:basis-full">
        {children}
      </div>
    </div>
  );
};

export default ModerationUserRow;
