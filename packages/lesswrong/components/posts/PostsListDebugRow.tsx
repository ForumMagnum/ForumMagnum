import React from 'react';
import classNames from 'classnames';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import LWTooltip from '../common/LWTooltip';
import { SuspenseWrapper } from '../common/SuspenseWrapper';
import { visitorScenarioOptions, type PostsListDebugSettings } from './postsListDebugContext';
import type { PostsItemConfig } from './usePostsItem';

const FrontpagePostScoreBreakdownQuery = gql(`
  query FrontpagePostScoreBreakdown($postId: String!, $filterSettings: JSON!, $scoringOverrides: JSON) {
    FrontpagePostScoreBreakdown(postId: $postId, filterSettings: $filterSettings, scoringOverrides: $scoringOverrides) {
      filteredScore
      additiveTerms {
        label
        value
      }
      multiplicativeTerms {
        label
        value
      }
      ageHours
      ageOffsetHours
      decayExponent
      decayDivisor
      activityFactor
    }
  }
`);

const SCORE_CLASSES = "cursor-default pr-2 text-right text-[13px] font-semibold text-primary-main";
const SECTION_TITLE_CLASSES = "mt-2 mb-0.5 font-semibold text-primary";

function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

function getActivityFactorSource(settings: PostsListDebugSettings): string {
  if (settings.scenario === "actual") {
    return "From your visit history";
  }
  const scenarioLabel = visitorScenarioOptions.find(option => option.value === settings.scenario)?.label;
  return `Simulated: ${scenarioLabel}`;
}

const TermRow = ({ label, value, isIdentity }: { label: string, value: string, isIdentity?: boolean }) => {
  return <div className={classNames("flex justify-between gap-4", isIdentity && "opacity-50")}>
    <span>{label}</span>
    <span>{value}</span>
  </div>;
};

const ScoreBreakdownTooltip = ({ breakdown, notes, settings }: {
  breakdown: FrontpagePostScoreBreakdownQuery_FrontpagePostScoreBreakdown_FrontpagePostScoreBreakdown,
  notes: string[],
  settings: PostsListDebugSettings,
}) => {
  const { additiveTerms, multiplicativeTerms, ageHours, ageOffsetHours, decayExponent, decayDivisor, activityFactor } = breakdown;

  return <div className="max-w-[400px] min-w-[260px] px-4 py-3 text-[13px] text-secondary">
    <div className="mb-2 text-[16px] font-semibold text-primary">Score: {breakdown.filteredScore.toPrecision(3)}</div>
    {notes.map(note => <div key={note} className="mb-2 italic">{note}</div>)}

    <div className={SECTION_TITLE_CLASSES}>Sum of</div>
    {additiveTerms.map(({ label, value }) =>
      <TermRow key={label} label={label} value={formatNumber(value)} isIdentity={value === 0} />
    )}

    {multiplicativeTerms.length > 0 && <>
      <div className={SECTION_TITLE_CLASSES}>Multiplied by</div>
      {multiplicativeTerms.map(({ label, value }) =>
        <TermRow key={label} label={label} value={`×${formatNumber(value)}`} isIdentity={value === 1} />
      )}
    </>}

    <div className={SECTION_TITLE_CLASSES}>Divided by time decay</div>
    <TermRow label="Age" value={`${ageHours.toFixed(1)} hours`} />
    <TermRow label={`(age + ${formatNumber(ageOffsetHours)})^${decayExponent.toFixed(3)}`} value={`÷${formatNumber(decayDivisor)}`} />
    {activityFactor === null
      ? <div className="text-right italic">Not adjusted for visit frequency</div>
      : <>
        <TermRow label="Activity factor" value={activityFactor.toFixed(3)} />
        <div className="text-right italic">{getActivityFactorSource(settings)}</div>
      </>}
  </div>;
};

function getPlacementNotes({ post, recombeeRecommId, curatedIconLeft }: PostsItemConfig): string[] {
  return [
    ...(recombeeRecommId ? ["Recommended by Recombee; its position doesn't come from this score."] : []),
    ...(curatedIconLeft ? ["Shown in the curated slot; its position doesn't come from this score."] : []),
    ...(post.sticky ? ["Stickied; shown above unstickied posts regardless of score."] : []),
  ];
}

const PostsListDebugScore = ({ item, settings }: {
  item: PostsItemConfig,
  settings: PostsListDebugSettings,
}) => {
  const { data } = useQuery(FrontpagePostScoreBreakdownQuery, {
    variables: {
      postId: item.post._id,
      filterSettings: settings.filterSettings,
      scoringOverrides: settings.scoringOverrides,
    },
  });
  const breakdown = data?.FrontpagePostScoreBreakdown;
  if (!breakdown) {
    return <div className={SCORE_CLASSES}>n/a</div>;
  }

  const notes = getPlacementNotes(item);
  return <LWTooltip
    title={<ScoreBreakdownTooltip breakdown={breakdown} notes={notes} settings={settings} />}
    placement="right-start"
    popperClassName="rounded-sm bg-paper shadow-lw-card"
    clickable
  >
    <div className={classNames(
      "cursor-default pr-2 text-right text-[13px]",
      notes.length > 0 ? "font-normal text-dim" : "font-semibold text-primary-main",
    )}>
      {breakdown.filteredScore.toPrecision(3)}
    </div>
  </LWTooltip>;
};

const PostsListDebugRow = ({ item, settings, children }: {
  item: PostsItemConfig,
  settings: PostsListDebugSettings,
  children: React.ReactNode,
}) => {
  return <div className="grid grid-cols-[52px_minmax(0,1fr)] items-center">
    <SuspenseWrapper name="PostsListDebugScore" fallback={<div className={SCORE_CLASSES}>…</div>}>
      <PostsListDebugScore item={item} settings={settings} />
    </SuspenseWrapper>
    {children}
  </div>;
};

export default PostsListDebugRow;
