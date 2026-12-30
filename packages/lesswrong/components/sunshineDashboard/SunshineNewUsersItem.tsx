import classNames from 'classnames';
import { registerComponent } from '../../lib/vulcan-lib/components';
import React from 'react';
import { getUserEmail , userGetProfileUrl} from '../../lib/collections/users/helpers';
import { Link } from '../../lib/reactRouterWrapper'

import { useHover } from '../common/withHover'
import withErrorBoundary from '../common/withErrorBoundary'
import FlagIcon from '@/lib/vendor/@material-ui/icons/src/Flag'
import SunshineListItem from "./SunshineListItem";
import SidebarHoverOver from "./SidebarHoverOver";
import SunshineNewUsersInfo from "./SunshineNewUsersInfo";
import MetaInfo from "../common/MetaInfo";
import FormatDate from "../common/FormatDate";
import FirstContentIcons from "./FirstContentIcons";
import { safeForDarkMode } from '@/components/hooks/defineStyles';

const SunshineNewUsersItem = ({user, refetch, currentUser}: {
  user: SunshineUsersList,
  refetch: () => void,
  currentUser: UsersCurrent,
}) => {
  const { eventHandlers, hover, anchorEl } = useHover();
  return (
    <div {...eventHandlers} className={classNames(user.sunshineFlagged && "bg-panel-sunshine-flagged-user")}>
      <SunshineListItem hover={hover}>
        <SidebarHoverOver hover={hover} anchorEl={anchorEl}>
          <SunshineNewUsersInfo user={user} refetch={refetch} currentUser={currentUser}/>
        </SidebarHoverOver>
        <div>
          <MetaInfo className="inline-block wrap-anywhere">
            { user.karma || 0 }
          </MetaInfo>
          <MetaInfo className="inline-block wrap-anywhere">
            <Link className={classNames(user.karma < 0 && safeForDarkMode("text-[#ff8a80]"))} to={userGetProfileUrl(user)}>
                {user.displayName}
            </Link>
          </MetaInfo>
          <MetaInfo className="inline-block wrap-anywhere">
            <FormatDate date={user.createdAt}/>
          </MetaInfo>
          <FirstContentIcons user={user}/>
          {user.sunshineFlagged && <FlagIcon className="relative top-[3px] h-[13px] text-grey-500"/>}
          {!user.reviewedByUserId && <MetaInfo className="inline-block wrap-anywhere">
            { getUserEmail(user) || "This user has no email" }
          </MetaInfo>}
        </div>
      </SunshineListItem>
    </div>
  )
}

export default registerComponent('SunshineNewUsersItem', SunshineNewUsersItem, {
  hocs: [
    withErrorBoundary,
  ]
});
