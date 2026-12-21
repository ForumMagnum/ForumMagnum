import mapValues from 'lodash/mapValues';
import { calculateActivityFactor } from './collections/useractivities/utils';
import { type ForumTypeString, defaultActivityHalfLife, defaultActivityWeight, curatedScoreBonus, defaultDecayFactorFastest, defaultDecayFactorSlowest, frontpageScoreBonus, defaultStartingAgeHours, timeDecayFactor } from './instanceSettings';
import { objectKeys } from './utils/typeGuardUtils';

export const TIME_DECAY_FACTOR = timeDecayFactor;
// Basescore bonuses for various categories
export const FRONTPAGE_BONUS = frontpageScoreBonus;
export const CURATED_BONUS = curatedScoreBonus;
export const SCORE_BIAS = 2;
export const DEFAULT_FRONTPAGE_PAGE_SIZE = 15;
export const MIN_ACTIVITY_FOR_RESERVED_RECENT_SLOTS = 0.7;

// NB: If you want to change this algorithm, make sure to also change the
// modifier functions below, and the SQL in updateScores.ts (until the refactor
// that is definitely immenent and will not get put off I'm sure ;)
export const recalculateScore = (item: VoteableType) => {
  // Age Check
  if ((item as any).postedAt) {
    const postedAt = (item as any).postedAt.valueOf();
    const now = new Date().getTime();
    const age = now - postedAt;
    const ageInHours = age / (60 * 60 * 1000);

    // use baseScore if defined, if not just use 0
    let baseScore = item.baseScore || 0;

    const frontpageBonus = (item as any).frontpageDate ? FRONTPAGE_BONUS : 0;
    const curatedBonus = (item as any).curatedDate ? CURATED_BONUS : 0;
    baseScore = baseScore + frontpageBonus + curatedBonus;

    // HN algorithm
    const newScore = Math.round((baseScore / Math.pow(ageInHours + SCORE_BIAS, TIME_DECAY_FACTOR))*1000000)/1000000;

    return newScore;
  } else {
    return item.baseScore ?? 0;
  }
};

export interface FrontpageScoringParams {
  karmaExponentUnread: number
  karmaExponentRead: number
  karmaExponentOffset: number
  readPenalty: number
  readPostsCap: number
  reservedRecentSlots: number
  commentWeight: number
  frontpageBonus: number
  curatedBonus: number
  startingAgeHours: number
  decayFactorSlowest: number
  decayFactorFastest: number
  activityWeight: number
  activityHalfLifeHours: number
}

export interface FrontpageScoringOverrides extends Partial<FrontpageScoringParams> {
  /** Used instead of the activity factor calculated from the visitor's visit history */
  activityFactor?: number
}

interface ResolvedFrontpageScoring extends FrontpageScoringParams {
  activityFactorOverride: number|undefined
}

interface NumericRange {
  min: number
  max: number
  integer?: boolean
}

interface ScoringParamSpec extends NumericRange {
  defaultValue: number
  requiresLogin?: boolean
}

// The ranges are what keeps the score defined when it's evaluated in SQL: the
// time decay's base stays positive (Postgres raises an error for a negative
// base with a fractional exponent, and for dividing by zero), zero karma is
// never raised to a negative power, and nothing overflows a double.
export const frontpageScoringParamSpecs: Record<keyof FrontpageScoringParams, ScoringParamSpec> = {
  karmaExponentUnread: { defaultValue: 1, min: 0, max: 10, requiresLogin: true },
  karmaExponentRead: { defaultValue: 1, min: 0, max: 10, requiresLogin: true },
  karmaExponentOffset: { defaultValue: 0, min: 0, max: 10000, requiresLogin: true },
  readPenalty: { defaultValue: 1, min: 0, max: 10, requiresLogin: true },
  readPostsCap: { defaultValue: 1, min: 0, max: 1, requiresLogin: true },
  reservedRecentSlots: { defaultValue: 0, min: 0, max: DEFAULT_FRONTPAGE_PAGE_SIZE, integer: true, requiresLogin: true },
  commentWeight: { defaultValue: 0, min: -1000, max: 1000 },
  frontpageBonus: { defaultValue: frontpageScoreBonus, min: -10000, max: 10000 },
  curatedBonus: { defaultValue: curatedScoreBonus, min: -10000, max: 10000 },
  startingAgeHours: { defaultValue: defaultStartingAgeHours, min: 0.01, max: 10000 },
  decayFactorSlowest: { defaultValue: defaultDecayFactorSlowest, min: 0, max: 10 },
  decayFactorFastest: { defaultValue: defaultDecayFactorFastest, min: 0, max: 10 },
  activityWeight: { defaultValue: defaultActivityWeight, min: 0, max: 100 },
  activityHalfLifeHours: { defaultValue: defaultActivityHalfLife, min: 1, max: 10000 },
};

const scoringOverrideRanges: Record<keyof FrontpageScoringOverrides, NumericRange> = {
  ...frontpageScoringParamSpecs,
  activityFactor: { min: 0, max: 1 },
};

const defaultFrontpageScoringParams: FrontpageScoringParams = mapValues(frontpageScoringParamSpecs, spec => spec.defaultValue);

const sharedFrontpageDefaults: Partial<FrontpageScoringParams> = {
  karmaExponentRead: 0.85,
  karmaExponentOffset: 40,
  readPostsCap: 0.5,
};
const recentDefaults: Partial<FrontpageScoringParams> = { ...sharedFrontpageDefaults, reservedRecentSlots: 2 };

export function getFrontpageScoringDefaults(tab: string, loggedIn: boolean): Partial<FrontpageScoringParams> | undefined {
  if (!loggedIn) return undefined;
  if (tab === "forum-classic") return recentDefaults;
  if (tab === "recombee-hybrid") return sharedFrontpageDefaults;
  return undefined;
}

export const isValidFrontpageScoringOverride = (name: keyof FrontpageScoringOverrides, value: unknown): value is number => {
  const { min, max, integer } = scoringOverrideRanges[name];
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max && (!integer || Number.isInteger(value));
};

/**
 * Overrides arrive as unvalidated JSON from the client and end up inside query
 * expressions, where a string like "$fieldName" would be read as a reference
 * to that field. So this rejects everything except known parameters with
 * in-range numeric values, whatever the declared type says.
 */
export function resolveFrontpageScoring(overrides: FrontpageScoringOverrides, currentUser: DbUser|null): ResolvedFrontpageScoring {
  const scoring = { ...defaultFrontpageScoringParams };
  for (const name of objectKeys(overrides)) {
    const value = overrides[name];
    if (!Object.hasOwn(scoringOverrideRanges, name) || !isValidFrontpageScoringOverride(name, value)) {
      throw new Error(`Invalid frontpage scoring override: ${name}=${JSON.stringify(value)}`);
    }
    if (name !== "activityFactor" && (currentUser || !frontpageScoringParamSpecs[name].requiresLogin)) {
      scoring[name] = value;
    }
  }
  return { ...scoring, activityFactorOverride: overrides.activityFactor };
}

export interface TimeDecayParams {
  ageOffsetHours: number
  exponent: number
  activityFactor: number|null
}

export interface ScoreTerm {
  label: string
  readLabel?: string
  expr: AnyBecauseHard
}

export const getFrontpageActivityFactor = (scoring: ResolvedFrontpageScoring, visitorActivity: DbUserActivity|null) =>
  scoring.activityFactorOverride ?? calculateActivityFactor(visitorActivity?.activityArray, scoring.activityHalfLifeHours);

export const getFrontpageTimeDecayParams = (scoring: ResolvedFrontpageScoring, visitorActivity: DbUserActivity|null): TimeDecayParams => {
  // See lib/collections/useractivities/collection.ts for a high-level overview
  const activityFactor = getFrontpageActivityFactor(scoring, visitorActivity);

  // Higher timeDecayFactor => more recency bias
  const timeDecayFactor = Math.min(
    scoring.decayFactorSlowest * (1 + (scoring.activityWeight * activityFactor)),
    scoring.decayFactorFastest
  );

  return { ageOffsetHours: scoring.startingAgeHours, exponent: timeDecayFactor, activityFactor };
}

// SCORE_BIAS is used in updateScores.ts which is used for all votable documents, this here is used for frontpage posts only. SCORE_BIAS is weirdly name. 
// It is just adding to the age of the post to make the score decay faster, preventing low karma posts getting on the frontpage for very long.
const getAgeOffset = (forumType: ForumTypeString) => forumType === 'LessWrong' ? 6 : SCORE_BIAS

export const getStandardTimeDecayParams = (forumType: ForumTypeString): TimeDecayParams => ({
  ageOffsetHours: getAgeOffset(forumType),
  exponent: TIME_DECAY_FACTOR,
  activityFactor: null,
});

export const postAgeInHoursExpr = () => ({
  $divide: [
    { $subtract: [new Date(), "$postedAt"] },
    60 * 60 * 1000,
  ],
});

export const timeDecayExpr = ({ ageOffsetHours, exponent }: TimeDecayParams) => ({
  $pow: [{ $add: [postAgeInHoursExpr(), ageOffsetHours] }, exponent],
});

const karmaExpr = (offset: number, exponent: number | MongoExpression<DbPost>) => ({
  $cond: {
    if: { $lt: ["$baseScore", offset] },
    then: "$baseScore",
    else: { $add: [offset, { $pow: [{ $subtract: ["$baseScore", offset] }, exponent] }] },
  },
});

const karmaLabel = (offset: number, exponent: number) =>
  exponent === 1 ? "Karma" : `Karma (linear to ${offset}, then ^ ${exponent})`;

export function usesReadStatusForScore({ karmaExponentRead, karmaExponentUnread, readPenalty }: FrontpageScoringParams) {
  return karmaExponentRead !== karmaExponentUnread || readPenalty !== 1;
}

export function getPostScoreTerms(scoring: FrontpageScoringParams, readPostIds: string[]) {
  const { karmaExponentRead, karmaExponentUnread, karmaExponentOffset, readPenalty, commentWeight } = scoring;
  const isRead = { _id: { $in: readPostIds } };
  const exponent = karmaExponentRead !== karmaExponentUnread
    ? { $cond: { if: isRead, then: karmaExponentRead, else: karmaExponentUnread } }
    : karmaExponentUnread;
  const karma = {
    label: karmaLabel(karmaExponentOffset, karmaExponentUnread),
    readLabel: karmaLabel(karmaExponentOffset, karmaExponentRead),
    expr: exponent === 1 ? "$baseScore" : karmaExpr(karmaExponentOffset, exponent),
  };

  return {
    additiveTerms: [
      karma,
      ...(commentWeight !== 0
        ? [{ label: `Comments × ${commentWeight}`, expr: { $multiply: ["$commentCount", commentWeight] } }]
        : []),
    ],
    multiplicativeTerms: readPenalty === 1 ? [] : [
      { label: "Read penalty", expr: { $cond: { if: isRead, then: readPenalty, else: 1 } } },
    ],
  };
}

export const postScoreModifiers = ({ frontpageBonus, curatedBonus }: FrontpageScoringParams): ScoreTerm[] => [
  { label: "Frontpage bonus", expr: {$cond: {if: "$frontpageDate", then: frontpageBonus, else: 0}} },
  { label: "Curated bonus", expr: {$cond: {if: "$curatedDate", then: curatedBonus, else: 0}} },
];

