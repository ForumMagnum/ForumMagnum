import React, { useCallback, useState } from 'react';
import { Paper }from '@/components/widgets/Paper';
import { useUpdateCurrentUser } from '../hooks/useUpdateCurrentUser';
import { useMessages } from '../common/withMessages';
import { groupTypes } from '../../lib/collections/localgroups/groupTypes';
import classNames from 'classnames'
import VisibilityIcon from '@/lib/vendor/@material-ui/icons/src/VisibilityOff';
import EmailIcon from '@/lib/vendor/@material-ui/icons/src/Email';
import AddIcon from '@/lib/vendor/@material-ui/icons/src/Add';
import { DialogContentsFn, OpenDialogContextType, useDialog } from '../common/withDialog'
import { useCurrentUser } from '../common/withUser';
import { PersonSVG, ArrowSVG, GroupIconSVG } from './Icons'
import qs from 'qs'
import { useLocation, useNavigate } from "../../lib/routeUtil";
import { TooltipSpan } from '../common/FMTooltip';
import LoginPopup from "../users/LoginPopup";
import GroupFormDialog from "./GroupFormDialog";
import SetPersonalMapLocationDialog from "./SetPersonalMapLocationDialog";
import EventNotificationsDialog from "./EventNotificationsDialog";
import SimpleDivider from "../widgets/SimpleDivider";

const availableFilters = groupTypes.map(t => t.shortName);

const FILTER_SECTION_CLASSES = "flex items-center px-4 py-2 max-md:inline-block max-md:grow max-md:px-[22px]";
const ACTION_ICON_CLASSES = "relative top-0.5 ml-2 size-[0.7em] cursor-pointer";

export const createFallBackDialogHandler = (
  openDialog: OpenDialogContextType['openDialog'],
  name: string,
  contents: DialogContentsFn,
  currentUser: UsersCurrent | null
) => {
  if (currentUser) {
    return () => openDialog({ name, contents });
  } else {
    return () => openDialog({
      name: "LoginPopup",
      contents: ({onClose}) => <LoginPopup onClose={onClose} />
    });
  }
}

const getInitialFilters = (query?: Record<string, string | string[]>) => {
  const filters = query?.filters;
  if (Array.isArray(filters)) {
    return filters;
  } else if (typeof filters === "string") {
    return [filters];
  }
  return [];
}

const CommunityMapFilter = ({setShowMap, showHideMap, toggleGroups, showGroups, toggleEvents, showEvents, toggleIndividuals, showIndividuals}: {
  setShowMap: any,
  showHideMap: boolean,
  toggleGroups: any,
  showGroups: boolean,
  toggleEvents: any,
  showEvents: boolean,
  toggleIndividuals: any,
  showIndividuals: boolean,
}) => {
  const location = useLocation();
  const currentUser = useCurrentUser();
  const updateCurrentUser = useUpdateCurrentUser();
  const navigate = useNavigate();
  const {openDialog} = useDialog();
  const {flash} = useMessages();
  const [filters, setFilters] = useState(() => getInitialFilters(location.query));

  const handleCheck = useCallback((filter: string) => {
    let newFilters: string[] = [];
    if (Array.isArray(filters) && filters.includes(filter)) {
      newFilters = filters.filter(f => f !== filter);
    } else {
      newFilters = [...filters, filter];
    }
    setFilters(newFilters);
    const newLocation = {...location.location, search: qs.stringify({...location.query, filters: newFilters}, { arrayFormat: 'repeat' })};
    navigate(newLocation);
  }, [filters, location.query, location.location, navigate]);

  const handleHideMap = useCallback(() => {
    let undoAction;
    if (currentUser) {
      void updateCurrentUser({
        hideFrontpageMap: true
      })
      undoAction = () => {
        void updateCurrentUser({hideFrontpageMap: false})
      }
    } else {
      setShowMap(false)
      undoAction = () => setShowMap(true)
    }
    flash({messageString: "Hid map from Frontpage", action: undoAction})
  }, [currentUser, flash, setShowMap, updateCurrentUser]);

  const groupIcon = <GroupIconSVG className="size-[1.2rem]"/>;
  const eventIcon = <ArrowSVG className="size-[1.2rem]"/>;
  const personIcon = <PersonSVG className="size-[1.2rem]"/>;

  return (
    <Paper>
      <div className="overflow-hidden rounded-t-[4px]">
        {availableFilters.map((value, i) => {
          const checked = filters.includes(value)
          return (
            <span
              className={classNames(
                "inline-block cursor-pointer px-2.5 py-2",
                checked ? "bg-grey-500 hover:bg-grey-400" : "hover:bg-grey-200",
                i === 0 && "pl-4",
                i === (availableFilters.length - 1) && "pr-4",
              )}
              key={value}
              onClick={() => handleCheck(value)}
            >
              <span
                className={classNames("type-body2", checked && "text-always-white")}
              >
                {value}
              </span>
            </span>
          );
        })}
      </div>
      <SimpleDivider className="mt-0" />
      <div className="mb-2 max-md:flex">
        <div
          className={FILTER_SECTION_CLASSES}
        >
          <span className="max-md:hidden">
            {groupIcon}
          </span>
          <span className={classNames("hidden max-md:block", !showGroups && "opacity-30")} onClick={toggleGroups}>
            {groupIcon}
          </span>
          <span className="ml-2.5 type-body2 max-md:hidden">Groups</span>
          <span className="ml-auto max-md:hidden">
            <TooltipSpan title="Create New Group">
              <AddIcon
                className={classNames(ACTION_ICON_CLASSES, "max-md:hidden")}
                onClick={createFallBackDialogHandler(
                  openDialog, "GroupFormDialog",
                  ({onClose}) => <GroupFormDialog onClose={onClose}/>,
                  currentUser
                )}
              />
            </ TooltipSpan>
            <TooltipSpan title="Hide groups from map">
              <VisibilityIcon 
                onClick={toggleGroups}
                className={classNames(
                  ACTION_ICON_CLASSES,
                  "cursor-pointer",
                  showGroups ? "text-grey-alpha/40" : "text-normal",
                )}
              />
            </TooltipSpan>
          </span>
        </div>
        <div 
          className={FILTER_SECTION_CLASSES}>
          <span className="max-md:hidden">
            {eventIcon}
          </span>
          <span className={classNames("hidden max-md:block", !showEvents && "opacity-30")} onClick={toggleEvents}>
            {eventIcon}
          </span>
          <span className="ml-2.5 type-body2 max-md:hidden"> Events </span>
          <span className="ml-auto max-md:hidden">
            {currentUser && <TooltipSpan title="Create New Event">
              <AddIcon
                className={classNames(ACTION_ICON_CLASSES, "max-md:hidden")}
                onClick={() => navigate({ pathname: '/newPost', search: `?eventForm=true`})}
              />
            </TooltipSpan>}
            <TooltipSpan title="Hide events from map">
              <VisibilityIcon
                onClick={toggleEvents}
                className={classNames(
                  ACTION_ICON_CLASSES,
                  "cursor-pointer",
                  showEvents ? "text-grey-alpha/40" : "text-normal",
                )}
              />
            </TooltipSpan>
          </span>
        </div>
        <div
          className={FILTER_SECTION_CLASSES}
        >
          <span className="max-md:hidden">
            {personIcon}
          </span>
          <span className={classNames("hidden max-md:block", !showIndividuals && "opacity-30")} onClick={toggleIndividuals}>
            {personIcon}
          </span>
          <span className="ml-2.5 type-body2 max-md:hidden"> Individuals </span>
          <span className="ml-auto max-md:hidden">
            <TooltipSpan title="Add your location to the map">
              <AddIcon className={classNames(ACTION_ICON_CLASSES, "max-md:hidden")} onClick={
                createFallBackDialogHandler(
                  openDialog, "SetPersonalMapLocationDialog",
                  ({onClose}) => <SetPersonalMapLocationDialog onClose={onClose} />,
                  currentUser
                )
              }/>
            </TooltipSpan>
            <TooltipSpan title="Hide individual user locations from map">
              <VisibilityIcon
                onClick={toggleIndividuals}
                className={classNames(
                  ACTION_ICON_CLASSES,
                  "cursor-pointer",
                  showIndividuals ? "text-grey-alpha/40" : "text-normal",
                )}
              />
            </TooltipSpan>
          </span>
        </div>
      </div>
      <SimpleDivider className="max-md:hidden" />
      <div
        className="mb-2 flex cursor-pointer items-center px-4 py-2 max-md:hidden max-md:grow max-md:px-[22px]"
        onClick={createFallBackDialogHandler(
          openDialog, "EventNotificationsDialog",
          ({onClose}) => <EventNotificationsDialog onClose={onClose} />,
          currentUser
        )}
      >
        <EmailIcon className="relative top-0 ml-0 size-[0.7em] cursor-pointer" />
        <span className="ml-2.5 type-body2 max-md:hidden"> Subscribe to events</span>
      </div>
      {showHideMap && <span>
        <TooltipSpan title="Hide the map from the frontpage">
          <div className={classNames(FILTER_SECTION_CLASSES, "bg-panel-darken05")}>
            {/* <CloseIcon />  */}
            <span
              className="ml-auto cursor-pointer type-body2 text-[1rem] max-md:hidden"
              onClick={handleHideMap}
            >
              Hide Map
            </span>
          </div>
        </TooltipSpan>
      </span>}
    </Paper>
  );
}

export default CommunityMapFilter;


