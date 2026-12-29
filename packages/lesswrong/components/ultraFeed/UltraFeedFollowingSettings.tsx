import React from 'react';
import { defineStyles, useStyles } from '../hooks/useStyles';
import { UltraFeedSettingsType } from './ultraFeedSettingsTypes';

const styles = defineStyles('UltraFeedFollowingSettings', () => ({
  root: {
    width: '100%',
    maxWidth: 800,
    fontFamily: "var(--lw-font-sans)",
  },
}));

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
  const classes = useStyles(styles);

  return (
    <div className={classes.root}>
      There are no settings for the Following feed at this time.
    </div>
  );
};

export default UltraFeedFollowingSettings;
