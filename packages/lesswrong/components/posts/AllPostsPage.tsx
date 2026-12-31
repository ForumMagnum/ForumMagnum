"use client";

import React, { Ref, useCallback, useState } from 'react';
import classNames from 'classnames';
import { useUpdateCurrentUser } from '../hooks/useUpdateCurrentUser';
import { useLocation } from '../../lib/routeUtil';
import { useCurrentUser } from '../common/withUser';
import { MAX_LOW_KARMA_THRESHOLD } from '../../lib/collections/posts/views'
import { AnalyticsContext, useTracking } from "../../lib/analyticsEvents";
import { getSortOrderOptions } from '../../lib/collections/posts/dropdownOptions';
import { isFriendlyUI } from '../../themes/forumTheme';
import DeferRender from '../common/DeferRender';
import { TooltipRef } from '../common/FMTooltip';
import SingleColumnSection from "../common/SingleColumnSection";
import SectionTitle from "../common/SectionTitle";
import SortButton from "../icons/SortButton";
import SettingsButton from "../icons/SettingsButton";
import PostsListSettings from "./PostsListSettings";
import AllPostsList from "./AllPostsList";
import { getAllPostsDefaults } from './allPostsQueryParams';
import { returnIfValidNumber } from '@/lib/utils/typeGuardUtils';

const formatSort = (sorting: PostSortingMode) => {
  const sort = getSortOrderOptions()[sorting].label
  return isFriendlyUI() ? sort : `Sorted by ${sort}`;
}

const AllPostsPage = () => {
  const currentUser = useCurrentUser();
  const updateCurrentUser = useUpdateCurrentUser();
  const {query} = useLocation();
  const {captureEvent} = useTracking();

  const [showSettings, setShowSettings] = useState<boolean>(!!currentUser?.allPostsOpenSettings);

  const toggleSettings = useCallback(() => {
    const newValue = !showSettings;
    setShowSettings(newValue);
    captureEvent("toggleSettings", {
      action: newValue,
      listContext: "allPostsPage",
    });
    if (currentUser) {
      void updateCurrentUser({
        allPostsOpenSettings: newValue,
      });
    }
  }, [showSettings, captureEvent, currentUser, updateCurrentUser]);

  const defaults = getAllPostsDefaults(currentUser);
  const currentTimeframe = query.timeframe || defaults.timeframe;
  const currentSorting = (query.sortedBy   || defaults.sortedBy) as PostSortingMode;
  const currentFilter = query.filter       || defaults.filter;
  const currentKarmaThreshold = returnIfValidNumber(query.karmaThreshold) ?? defaults.karmaThreshold;
  const currentShowLowKarma = currentKarmaThreshold === MAX_LOW_KARMA_THRESHOLD;
  const currentIncludeEvents = query.includeEvents ? query.includeEvents === 'true' : defaults.includeEvents;
  return (
    <>
      <AnalyticsContext pageContext="allPostsPage">
        <SingleColumnSection>
        <DeferRender ssr={false}>
          <TooltipRef
            title={`${showSettings ? "Hide": "Show"} options for sorting and filtering`}
            placement="top-end"
          >
            {(ref: Ref<HTMLDivElement>) => <div ref={ref} className="cursor-pointer" onClick={toggleSettings}>
              <SectionTitle title={"All Posts"}>
                {isFriendlyUI() ?
                  <SortButton label={formatSort(currentSorting)} /> :
                  <SettingsButton label={`Sorted by ${ getSortOrderOptions()[currentSorting].label }`}/>
                }
              </SectionTitle>
            </div>}
          </TooltipRef>
          {isFriendlyUI() && !showSettings && <hr className="border-t border-r-0 border-b-0 border-l-0 border-grey-300" />}
          <div
            className={classNames(
              "grid motion-reduce:transition-none",
              // Fade out before collapsing; expand before fading in.
              "transition-[grid-template-rows] duration-180",
              showSettings ? "grid-rows-[1fr] delay-0" : "grid-rows-[0fr] delay-120",
            )}
            inert={!showSettings}
          >
            <div className={classNames(
              "min-h-0 overflow-hidden transition-[opacity,visibility] duration-[120ms,0ms] ease-[ease,linear] motion-reduce:transition-none motion-reduce:duration-0 motion-reduce:ease-[ease]",
              showSettings ? "visible opacity-100 delay-[180ms,0ms]" : "invisible opacity-0 delay-[0ms,120ms] motion-reduce:delay-0",
            )}>
              <PostsListSettings
                hidden={false}
                currentTimeframe={currentTimeframe}
                currentSorting={currentSorting}
                currentFilter={currentFilter}
                currentShowLowKarma={currentShowLowKarma}
                currentIncludeEvents={currentIncludeEvents}
                persistentSettings
                showTimeframe
              />
            </div>
          </div>
          <AllPostsList
            {...{
              currentTimeframe,
              currentSorting,
              currentFilter,
              currentShowLowKarma,
              currentIncludeEvents,
              showSettings,
            }}
          />
        </DeferRender>
        </SingleColumnSection>
      </AnalyticsContext>
    </>
  );
}

export default AllPostsPage;


