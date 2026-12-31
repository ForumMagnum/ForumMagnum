import React, { useCallback } from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import Select from '@/lib/vendor/@material-ui/core/src/Select';
import withErrorBoundary from '../common/withErrorBoundary';
import {
  DayOfWeek,
  NotificationTypeSettings,
  NotificationBatchingFrequency,
  NotificationChannel,
  NotificationChannelSettings,
  LegacyNotificationTypeSettings,
  legacyToNewNotificationTypeSettings
} from "@/lib/collections/users/notificationFieldHelpers";
import { getNotificationTypeByUserSetting } from '../../lib/notificationTypes';
import BatchTimePicker, { PickedTime } from '../common/BatchTimePicker';
import classNames from 'classnames';
import type { TypedFieldApi } from '@/components/tanstack-form-components/BaseAppForm';
import type { EditableUser } from '@/lib/collections/users/helpers';
import { Typography } from "../common/Typography";
import { MenuItem } from "../common/Menus";
import ToggleSwitch from "../common/ToggleSwitch";

type NotificationTypeSettingsWidgetProps = {
  field: TypedFieldApi<NotificationTypeSettings | LegacyNotificationTypeSettings, EditableUser>;
  label: string;
};

const getChannelLabel = (channel: NotificationChannel): string => {
  switch (channel) {
    case "onsite":
      return "on-site";
    case "email":
      return "by email";
    default:
      return "";
  }
}

const NotificationTypeSettingsWidget = ({field, label}: NotificationTypeSettingsWidgetProps) => {
  const path = field.name;
  const value = field.state.value;

  const notificationType = getNotificationTypeByUserSetting(path as keyof EditableUser & `notification${string}`);

  const cleanValue = legacyToNewNotificationTypeSettings(value);

  const modifyChannelValue = useCallback((channel: NotificationChannel, changes: Partial<NotificationChannelSettings>) => {
    const newSettings = {
      ...cleanValue,
      [channel]: { ...cleanValue[channel], ...changes }
    };
    field.handleChange(newSettings);
  }, [cleanValue, field]);

  return (
    <div className="flex flex-col gap-2 px-2">
      <Typography variant="body1">
        {label}
      </Typography>
      {notificationType.allowedChannels?.map((channel: NotificationChannel) => {
        const channelSettings: NotificationChannelSettings = cleanValue[channel];

        return (
          <div key={channel} className="flex items-center justify-between gap-2 pl-2 text-[13px] max-md:pl-0">
            <div className={classNames(
              "flex flex-wrap items-center gap-1 type-body2 text-[13px] *:whitespace-nowrap",
              !channelSettings.enabled && "text-grey-600",
            )}>
              Notify me {getChannelLabel(channel)}
              <Select
                value={channelSettings.batchingFrequency}
                onChange={(event) =>
                  modifyChannelValue(channel, {
                    batchingFrequency: event.target.value as NotificationBatchingFrequency,
                  })
                }
                disabled={!channelSettings.enabled}
              >
                <MenuItem value="realtime">immediately</MenuItem>
                <MenuItem value="daily">daily</MenuItem>
                <MenuItem value="weekly">weekly</MenuItem>
              </Select>
              {(channelSettings.batchingFrequency === "daily" || channelSettings.batchingFrequency === "weekly") && (
                <>
                  {" at "}
                  <BatchTimePicker
                    mode={channelSettings.batchingFrequency ?? "realtime"}
                    value={{
                      timeOfDayGMT: channelSettings.timeOfDayGMT ?? 12,
                      dayOfWeekGMT: channelSettings.dayOfWeekGMT ?? "Monday",
                    }}
                    onChange={(newPickedTime: PickedTime) =>
                      modifyChannelValue(channel, {
                        timeOfDayGMT: newPickedTime.timeOfDayGMT,
                        dayOfWeekGMT: newPickedTime.dayOfWeekGMT as DayOfWeek,
                      })
                    }
                    disabled={!channelSettings.enabled}
                  />
                </>
              )}
            </div>
            <ToggleSwitch
              value={channelSettings.enabled}
              setValue={(val) => modifyChannelValue(channel, { enabled: val })}
              className="mr-2 items-center max-md:mr-0"
              smallVersion
            />
          </div>
        );
      })}
    </div>
  );
}

export default registerComponent('NotificationTypeSettingsWidget', NotificationTypeSettingsWidget, {
  hocs: [withErrorBoundary]
});


