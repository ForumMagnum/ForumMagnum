import React from 'react';
import { useUpdateCurrentUser } from '../hooks/useUpdateCurrentUser';
import classNames from 'classnames'
import Checkbox from '@/lib/vendor/@material-ui/core/src/Checkbox';
import { useCurrentUser } from '../common/withUser';
import { TooltipSpan } from '../common/FMTooltip';
import MetaInfo from "../common/MetaInfo";

const USER_SETTING_NAMES = {
  showDialogues: 'showDialoguesList',
  showMyDialogues: 'showMyDialogues',
  showMatches: 'showMatches',
  showRecommendedPartners: 'showRecommendedPartners'
}

const SETTING_CLASSES = "max-sm:flex max-sm:flex-row max-sm:items-center";

const DialoguesSectionFrontpageSettings = ({hidden, currentShowDialogues, currentShowMyDialogues}: {
  hidden: boolean,
  currentShowDialogues: boolean,
  currentShowMyDialogues: boolean,
}) => {
  const currentUser = useCurrentUser();
  const updateCurrentUser = useUpdateCurrentUser();

  const setSetting = (type: keyof typeof USER_SETTING_NAMES, newSetting: boolean) => {
    if (currentUser) {
      void updateCurrentUser({
        [USER_SETTING_NAMES[type]]: newSetting,
      })
    }
  }

  return (
      <div className={classNames(
        "mb-2 flex-wrap bg-panel-default max-sm:flex-col max-sm:flex-nowrap max-sm:items-start max-sm:justify-evenly",
        hidden ? "hidden overflow-hidden" : "block max-sm:flex",
      )}>
          <TooltipSpan title="Dialogues with new content">
            <div className={SETTING_CLASSES}>
              <Checkbox 
                style={{padding: 7}}
                checked={currentShowDialogues}
                onChange={() => setSetting('showDialogues', !currentShowDialogues)}
              />
              <MetaInfo>Show Dialogues</MetaInfo>
            </div>
          </TooltipSpan>
          <TooltipSpan title="Dialogues you're involved in">
            <div className={SETTING_CLASSES}>
              <Checkbox
                style={{padding: 7}}
                checked={currentShowMyDialogues}
                onChange={() => setSetting('showMyDialogues', !currentShowMyDialogues)}
              />
              <MetaInfo>Show My Dialogues</MetaInfo>
            </div>
          </TooltipSpan>
      </div>
  );
};

export default DialoguesSectionFrontpageSettings;


