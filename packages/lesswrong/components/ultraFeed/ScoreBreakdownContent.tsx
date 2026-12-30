import React from 'react';
import classNames from 'classnames';
import { PostScoreBreakdown, ThreadScoreBreakdown, FeedItemSourceType, FeedCommentMetaInfo, FeedPostMetaInfo } from './ultraFeedTypes';
import LWTooltip from '../common/LWTooltip';
import { DEFAULT_RANKING_CONFIG, buildRankingConfigFromSettings } from '../../server/ultraFeed/ultraFeedRankingConfig';
import { useUltraFeedSettings } from '../hooks/useUltraFeedSettings';

const SOURCE_SEPARATOR_CLASSES = "mr-1 inline text-[16px] text-primary not-italic";

interface ScoreSubTerm {
  name: string;
  value: string;
}

interface ScoreTermData {
  name: string;
  value: number;
  subTerms?: ScoreSubTerm[];
}

const formatScore = (value: number): string => {
  return value.toFixed(2);
};

const formatMultiplier = (value: number): string => {
  return `×${value.toFixed(2)}`;
};

const getUserRankingConfig = (settings?: ReturnType<typeof useUltraFeedSettings>['settings']) => {
  if (!settings?.resolverSettings?.unifiedScoring) {
    return DEFAULT_RANKING_CONFIG;
  }
  return buildRankingConfigFromSettings(settings.resolverSettings.unifiedScoring);
};

const splitZeroAndNonZeroTerms = (terms: ScoreTermData[]) => {
  const nonZero = terms.filter(c => Math.abs(c.value) >= 0.01);
  const zero = terms
    .filter(c => Math.abs(c.value) < 0.01)
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  return { nonZero, zero };
};

const sourceLabels: Record<FeedItemSourceType, string> = {
  'subscriptionsPosts': 'you follow the author',
  'subscriptionsComments': 'comments by authors you follow',
  'recombee-lesswrong-ultrafeed': 'personalized AI-recommendation based on your reads and votes',
  'hacker-news': 'recently published post',
  'bookmarks': 'you bookmarked this',
  'quicktakes': 'recent Quick Take',
  'recentComments': 'recent comments',
  'spotlights': 'LessWrong featured item',
};

const sourceTooltips: Partial<Record<FeedItemSourceType, string>> = {
  'recombee-lesswrong-ultrafeed': 'LessWrong uses Recombee, trained on your reads and votes',
  'bookmarks': 'Bookmarks are inserted periodically into your feed to remind you about them, you can turn this off in the settings',
};

function getPostTermExplanations(settings?: ReturnType<typeof useUltraFeedSettings>['settings']): Record<string, string> {
  const config = getUserRankingConfig(settings);
  const postConfig = config.posts;
  const subscribedBonusSetting = settings?.resolverSettings?.unifiedScoring?.subscribedBonusSetting ?? 3;
  const bias = postConfig.timeDecayBias;
  const scale = postConfig.timeDecayScale;
  
  return {
    "Subscribed Author": `Bonus for posts from authors you follow. Formula: subscribedBonusSetting × 2 = ${subscribedBonusSetting} × 2 = ${postConfig.subscribedBonus}. Configurable in settings (0-5, gives 0-10 bonus)`,
    "Karma Bonus (time-decaying)": `Decay: min(karma × ${scale}^0.25 / (ageHrs + ${bias})^0.25, ${postConfig.karmaMaxBonus}). Age 0: 100%, 1day: 78%, 3days: 67%, 1week: 56%. All items start with base 1 point.`,
    "Karma Bonus (timeless)": `No time decay: min(karma^${postConfig.karmaSuperlinearExponent} / ${postConfig.karmaDivisor}, ${postConfig.karmaMaxBonus}). Used for personalized recommendations and author subscriptions. All items start with base 1 point.`,
    "Topic Affinity": `Bonus for posts on topics you read often (0-${postConfig.topicAffinityMaxBonus}, TODO)`,
    "Base Value": "All items start with a base value of 1 point before any bonuses are applied",
  };
}

function getThreadTermExplanations(settings?: ReturnType<typeof useUltraFeedSettings>['settings']): Record<string, string> {
  const config = getUserRankingConfig(settings);
  const threadConfig = config.threads;
  const postConfig = config.posts;
  const subscribedBonusSetting = settings?.resolverSettings?.unifiedScoring?.subscribedBonusSetting ?? 3;
  const bias = threadConfig.timeDecayBias;
  const scale = threadConfig.timeDecayScale;
  
  return {
    "Subscribed Comments": `Flat bonus per unread comment from authors you follow: subscribedBonusSetting × 2 = ${subscribedBonusSetting} × 2 = ${threadConfig.subscribedCommentBonus} per comment. Applies in addition to karma bonus. Configurable in settings (0-5, gives 0-10 per comment)`,
    "Prior Engagement": `+${threadConfig.engagementParticipationBonus} if commented, else +${threadConfig.engagementVotingBonus} if voted, else +${threadConfig.engagementViewingBonus} if viewed`,
    "Replies to You": `Someone replied to your comment (+${threadConfig.repliesToYouBonus}, TODO)`,
    "Your Post": `New comments on a post you wrote (+${threadConfig.yourPostBonus}, TODO)`,
    "Karma Bonus (time-decaying)": `For each unread comment, compute decayed karma = karma × ${scale}^0.25 / (commentAgeHrs + ${bias})^0.25. Sort unread comments by decayed karma, then apply rank weights 1, 1/2, 1/4, ... and cap at ${threadConfig.karmaMaxBonus}. In formula form: min(sum_by_decayed_karma_rank(decayedKarma_i × 0.5^rank_i), ${threadConfig.karmaMaxBonus}). Age 0: 100%, 1day: 78%, 3days: 67%, 1week: 56%. All items start with base 1 point.`,
    "Topic Affinity": `Bonus for threads on topics you read often (0-${postConfig.topicAffinityMaxBonus}) TODO`,
    "Quicktake": `Top-level comment is an unread quicktake (+${threadConfig.quicktakeBonus})`,
    "Read Post Context": `You've read the post, so you have context (+${threadConfig.readPostContextBonus})`,
    "Base Value": "All items start with a base value of 1 point before any bonuses are applied",
  };
}


const ScoreTerm = ({ 
  name, 
  value, 
  explanations,
  subTerms,
}: { 
  name: string; 
  value: number;
  explanations: Record<string, string>;
  subTerms?: ScoreSubTerm[];
}) => {
  const isZero = value === 0;
  const isNearZero = Math.abs(value) < 0.01;
  const sign = value > 0 ? '+' : value < 0 ? '' : '';
  const valueClass = isNearZero ? "text-primary opacity-50" : value > 0 ? "text-primary-main" : "text-error-main";
  const rowClass = classNames(isZero && "text-primary! opacity-50");
  const explanation = explanations[name] ?? '';
  
  const row = (
    <>
      <div className={classNames(
        "mb-1 flex justify-between text-[13px] text-secondary hover:bg-grey-alpha/5",
        rowClass,
      )}>
        <span className="mr-4 whitespace-nowrap">{name}</span>
        <span className={classNames("font-medium", valueClass)}>
          {sign}{formatScore(value)}
        </span>
      </div>
      {subTerms?.map(subTerm => (
        <div key={subTerm.name} className="-mt-0.5 mb-1 flex justify-between pl-4 text-[12px] text-secondary hover:bg-grey-alpha/5">
          <span className="mr-4 whitespace-nowrap">{subTerm.name}</span>
          <span className="font-medium">{subTerm.value}</span>
        </div>
      ))}
    </>
  );
  
  if (!explanation) {
    return row;
  }
  
  return (
    <LWTooltip title={explanation} placement="left" inlineBlock={false} As="div">
      {row}
    </LWTooltip>
  );
};

const MultiplierRow = ({ 
  label, 
  value, 
  tooltip 
}: { 
  label: string; 
  value: number; 
  tooltip: string;
}) => {
  const isNeutral = Math.abs(value - 1) < 0.01;
  const isPenalty = value < 1;
  
  return (
    <LWTooltip 
      title={tooltip}
      placement="left"
      inlineBlock={false}
      As="div"
    >
      <div className={classNames(
        "text-[13px] italic",
        isPenalty ? "text-error-main" : "text-secondary",
        isNeutral && "opacity-50",
      )}>
        {label}: ×{formatScore(value)}
      </div>
    </LWTooltip>
  );
};

type SourcesSectionProps = 
  | { sources?: FeedItemSourceType[]; metaInfo?: FeedPostMetaInfo; itemType: 'post' }
  | { sources?: FeedItemSourceType[]; metaInfo?: FeedCommentMetaInfo; itemType: 'commentThread' };

const SourcesSection = ({ sources, metaInfo, itemType }: SourcesSectionProps) => {
  if (!sources || sources.length === 0) {
    return null;
  }
  
  return (
    <div className="mb-3 border-b border-grey-alpha/15 pb-3 text-[16px] leading-[1.5]">
      <span className="mr-1 inline text-[16px] text-secondary italic">Shown to you because</span>
      {sources.map((source, index) => {
        let label = sourceLabels[source];
        // Only comment threads have isParentPostRead context
        if (source === 'recentComments' && itemType === 'commentThread' && metaInfo?.isParentPostRead) {
          label = 'Recent comments on a post you read';
        }
        
        const tooltip = sourceTooltips[source];
        const tagContent = <span className="inline text-[16px] text-primary italic">{label}</span>;
        const isLast = index === sources.length - 1;
        
        if (tooltip) {
          return (
            <span key={source}>
              <LWTooltip title={tooltip} placement="top">
                {tagContent}
              </LWTooltip>
              {!isLast && <span className={SOURCE_SEPARATOR_CLASSES}>,</span>}
            </span>
          );
        }
        
        return (
          <span key={source}>
            {tagContent}
            {!isLast && <span className={SOURCE_SEPARATOR_CLASSES}>,</span>}
          </span>
        );
      })}
    </div>
  );
};

const ScoreBreakdown = ({ 
  total, 
  terms, 
  multipliers, 
  explanations 
}: { 
  total: number;
  terms: ScoreTermData[];
  multipliers: Array<{ label: string; value: number; tooltip: string }>;
  explanations: Record<string, string>;
}) => {
  const { nonZero, zero } = splitZeroAndNonZeroTerms(terms);
  const baseValue = { name: "Base Value", value: 1 };
  
  return (
    <>
      <div className="mb-3 text-[16px] font-semibold text-primary">
        Total Score: {formatScore(total)}
      </div>
      
      <div className="mb-3">
        {nonZero.map(({ name, value, subTerms }) => (
          <ScoreTerm key={name} name={name} value={value} explanations={explanations} subTerms={subTerms} />
        ))}
        <ScoreTerm key="base" name={baseValue.name} value={baseValue.value} explanations={explanations} />
        {zero.map(({ name, value, subTerms }) => (
          <ScoreTerm key={name} name={name} value={value} explanations={explanations} subTerms={subTerms} />
        ))}
      </div>
      
      {multipliers.map((multiplier) => (
        <MultiplierRow 
          key={multiplier.label}
          label={multiplier.label}
          value={multiplier.value}
          tooltip={multiplier.tooltip}
        />
      ))}
    </>
  );
};

export const PostScoreBreakdownContent = ({ breakdown, sources, metaInfo }: { breakdown: PostScoreBreakdown; sources?: FeedItemSourceType[]; metaInfo?: FeedPostMetaInfo }) => {
  const { settings } = useUltraFeedSettings();
  const { terms, typeMultiplier, total } = breakdown;
  
  const isRecombeeOrSubscription = sources?.includes('recombee-lesswrong-ultrafeed') || sources?.includes('subscriptionsPosts');
  const karmaBonusLabel = isRecombeeOrSubscription ? "Karma Bonus (timeless)" : "Karma Bonus (time-decaying)";
  const karmaSubTerms = !isRecombeeOrSubscription && breakdown.timeDecayKarmaDetails ? [
    { name: "Karma", value: formatScore(breakdown.timeDecayKarmaDetails.karma) },
    { name: "Time-decay multiplier", value: formatMultiplier(breakdown.timeDecayKarmaDetails.timeDecayMultiplier) },
  ] : undefined;
  
  const allTerms = [
    { name: "Subscribed Author", value: terms.subscribedBonus },
    { name: karmaBonusLabel, value: terms.karmaBonus, subTerms: karmaSubTerms },
    { name: "Topic Affinity", value: terms.topicAffinityBonus },
  ];
  
  const multipliers = [
    {
      label: "Type Multiplier",
      value: typeMultiplier,
      tooltip: Math.abs(typeMultiplier - 1) < 0.01 
        ? "No type multiplier applied (1.0×)"
        : `Posts are multiplied by ${typeMultiplier}× to adjust their relative priority vs threads`
    }
  ];
  
  return (
    <>
      <SourcesSection sources={sources} metaInfo={metaInfo} itemType="post" />
      <ScoreBreakdown 
        total={total}
        terms={allTerms}
        multipliers={multipliers}
        explanations={getPostTermExplanations(settings)}
      />
    </>
  );
};

export const ThreadScoreBreakdownContent = ({ breakdown, sources, metaInfo }: { breakdown: ThreadScoreBreakdown; sources?: FeedItemSourceType[]; metaInfo?: FeedCommentMetaInfo }) => {
  const { settings } = useUltraFeedSettings();
  const { terms, repetitionPenaltyMultiplier, typeMultiplier, total } = breakdown;
  const karmaSubTerms = breakdown.timeDecayKarmaDetails ? [
    { name: "Rank-weighted karma", value: formatScore(breakdown.timeDecayKarmaDetails.karma) },
    { name: "Time-decay multiplier", value: formatMultiplier(breakdown.timeDecayKarmaDetails.timeDecayMultiplier) },
  ] : undefined;
  
  const allTerms = [
    { name: "Subscribed Comments", value: terms.unreadSubscribedCommentBonus },
    { name: "Prior Engagement", value: terms.engagementContinuationBonus },
    { name: "Replies to You", value: terms.repliesToYouBonus },
    { name: "Your Post", value: terms.yourPostActivityBonus },
    { name: "Karma Bonus (time-decaying)", value: terms.overallKarmaBonus, subTerms: karmaSubTerms },
    { name: "Topic Affinity", value: terms.topicAffinityBonus },
    { name: "Quicktake", value: terms.quicktakeBonus },
    { name: "Read Post Context", value: terms.readPostContextBonus },
  ];
  
  const multipliers = [
    {
      label: "Repetition Penalty",
      value: repetitionPenaltyMultiplier,
      tooltip: Math.abs(repetitionPenaltyMultiplier - 1) < 0.01 
        ? "No penalty is applied to this thread for having been shown recently"
        : "This item has been penalized since the same thread was already shown recently"
    },
    {
      label: "Type Multiplier",
      value: typeMultiplier,
      tooltip: Math.abs(typeMultiplier - 1) < 0.01 
        ? "No type multiplier applied (1.0×)"
        : `Threads are multiplied by ${typeMultiplier}× to adjust their relative priority`
    }
  ];
  
  return (
    <>
      <SourcesSection sources={sources} metaInfo={metaInfo} itemType="commentThread" />
      <ScoreBreakdown 
        total={total}
        terms={allTerms}
        multipliers={multipliers}
        explanations={getThreadTermExplanations(settings)}
      />
    </>
  );
};

