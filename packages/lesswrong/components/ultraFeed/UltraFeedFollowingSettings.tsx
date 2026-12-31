import React from 'react';
import { UltraFeedSettingsType } from './ultraFeedSettingsTypes';

interface UltraFeedFollowingSettingsProps {
  settings: UltraFeedSettingsType;
  updateSettings: (newSettings: Partial<UltraFeedSettingsType>) => void;
  onClose: () => void;
}

const UltraFeedFollowingSettings = ({ 
  settings, 
  updateSettings, 
  onClose 
}: UltraFeedFollowingSettingsProps) => {
  return (
    <div className="w-full max-w-[800px] font-sans">
      There are no settings for the Following feed at this time.
    </div>
  );
};

export default UltraFeedFollowingSettings;
