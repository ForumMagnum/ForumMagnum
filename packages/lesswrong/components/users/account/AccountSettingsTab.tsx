import React from 'react';
import { isFriendlyUI } from '@/themes/forumTheme';
import { hasAccountDeletionFlow } from '@/lib/betas';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import SettingsSection from './SettingsSection';
import ExplicitSaveTextSetting from './ExplicitSaveTextSetting';
import type { SettingsTabProps } from './settingsTabTypes';

interface AccountSettingsTabProps extends SettingsTabProps {
  requestPasswordReset: () => void;
  accountManagement: React.ReactNode | null;
}

const AccountSettingsTab = ({
  settings,
  updateSettings,
  isCurrentUser,
  requestPasswordReset,
  accountManagement,
}: AccountSettingsTabProps) => {
  const deactivated = !!settings.deleted;

  const onToggleDeactivated = () => {
    const message = deactivated
      ? 'Reactivate this account?'
      : 'Deactivate this account? Your posts and comments will be listed as "[Anonymous]", and your user profile won\'t be accessible.';
    if (!window.confirm(message)) return;
    void updateSettings({ deleted: !deactivated });
  };

  return (
    <div>
      <SettingsSection title="Basic Info">
        {!isFriendlyUI() && (
          <ExplicitSaveTextSetting
            label="Display name"
            description="The name shown on your posts and comments. Can only be changed a limited number of times."
            value={settings.displayName}
            onSave={(value) => updateSettings({ displayName: value })}
          />
        )}

        <ExplicitSaveTextSetting
          label="Email"
          type="email"
          description="Used for notifications and account recovery"
          value={settings.email}
          confirmMessage={(newValue) => `Change your account email to "${newValue}"?`}
          savedNote="Email updated."
          onSave={(value) => updateSettings({ email: value })}
        />
      </SettingsSection>

      {isCurrentUser && <SettingsSection title="Security">
          <div className="px-0 py-3">
            <Button
              className="cursor-pointer rounded-[6px] border border-grey-alpha/20 bg-transparent px-4 py-[7px] font-sans text-[13px] font-medium text-grey-700 normal-case transition-[border-color,color] duration-150 ease-[ease] hover:border-grey-alpha/40 hover:bg-grey-alpha/3 hover:text-grey-900"
              onClick={requestPasswordReset}
              disableRipple
            >
              Reset Password
            </Button>
          </div>
        </SettingsSection>}

      {!hasAccountDeletionFlow() && (
        <SettingsSection title="Deactivate Account">
          <div className="px-0 py-3">
            <div className="mb-2 text-[12.5px] leading-[1.45] text-grey-500">
              {deactivated
                ? 'This account is deactivated. Its posts and comments are listed as "[Anonymous]", and the user profile isn\'t accessible.'
                : 'Your posts and comments will be listed as "[Anonymous]", and your user profile won\'t be accessible.'}
            </div>
            <button
              type="button"
              className="cursor-pointer rounded-[6px] border border-error-main bg-transparent px-4 py-[7px] font-sans text-[13px] font-medium text-error-main normal-case hover:bg-error-main hover:text-always-white"
              onClick={onToggleDeactivated}
            >
              {deactivated ? 'Reactivate account' : 'Deactivate account'}
            </button>
          </div>
        </SettingsSection>
      )}

      {accountManagement}
    </div>
  );
};

export default AccountSettingsTab;
