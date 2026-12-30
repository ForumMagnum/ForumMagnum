import React, { useCallback, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TooltipProps } from "recharts";
import { useThemeColor } from "../themes/useTheme";
import moment from "moment";
import { AnalyticsField, analyticsFieldsList, useAnalyticsSeries } from "../hooks/useAnalytics";
import startCase from "lodash/startCase";
import Checkbox, { CheckboxProps } from "@/lib/vendor/@material-ui/core/src/Checkbox/Checkbox";
import { useDialog } from "../common/withDialog";
import DateRangeModal from "./DateRangeModal";
import { Typography } from "../common/Typography";
import ForumDropdown from "../common/ForumDropdown";
import LWTooltip from "../common/LWTooltip";
import AnalyticsGraphSkeleton from "./AnalyticsGraphSkeleton";
import AnalyticsDisclaimers from "./AnalyticsDisclaimers";
import { useCurrentTime } from "@/lib/utils/timeUtil";

export const GRAPH_HEIGHT = 300;

export const ANALYTICS_GRAPH_CLASSES = "flex flex-col items-start gap-3 overflow-x-auto overflow-y-hidden";
const TOOLTIP_CLASSES = "rounded-sm border border-transparent bg-paper p-2.5 shadow-[0_4px_8px_--alpha(var(--lw-color-grey-alpha)/12%)] dark:border-grey-250 dark:shadow-none";
export const ANALYTICS_GRAPH_CONTROLS_CLASSES = "flex w-full items-end gap-8 pr-7 pl-[18px] max-[651px]:flex-col max-[651px]:items-start max-[651px]:gap-5";
export const ANALYTICS_GRAPH_CONTROL_FIELDS_CLASSES = "-mb-1.5 flex flex-row text-[14px] font-medium text-grey-900 max-[651px]:-ml-3.5 max-[651px]:flex-wrap";
const CHECKBOX_ICON_CLASSES = "flex size-[17px] items-center justify-center rounded-sm border border-grey-900";
const OVERALL_STAT_CLASSES = "flex! flex-col items-center text-[13px] font-medium";
const OVERALL_STAT_TOOLTIP_CLASSES = "max-w-[150px] rounded-none bg-grey-1000 px-2.5 py-1.5 text-center text-[12px] text-grey-0";

const dateOptions = {
  last7Days: {
    label: "Last 7 days",
    value: "last7Days",
  },
  last30Days: {
    label: "Last 30 days",
    value: "last30Days",
  },
  last90Days: {
    label: "Last 90 days",
    value: "last90Days",
  },
  allTime: {
    label: "All time",
    value: "allTime",
  },
  custom: {
    label: "Custom",
    value: "custom",
  }
} as const;

const startEndDateFromOption = (now: Date, option: string) => {
  switch (option) {
    case dateOptions.last7Days.value:
      return {
        startDate: moment(now).utc().subtract(7, "days").startOf("day").toDate(),
        endDate: moment(now).utc().endOf("day").toDate(),
      };
    case dateOptions.last30Days.value:
      return {
        startDate: moment(now).utc().subtract(30, "days").startOf("day").toDate(),
        endDate: moment(now).utc().endOf("day").toDate(),
      };
    case dateOptions.last90Days.value:
      return {
        startDate: moment(now).utc().subtract(90, "days").startOf("day").toDate(),
        endDate: moment(now).utc().endOf("day").toDate(),
      };
    case dateOptions.allTime.value:
      return {
        startDate: null,
        endDate: moment(now).utc().endOf("day").toDate(),
      };
    default:
      return {
        startDate: moment(now).utc().subtract(90, "days").startOf("day").toDate(),
        endDate: moment(now).utc().endOf("day").toDate(),
      };
  }
}

interface ColoredCheckboxProps extends CheckboxProps {
  fillColor: string;
}

const ColoredCheckbox: React.FC<ColoredCheckboxProps> = ({ fillColor, ...props }: ColoredCheckboxProps) => {
  return (
    <Checkbox
      className="py-2 pr-1.5 pl-4"
      icon={<span className={CHECKBOX_ICON_CLASSES}></span>}
      checkedIcon={
        <span className={CHECKBOX_ICON_CLASSES}>
          <span className="inline-block size-[11px] rounded-[2px] opacity-80" style={{ backgroundColor: fillColor }}></span>
        </span>
      }
      {...props}
    />
  );
};

export const AnalyticsGraph = ({
  userId,
  postIds,
  initialDisplayFields = ["views", "reads"],
  disclaimerEarliestDate,
}: {
  initialDisplayFields?: AnalyticsField[];
  userId?: string;
  postIds?: string[];
  disclaimerEarliestDate?: Date,
}) => {
  const LINE_COLORS: Record<AnalyticsField, string> = {
    reads: "#008800",
    views: useThemeColor(theme => theme.palette.primary.main),
    karma: useThemeColor(theme => theme.palette.primary.light),
    comments: useThemeColor(theme => theme.palette.grey[800]),
  };

  const [displayFields, setDisplayFields] = useState<AnalyticsField[]>(initialDisplayFields);
  const [dateOption, setDateOption] = useState<string>(dateOptions.last30Days.value);

  const now = useCurrentTime();
  const {startDate: fallbackStartDate, endDate: fallbackEndDate} = startEndDateFromOption(now, dateOption);
  const [displayStartDate, setDisplayStartDate] = useState<Date | null>(fallbackStartDate);
  const [displayEndDate, setDisplayEndDate] = useState<Date>(fallbackEndDate);

  const { openDialog } = useDialog();

  const {analyticsSeries: dataSeries, loading} = useAnalyticsSeries({
    userId,
    postIds,
    startDate: displayStartDate,
    endDate: displayEndDate,
  });

  const toggleField = (field: AnalyticsField) => {
    if (displayFields.includes(field) && displayFields.length > 1) {
      setDisplayFields((prev) => prev.filter((f) => f !== field));
    } else {
      setDisplayFields((prev) => [...prev, field]);
    }
  };

  const updateDisplayDates = useCallback((startDate: Date | null, endDate: Date) => {
    setDisplayStartDate(startDate);
    setDisplayEndDate(endDate);
  }, []);

  const handleDateOptionChange = useCallback((option: string) => {
    setDateOption(option);

    if (option !== dateOptions.custom.value) {
      const {startDate, endDate} = startEndDateFromOption(new Date(), option);
      updateDisplayDates(startDate, endDate);
    } else {
      openDialog({
        name: 'DateRangeModal',
        contents: ({onClose}) => <DateRangeModal
          onClose={onClose}
          startDate={displayStartDate}
          endDate={displayEndDate}
          updateDisplayDates={updateDisplayDates}
        />,
      });
    }
  }, [displayEndDate, displayStartDate, openDialog, updateDisplayDates]);

  const dataSeriesToDisplay = dataSeries?.map((dataPoint) => {
    // only select the fields we want to display
    return {
      date: dataPoint.date,
      ...displayFields.reduce<Partial<Record<AnalyticsField, number>>>((acc, field) => {
        acc[field] = dataPoint[field] ?? 0;
        return acc;
      }, {}),
    };
  });

  const overallStats = dataSeries.reduce((totals, dataPoint) => {
    totals.views += dataPoint.views ?? 0;
    totals.reads += dataPoint.reads ?? 0;
    return totals;
  }, {views: 0, reads: 0});

  const getTooltipContent = useCallback(({ active, payload }: TooltipProps<string, string>) => {
    if (!(active && payload && payload.length)) return null;

    const date = new Date(payload[0].payload["date"]);

    return (
      <div className={TOOLTIP_CLASSES}>
        <p className="text-[12px] font-semibold">{moment(date).format("MMM DD YYYY")}</p>
        {displayFields.map((field) => (
          <p key={field} className="text-[12px] font-medium">
            {`${startCase(field)}: ${payload[0].payload[field].toLocaleString()}`}
          </p>
        ))}
      </div>
    );
  }, [displayFields]);

  const dateOptionDropdown = (
    <ForumDropdown
      value={dateOption}
      options={dateOptions}
      onSelect={handleDateOptionChange}
      className="mb-4 ml-1 text-grey-1000 [&_.MuiButton-label]:text-[18px] [&_.MuiButton-label]:font-semibold"
    />
  );
  if (loading || (!userId && !postIds?.length)) {
    return (
      <AnalyticsGraphSkeleton dateOptionDropdown={dateOptionDropdown} />
    );
  }

  if (!dataSeriesToDisplay?.length || dataSeriesToDisplay.length === 1) {
    return (
      <Typography variant="body1" className="text-grey-500">
        <em>Not enough data for a graph</em>
      </Typography>
    );
  }

  const maxValue = dataSeriesToDisplay.reduce((maxVal, dataPoint) => {
    const currentMaxValue = Math.max(...displayFields.map(field => dataPoint[field as AnalyticsField] ?? 0));
    return Math.max(maxVal, currentMaxValue);
  }, 0);

  // Unfortunately this is the best workaround, see here: https://github.com/recharts/recharts/issues/2027
  const yAxisWidth = 26 + Math.ceil(maxValue.toLocaleString().length * 6);
  const strokeWidth = dataSeriesToDisplay.length > 180 ? 2 : 2;

  return (
    <div className={ANALYTICS_GRAPH_CLASSES}>
      {dateOptionDropdown}
      <div className={ANALYTICS_GRAPH_CONTROLS_CLASSES}>
        <div className="flex grow gap-8">
          <LWTooltip
            title="When someone clicks on your post it’s counted as a view"
            placement="bottom"
            tooltip={false}
            popperClassName={OVERALL_STAT_TOOLTIP_CLASSES}
            className={OVERALL_STAT_CLASSES}
          >
            <div className="text-[32px] font-bold">{overallStats.views}</div>
            <div>Views</div>
          </LWTooltip>
          <LWTooltip
            title="When someone views your post for longer than 30 sec it’s counted as a read"
            placement="bottom"
            tooltip={false}
            popperClassName={OVERALL_STAT_TOOLTIP_CLASSES}
            className={OVERALL_STAT_CLASSES}
          >
            <div className="text-[32px] font-bold">{overallStats.reads}</div>
            <div>Reads</div>
          </LWTooltip>
        </div>
        <div className={ANALYTICS_GRAPH_CONTROL_FIELDS_CLASSES}>
          {analyticsFieldsList.map((field) => (
            <label key={field} className="flex items-center max-[441px]:basis-1/2 max-[291px]:basis-full">
              <ColoredCheckbox
                checked={displayFields.includes(field)}
                onChange={() => toggleField(field as AnalyticsField)}
                fillColor={LINE_COLORS[field]}
              />
              {startCase(field)}
            </label>
          ))}
        </div>
      </div>
      <ResponsiveContainer width="100%" height={GRAPH_HEIGHT} className="mt-3 [&_.recharts-cartesian-axis-tick-value]:font-medium">
        <LineChart data={dataSeriesToDisplay} height={300} margin={{ right: 30 }}>
          <XAxis
            dataKey="date"
            interval={Math.floor(dataSeriesToDisplay.length / 5)}
            tickFormatter={(v: Date) => moment(v).format("MMM DD")}
          />
          <YAxis width={yAxisWidth} tickFormatter={(v: number) => v.toLocaleString()} />
          <CartesianGrid strokeDasharray="3 3" />
          <Tooltip content={getTooltipContent} />
          {displayFields.map((field) => (
            <Line key={field} dataKey={field} stroke={LINE_COLORS[field]} strokeWidth={strokeWidth} dot={false} animationDuration={300} />
          ))}
        </LineChart>
      </ResponsiveContainer>
      <AnalyticsDisclaimers
        earliestDate={disclaimerEarliestDate ?? displayStartDate ?? new Date(0)}
      />
    </div>
  );
};

export default AnalyticsGraph;
