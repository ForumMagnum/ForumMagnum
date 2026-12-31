import { useForumType } from '@/components/hooks/useForumType';
import React from "react";
import { siteNameWithArticleSetting, explanationText, maintenanceTime } from '@/lib/instanceSettings';
import { ExpandedDate } from "../common/FormatDate";
import { isMobile } from "../../lib/utils/isMobile";
import classNames from "classnames";
import startCase from "lodash/startCase";
import SingleColumnSection from "./SingleColumnSection";
import { useCurrentTime } from "@/lib/utils/timeUtil";

const urgentCutoff = 2 * 60 * 60 * 1000; // 2 hours

const MaintenanceBanner = () => {
  const { forumType } = useForumType();
  const maintenanceTimeValue = maintenanceTime.get(forumType);
  const now = useCurrentTime();
  if (!maintenanceTimeValue) return <></>;
  const isUrgent = new Date(maintenanceTimeValue).getTime() - now.getTime() < urgentCutoff;
  return (
    <SingleColumnSection
      className={classNames(
        "mt-[0.5em] w-full! rounded-[2px] border-2 bg-page-active-area-background p-5 font-serif",
        isMobile() ? "text-[1.3rem]" : "text-[1.5rem]",
        // Make border red just before the maintenance starts
        isUrgent ? "border-error-main" : "border-primary-main",
      )}
    >
      <div>
        {startCase(siteNameWithArticleSetting.get(forumType))} will be undergoing scheduled maintenance on{" "}
        <ExpandedDate date={maintenanceTimeValue} />
        {explanationText.get(forumType) || ""}
      </div>
    </SingleColumnSection>
  );
};

export default MaintenanceBanner;
