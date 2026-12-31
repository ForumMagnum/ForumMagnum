import React from 'react';
import { Paper }from '@/components/widgets/Paper';
import { useUpdateCurrentUser } from '../../hooks/useUpdateCurrentUser';
import { useMessages } from '../../common/withMessages';
import classNames from 'classnames'
import EmailIcon from '@/lib/vendor/@material-ui/icons/src/Email';
import { useDialog } from '../../common/withDialog'
import { useCurrentUser } from '../../common/withUser';
import moment from 'moment';
import { useTracking } from '../../../lib/analyticsEvents';
import { Link } from '../../../lib/reactRouterWrapper';
import { useCookiesWithConsent } from '../../hooks/useCookiesWithConsent';
import { HIDE_MAP_COOKIE } from '../../../lib/cookies/cookies';
import { createFallBackDialogHandler, MAP_FILTER_SECTION_CLASSES } from '@/components/localGroups/CommunityMapFilter';
import EventNotificationsDialog from "../../localGroups/EventNotificationsDialog";
import LWTooltip from "../../common/LWTooltip";
import SimpleDivider from "../../widgets/SimpleDivider";

const HomepageMapFilter = () => {
  const { openDialog } = useDialog()
  const currentUser = useCurrentUser()
  const { flash } = useMessages()
  const updateCurrentUser = useUpdateCurrentUser();
  const { captureEvent } = useTracking();
  
  const [_, setCookie, removeCookie] = useCookiesWithConsent([HIDE_MAP_COOKIE]);

  const handleHideMap = () => {
    let undoAction
    captureEvent(`${HIDE_MAP_COOKIE}Clicked`)
    if (currentUser) { 
      void updateCurrentUser({
        hideFrontpageMap: true
      })
      undoAction = () => {
        void updateCurrentUser({hideFrontpageMap: false})
      }
    } else {
      setCookie( HIDE_MAP_COOKIE, "true", {
        expires: moment().add(30, 'days').toDate(), 
        path: "/"
      });
      undoAction = () => {
        removeCookie( HIDE_MAP_COOKIE, { path: "/"});
      }
    }
    flash({messageString: "Hid map from Frontpage", action: undoAction})
  }
  return <Paper>
    <LWTooltip title="September is Meetups Month, celebrating Astral Codex Everywhere. Find a meetup near you." placement="left">
      <div className="flex items-center p-4 type-body2 max-md:inline-block max-md:grow">
        <Link to="/posts/ynpC7oXhXxGPNuCgH/acx-meetups-everywhere-2023-times-and-places">
          Meetups Month
        </Link>
      </div>
    </LWTooltip>
    <SimpleDivider />
    <LWTooltip title="Get notified when events are in your area" placement="left">
      <div
          className={classNames(MAP_FILTER_SECTION_CLASSES, "my-1 cursor-pointer type-body2")}
          onClick={createFallBackDialogHandler(
            openDialog, "EventNotificationsDialog",
            ({onClose}) => <EventNotificationsDialog onClose={onClose} />,
            currentUser
          )}
        >
        <EmailIcon className="size-[0.7em]" />
        <span className="ml-2.5"> Subscribe to events</span>
      </div>
    </LWTooltip>
    <LWTooltip title="Hide the map from the frontpage" placement="left" inlineBlock={false}>
      <div className={classNames(MAP_FILTER_SECTION_CLASSES, "bg-panel-darken05 type-body2")} onClick={handleHideMap}>
        <div className="cursor-pointer text-[1rem]">
          Hide Map 
        </div>
      </div>
    </LWTooltip>
  </Paper>
}

export default HomepageMapFilter;


