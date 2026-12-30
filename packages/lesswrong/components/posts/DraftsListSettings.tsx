import React from 'react';
import { useUpdateCurrentUser } from '../hooks/useUpdateCurrentUser';
import classNames from 'classnames'
import Checkbox from '@/lib/vendor/@material-ui/core/src/Checkbox';
import { QueryLink } from '../../lib/reactRouterWrapper'
import { useCurrentUser } from '../common/withUser';

import { sortings as defaultSortings } from './DraftsList'
import { TooltipSpan } from '../common/FMTooltip';
import MetaInfo from "../common/MetaInfo";
import SettingsColumn from "../common/SettingsColumn";

const CHECKBOX_GROUP_CLASSES = "flex items-center max-sm:order-0 max-sm:mb-4 max-sm:flex-[1_0_100%]";

const USER_SETTING_NAMES = {
  sortDraftsBy: 'draftsListSorting',
  showArchived: 'draftsListShowArchived',
  showShared: 'draftsListShowShared'
}

const DraftsListSettings = ({persistentSettings, hidden, currentSorting, currentIncludeArchived, currentIncludeShared, sortings=defaultSortings}: {
  persistentSettings?: any,
  hidden: boolean,
  currentSorting: any,
  currentIncludeArchived: boolean,
  currentIncludeShared: boolean,
  sortings?: any,
}) => {
  const currentUser = useCurrentUser();
  const updateCurrentUser = useUpdateCurrentUser();
  
  const setSetting = (type: keyof typeof USER_SETTING_NAMES, newSetting: any) => {
    if (currentUser && persistentSettings) {
      void updateCurrentUser({
        [USER_SETTING_NAMES[type]]: newSetting,
      })
    }
  }
  
  return (
    <div className={classNames(
      "mb-2 flex-wrap items-start justify-between bg-panel-default pt-3 pr-6 pb-2 pl-3",
      hidden ? "hidden overflow-hidden" : "flex",
    )}>
      <SettingsColumn
        type={'sortDraftsBy'}
        title={'Sorted by:'}
        options={sortings}
        currentOption={currentSorting}
        setSetting={setSetting}
        nofollow
      />
      <div>
        
        <TooltipSpan title={<div><div>By default, archived posts are hidden.</div><div>Toggle to show them.</div></div>} placement="left-start">
          <QueryLink
            className={CHECKBOX_GROUP_CLASSES}
            onClick={() => setSetting('showArchived', !currentIncludeArchived)}
            query={{includeArchived: !currentIncludeArchived}}
            merge
            rel="nofollow"
          >
            <Checkbox classes={{root: "pt-px pr-3 pb-0 pl-0"}} checked={currentIncludeArchived}/>
      
            <MetaInfo>
              Show Archived
            </MetaInfo>
          </QueryLink>
        </TooltipSpan>
        <TooltipSpan title={<div><div>By default, posts shared with you are shown.</div><div>Toggle to hide them.</div></div>} placement="left-start">
          <QueryLink
            className={CHECKBOX_GROUP_CLASSES}
            onClick={() => setSetting('showShared', !currentIncludeShared)}
            query={{includeShared: !currentIncludeShared}}
            merge
            rel="nofollow"
          >
            <Checkbox classes={{root: "pt-px pr-3 pb-0 pl-0"}} checked={currentIncludeShared}/>
      
            <MetaInfo>
              Show Shared with You
            </MetaInfo>
          </QueryLink>
        </TooltipSpan>
      </div>
    </div>
  );
};

export default DraftsListSettings;


