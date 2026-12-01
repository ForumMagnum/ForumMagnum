import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import { intercomAppIdSetting } from '@/lib/instanceSettings';
import { useCurrentUser } from '@/components/common/withUser';
import { getUserEmail } from "../../lib/collections/users/helpers";
import { useLocation } from '../../lib/routeUtil';
import withErrorBoundary from '@/components/common/withErrorBoundary'
import Intercom from '../../lib/vendor/react-intercom';
import { useCookiePreferences } from '../hooks/useCookiesWithConsent';
import { isStandaloneRoute } from '@/lib/routeChecks';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '../hooks/useStyles';
import { NARRATION_PLAYER_DOCKED_CLASS } from '../narration/narrationPlayerLayout';

const styles = defineStyles('IntercomWrapper', (theme: ThemeType) => ({
  "@global": {
    ...(theme.palette.intercom ? {
      '.intercom-launcher': {
        backgroundColor: theme.palette.intercom.buttonBackground
      }
    } : null),
    ".intercom-lightweight-app": {
      zIndex: `${theme.zIndexes.intercomButton} !important`,
    },

    // Deactivate intercom on smaller devices
    [theme.breakpoints.down('sm')]: {
      "#intercom-container, .intercom-lightweight-app": {
        display: "none",
      }
    },
    [`body.${NARRATION_PLAYER_DOCKED_CLASS} #intercom-container, body.${NARRATION_PLAYER_DOCKED_CLASS} .intercom-lightweight-app`]: {
      display: "none",
    },
  },
}));

const IntercomWrapper = () => {
  const { forumType } = useForumType();
  const currentUser = useCurrentUser();
  const { pathname } = useLocation();
  const _classes = useStyles(styles);

  const { cookiePreferences } = useCookiePreferences()
  const functionalCookiesAllowed = cookiePreferences.includes('functional')
  
  if (isStandaloneRoute(pathname)) {
    return null;
  }
  if (!functionalCookiesAllowed) {
    // eslint-disable-next-line no-console
    console.log("Not showing Intercom because functional cookies are not allowed")
    return null;
  }
  
  if (currentUser && !currentUser.hideIntercom) {
    return <div id="intercom-outer-frame">
      <Intercom
        appID={intercomAppIdSetting.get(forumType)}
        user_id={currentUser._id}
        email={getUserEmail(currentUser)}
        name={currentUser.displayName}
      />
    </div>
  } else if (!currentUser) {
    return <div id="intercom-outer-frame">
      <Intercom appID={intercomAppIdSetting.get(forumType)} />
    </div>
  } else {
    return null
  }
}

export default registerComponent('IntercomWrapper', IntercomWrapper, {
  hocs: [withErrorBoundary]
});


