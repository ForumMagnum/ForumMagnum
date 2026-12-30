import React, { useCallback } from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import {
  DayOfWeek,
  NotificationTypeSettings,
  NotificationBatchingFrequency,
  NotificationChannel,
  NotificationChannelSettings,
  LegacyNotificationTypeSettings,
  legacyToNewNotificationTypeSettings,
} from '@/lib/collections/users/notificationFieldHelpers';
import { getNotificationTypeByUserSetting } from '@/lib/notificationTypes';
import BatchTimePicker, { PickedTime } from '@/components/common/BatchTimePicker';
import type { EditableUser } from '@/lib/collections/users/helpers';
import { getClassName } from '@/lib/jssStyles';
import type { styles as muiInputStyles } from '@/lib/vendor/@material-ui/core/src/Input/Input';
import type { styles as muiSelectStyles } from '@/lib/vendor/@material-ui/core/src/Select/Select';

const muiInputUnderlineClass = getClassName<typeof muiInputStyles>("MuiInput", "underline");

const styles = defineStyles('NotificationSettingsRow', (theme: ThemeType) => ({
  timePicker: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    whiteSpace: 'nowrap' as const,
    fontSize: 12,
    color: theme.palette.grey[500],
    // Style the MUI Selects rendered by BatchTimePicker
    [`& .${muiInputUnderlineClass}:before, & .${muiInputUnderlineClass}:after`]: {
      display: 'none',
    },
    [`& .${getClassName<typeof muiSelectStyles>("MuiSelect", "root")}`]: {
      fontSize: 12,
      fontFamily: "var(--lw-font-sans)",
      padding: '2px 20px 2px 4px',
      border: `1px solid ${theme.palette.greyAlpha(0.12)}`,
      borderRadius: 4,
    },
    [`& .${getClassName<typeof muiSelectStyles>("MuiSelect", "icon")}`]: {
      right: 2,
      fontSize: 16,
      color: theme.palette.grey[400],
    },
  },
}));

const CHANNEL_CONTROL_CLASSES = "flex w-[148px] flex-col gap-1 max-sm:w-auto max-sm:flex-1";
const COLUMN_HEADER_CLASSES = "w-[148px] text-center text-[11px] font-semibold tracking-[0.06em] text-grey-400 uppercase";

interface NotificationSettingsRowProps {
  name: keyof EditableUser & `notification${string}`;
  value: NotificationTypeSettings | LegacyNotificationTypeSettings | null;
  onChange: (value: NotificationTypeSettings) => void;
  label: string;
}

const NotificationSettingsRow = ({ name, value, onChange, label }: NotificationSettingsRowProps) => {
  const classes = useStyles(styles);

  const notificationType = getNotificationTypeByUserSetting(name);
  const cleanValue = legacyToNewNotificationTypeSettings(value);
  const allowedChannels = notificationType.allowedChannels ?? ['onsite', 'email'];

  const modifyChannelValue = useCallback((channel: NotificationChannel, changes: Partial<NotificationChannelSettings>) => {
    const newSettings = {
      ...cleanValue,
      [channel]: { ...cleanValue[channel], ...changes },
    };
    onChange(newSettings);
  }, [cleanValue, onChange]);

  return (
    <div className="border-b border-grey-alpha/6 px-0 py-[9px] last:border-b-0">
      <div className="flex items-start justify-between gap-4 max-sm:flex-col max-sm:gap-2">
        <div className="min-w-0 flex-1 pt-0.5 text-[14px] leading-[1.4] font-medium text-grey-800">{label}</div>
        <div className="flex shrink-0 items-start gap-4 max-sm:w-full max-sm:gap-3">
          {(['onsite', 'email'] as const).map((channel) => {
            const isAllowed = allowedChannels.includes(channel);
            if (!isAllowed) {
              return <div key={channel} className={CHANNEL_CONTROL_CLASSES} />;
            }
            const channelSettings = cleanValue[channel];
            const needsTimePicker = channelSettings.enabled &&
              (channelSettings.batchingFrequency === 'daily' || channelSettings.batchingFrequency === 'weekly');

            return (
              <div key={channel} className={CHANNEL_CONTROL_CLASSES}>
                <div className="hidden max-sm:mb-1 max-sm:block max-sm:font-sans max-sm:text-[11px] max-sm:font-semibold max-sm:tracking-[0.04em] max-sm:text-grey-400 max-sm:uppercase">
                  {channel === 'onsite' ? 'On-site' : 'Email'}
                </div>
                <div className="flex items-center justify-end gap-1.5 max-sm:justify-start">
                  <select
                    className="cursor-pointer appearance-none rounded-[4px] border border-grey-alpha/12 bg-panel-default bg-[url(data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%278%27%20height=%275%27%3E%3Cpath%20d=%27M0%200l4%205%204-5z%27%20fill=%27%23999%27/%3E%3C/svg%3E)] bg-position-[right_8px_center] bg-no-repeat py-[3px] pr-6 pl-2 font-sans text-[12px] text-grey-700 transition-[border-color] duration-150 hover:border-grey-alpha/25 focus:border-primary-main focus:outline-none disabled:cursor-not-allowed disabled:opacity-35"
                    value={channelSettings.batchingFrequency}
                    onChange={(e) => modifyChannelValue(channel, {
                      batchingFrequency: e.target.value as NotificationBatchingFrequency,
                    })}
                    disabled={!channelSettings.enabled}
                  >
                    <option value="realtime">immediately</option>
                    <option value="daily">daily</option>
                    <option value="weekly">weekly</option>
                  </select>
                  <div
                    className={classNames(
                      "relative h-[18px] w-8 min-w-8 shrink-0 cursor-pointer rounded-[9px] transition-[background-color] duration-200",
                      channelSettings.enabled ? "bg-primary-main" : "bg-grey-300",
                    )}
                    onClick={() => modifyChannelValue(channel, { enabled: !channelSettings.enabled })}
                  >
                    <div className={classNames(
                      "absolute top-0.5 size-3.5 rounded-full bg-always-white shadow-more-focused transition-[left] duration-200",
                      channelSettings.enabled ? "left-4" : "left-0.5",
                    )} />
                  </div>
                </div>
                {needsTimePicker && (
                  <div className={classes.timePicker}>
                    at{' '}
                    <BatchTimePicker
                      mode={channelSettings.batchingFrequency}
                      value={{
                        timeOfDayGMT: channelSettings.timeOfDayGMT ?? 12,
                        dayOfWeekGMT: channelSettings.dayOfWeekGMT ?? 'Monday',
                      }}
                      onChange={(newPickedTime: PickedTime) =>
                        modifyChannelValue(channel, {
                          timeOfDayGMT: newPickedTime.timeOfDayGMT,
                          dayOfWeekGMT: newPickedTime.dayOfWeekGMT as DayOfWeek,
                        })
                      }
                      disabled={!channelSettings.enabled}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const NotificationColumnHeaders = () => {
  return (
    <div className="flex items-center justify-between border-b border-grey-alpha/6 px-0 py-1.5 max-sm:hidden">
      <div className="flex-1" />
      <div className="flex shrink-0 gap-4">
        <div className={COLUMN_HEADER_CLASSES}>Notify on-site</div>
        <div className={COLUMN_HEADER_CLASSES}>Notify by email</div>
      </div>
    </div>
  );
};

export default NotificationSettingsRow;
