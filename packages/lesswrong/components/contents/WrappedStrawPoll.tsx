import classNames from 'classnames';
import { safeForDarkMode } from '@/components/hooks/defineStyles';
import React from 'react';
import { useLocation } from '../../lib/routeUtil';
import { useCurrentUser } from '@/components/common/withUser';
import { useDialog } from '@/components/common/withDialog';
import LoginPopup from '../users/LoginPopup';

export const WrappedStrawPoll = ({children}: {
  children: React.ReactNode
}) => {
  const currentUser = useCurrentUser();
  const { location } = useLocation();
  const { pathname } = location;
  const { openDialog } = useDialog();

  const openLoginDialog = () => {
    openDialog({ name: "LoginPopup", contents: ({onClose}) => <LoginPopup onClose={onClose} /> });
  }
  
  if (currentUser) {
    return <>{children}</>
  } else {
    return <div className="relative rounded-[4px] border border-grey-alpha/10 p-4">
      <div className={classNames("absolute inset-x-0 top-0 h-1", safeForDarkMode("bg-[#fbbf24]"))} />
      <h3 className="mt-0!">This poll is hidden</h3>
      <p className="mb-0">
        Please <a href="#" onClick={openLoginDialog}>log in</a> to vote in this poll.
      </p>
    </div>
  }
}
