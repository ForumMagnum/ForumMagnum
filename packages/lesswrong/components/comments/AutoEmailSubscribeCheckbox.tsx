import React, { useCallback, useRef } from "react";
import { useCurrentUser } from "../common/withUser";
import { useUpdateCurrentUser } from "../hooks/useUpdateCurrentUser";
import { useDialog } from "../common/withDialog";
import LoginPopup from "../users/LoginPopup";
import { NotificationTypeSettings } from "@/lib/collections/users/notificationFieldHelpers";
import LWTooltip from "../common/LWTooltip";
import ToggleSwitch from "../common/ToggleSwitch";

const AutoEmailSubscribeCheckbox = () => {
  const currentUser = useCurrentUser();
  const updateCurrentUser = useUpdateCurrentUser();
  const { openDialog } = useDialog();

  const setting: NotificationTypeSettings|null = currentUser?.notificationRepliesToMyComments;
  const checked = !!setting?.email.enabled;

  const handleToggle = useCallback(async () => {
    if (!currentUser) {
      openDialog({
        name: "LoginPopup",
        contents: ({onClose}) => <LoginPopup onClose={onClose} />
      });
      return
    };

    const newSetting = { ...setting, email: { ...setting?.email, enabled: !checked } };

    await updateCurrentUser({ notificationRepliesToMyComments: newSetting }, {
      optimisticResponse: {
        updateUser: {
          __typename: "UserOutput",
          data: {
            __typename: "User",
            ...{
              ...currentUser,
              notificationRepliesToMyComments: newSetting,
            }
          }
        }
      }
    });
  }, [currentUser, setting, updateCurrentUser, openDialog, checked]);

  // if email notifications are not enabled on first page-load, don't show this UI
  // (otherwise, continuing showing the UI when the user toggles it on-and-off)
  const initialEmailEnabled = useRef(checked);
  if (!initialEmailEnabled.current) {
    return null;
  }

  const tooltip = <div><p>If enabled, you'll get an email whenever someone replies to any of your comments.</p><p><em>(Applies to all replies to all comments you make.)</em></p></div>

  const label = <span>Email me replies <span className="max-sm:hidden">to all my comments</span></span>

  const switchElement = <span className="flex cursor-pointer items-center type-body2 type-comment leading-[18px] [&_.ToggleSwitch-root]:h-4! [&_.ToggleSwitch-root]:w-[26px]! [&_.ToggleSwitch-root]:min-w-[26px]! [&_.ToggleSwitch-switchOn]:-left-1" onClick={handleToggle}>
    <ToggleSwitch className="mr-2 opacity-75 [&_.ToggleSwitch-handle]:size-3" value={checked} />
    <span className="text-lw-tertiary-main">{label}</span>
  </span>

  return <span className={!checked? "opacity-70 grayscale" : "flex items-center"}>
    <LWTooltip title={tooltip} placement="bottom-start" inlineBlock={false}>
      {switchElement}
    </LWTooltip>
  </span>
};

export default AutoEmailSubscribeCheckbox;
