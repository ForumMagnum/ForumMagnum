import React from 'react';
import classNames from 'classnames';
import { 
  TruncationLevel, 
  UltraFeedSettingsType,
  sourceWeightConfigs,
  truncationLevels,
  DEFAULT_SETTINGS,
  ThreadInterestModelFormState,
  CommentScoringFormState,
  UnifiedScoringFormState,
  UltraFeedAlgorithm
} from '../ultraFeedSettingsTypes';
import { FeedItemSourceType } from '../ultraFeedTypes';
import Slider from '@/lib/vendor/@material-ui/core/src/Slider';
import Checkbox from '@/lib/vendor/@material-ui/core/src/Checkbox';
import { ZodFormattedError } from 'zod';
import LWTooltip from '@/components/common/LWTooltip';
import ForumIcon from '@/components/common/ForumIcon';
import { userIsAdminOrMod } from '@/lib/vulcan-users/permissions';
import TagFilterSettings from '@/components/tagging/TagFilterSettings';
import { useFilterSettings } from '@/components/hooks/useFilterSettings';

const SETTING_GROUP_CLASSES = "w-full rounded-[4px] border border-grey-300 bg-paper px-8 py-6 max-md:p-4";
const GROUP_DESCRIPTION_CLASSES = "mb-4 [font-family:inherit] text-[1.1rem] text-dim [&_ul]:pl-[30px]";
const FORMULA_DESCRIPTION_CLASSES = "text-[0.9rem] leading-[2.5] font-semibold [&_code]:rounded-[4px] [&_code]:bg-grey-200 [&_code]:px-2 [&_code]:py-1 [&_code]:text-[0.8rem] [&_code]:font-semibold";
const SOURCE_WEIGHT_DESCRIPTION_CLASSES = "mt-1 text-[1.1rem] text-dim [&_code]:rounded-[4px] [&_code]:bg-grey-200 [&_code]:p-1 [&_code]:text-[0.8rem] [&_code]:font-semibold [&_ul]:pl-[30px]";
const SOURCE_WEIGHT_INPUT_CLASSES = "ml-3 w-20 rounded-[4px] border bg-default p-1.5 text-right text-primary";
const ERROR_MESSAGE_CLASSES = "mt-1 text-right text-[1.1rem] text-error-main";
const CHECKBOX_LABEL_CLASSES = "grow cursor-pointer text-[1.15rem]";
const TRUNCATION_SECTION_TITLE_CLASSES = "mb-3 [font-family:inherit] text-[1.2rem] font-semibold";
const TRUNCATION_ITEM_CLASSES = "mb-2 flex items-center justify-between";

interface CollapsibleSettingGroupProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  className?: string;
}

const CollapsibleSettingGroup: React.FC<CollapsibleSettingGroupProps> = ({
  title,
  children,
  defaultOpen = false,
  className,
}) => {
  const [isExpanded, setIsExpanded] = React.useState(defaultOpen);

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <div className={className}>
      <div
        className={classNames("flex cursor-pointer items-center", isExpanded ? "mb-4" : "mb-0")}
        onClick={toggleExpanded}
      >
        <div className="mr-2 text-[1.3rem] font-semibold">{title}</div>
        <LWTooltip title={isExpanded ? "Collapse" : "Expand"} hideOnTouchScreens>
          <ForumIcon
            icon="ThickChevronRight"
            className={classNames(
              "translate-y-0.5 align-middle text-grey-700 transition-transform duration-200 ease-in-out [--icon-size:18px] hover:text-grey-900",
              isExpanded && "rotate-90",
            )}
          />
        </LWTooltip>
      </div>
      {isExpanded && <>{children}</>}
    </div>
  );
};

export const TagFiltersSettings = ({ defaultOpen = true }: { defaultOpen?: boolean }) => {
  const { filterSettings, suggestedTagsQueryRef, setPersonalBlogFilter, setTagFilter, removeTagFilter } = useFilterSettings();
  return (
    <CollapsibleSettingGroup title="Tag Filters" defaultOpen={defaultOpen} className={SETTING_GROUP_CLASSES}>
      <p className={GROUP_DESCRIPTION_CLASSES}>
        Shared with the Recent posts list; changes take effect immediately in both. In this feed, Hidden and Required also filter recommendations and comment threads, and Reduced lowers their ranking. Karma adjustments only affect recent posts.
      </p>
      <TagFilterSettings
        filterSettings={filterSettings}
        suggestedTagsQueryRef={suggestedTagsQueryRef}
        setPersonalBlogFilter={setPersonalBlogFilter}
        setTagFilter={setTagFilter}
        removeTagFilter={removeTagFilter}
      />
    </CollapsibleSettingGroup>
  );
};

interface SourceWeightsSettingsProps {
  weights: Record<FeedItemSourceType, number | '' >;
  errors: Record<FeedItemSourceType, string | undefined>;
  onChange: (key: FeedItemSourceType, value: string | number) => void;
  defaultOpen?: boolean;
}

export const SourceWeightsSettings: React.FC<SourceWeightsSettingsProps> = ({
  weights,
  errors,
  onChange,
  defaultOpen = true,
}) => {
  return (
    <CollapsibleSettingGroup title="Source Weights" defaultOpen={defaultOpen} className={SETTING_GROUP_CLASSES}>
      <p className={GROUP_DESCRIPTION_CLASSES}>
        Adjust the relative frequency of different content types in your feed. Higher numbers mean more frequent items. Uses weighted sampling.
      </p>
      {sourceWeightConfigs.map((config) => {
        const { key: sourceKey, label, description } = config;
        const currentValue = weights[sourceKey];
        const errorMessage = errors[sourceKey];
        const sliderValue = typeof currentValue === 'number' ? currentValue : 0;

        return (
          <div key={sourceKey} className="mb-4">
            <div className="flex items-center gap-4">
              <label className="w-40 shrink-0 text-[1.15rem]">{label}</label>
              <Slider
                className="w-full grow"
                value={sliderValue}
                onChange={(event: React.ChangeEvent<{}>, newValue: number | number[]) => onChange(sourceKey, newValue as number)}
                min={0}
                max={100}
                step={5}
              />
              <input
                type="number"
                className={classNames(
                  SOURCE_WEIGHT_INPUT_CLASSES,
                  !!errorMessage ? "border-error-main" : "border-grey-400",
                )}
                value={currentValue}
                onChange={(e) => onChange(sourceKey, e.target.value)}
                min={0}
                max={100}
                step={5}
              />
            </div>
            <p className={SOURCE_WEIGHT_DESCRIPTION_CLASSES}>{description}</p>
            {errorMessage && (
              <p className={ERROR_MESSAGE_CLASSES}>{errorMessage}</p>
            )}
          </div>
        );
      })}
    </CollapsibleSettingGroup>
  );
};

const getCommentLevelLabel = (
  level: TruncationLevel,
  commentMap: Record<TruncationLevel, number>
): string => {
  // if (level === 'Very Short') return `${level} (2 lines)`; // uncomment if we reintroduce line clamp as default
  if (level === 'Full') return `${level} (no limit)`;
  const wordCount = commentMap[level];
  return typeof wordCount === 'number' ? `${level} (${wordCount} words)` : level;
};

const getPostLevelLabel = (
  level: TruncationLevel,
  postMap: Record<TruncationLevel, number>
): string => {
  if (level === 'Full') return `${level} (no limit)`;
  const wordCount = postMap[level];
  return typeof wordCount === 'number' ? `${level} (${wordCount} words)` : level;
};

type SimpleViewTruncationLevels = {
  commentCollapsedInitialLevel: TruncationLevel;
  commentExpandedInitialLevel: TruncationLevel;
  commentMaxLevel: TruncationLevel;
  postInitialLevel: TruncationLevel;
  postMaxLevel: TruncationLevel;
};

interface TruncationLevelDropdownProps {
  field: keyof SimpleViewTruncationLevels;
  value: TruncationLevel;
  onChange: (field: keyof SimpleViewTruncationLevels, value: TruncationLevel) => void;
  label: string;
  maps: { commentMap: Record<TruncationLevel, number>, postMap: Record<TruncationLevel, number> };
}

const TruncationLevelDropdown: React.FC<TruncationLevelDropdownProps> = ({
  field,
  value,
  onChange,
  label,
  maps
}) => {
  const isPostDropdown = field.startsWith('post');
  const getLabel = isPostDropdown
    ? (lvl: TruncationLevel) => getPostLevelLabel(lvl, maps.postMap)
    : (lvl: TruncationLevel) => getCommentLevelLabel(lvl, maps.commentMap);
  
  return (
    <div className={TRUNCATION_ITEM_CLASSES}>
      <label className="shrink-0 text-[1.1rem]">{label}</label>
      <select
        className="min-w-[120px] cursor-pointer rounded-[4px] border border-grey-400 bg-default px-2 py-1 text-center [font-family:inherit] text-[1.1rem] text-primary"
        value={value}
        onChange={(e) => onChange(field, e.target.value as TruncationLevel)}
      >
        {truncationLevels.map(levelOption => (
          <option key={levelOption} value={levelOption}>
            {getLabel(levelOption)}
          </option>
        ))}
      </select>
    </div>
  );
};

interface TruncationInputProps {
  field: 'postInitialWords' | 'postMaxWords' | 'commentCollapsedInitialWords' | 'commentExpandedInitialWords' | 'commentMaxWords' | 'lineClampNumberOfLines';
  value: number | '';
  onChange: (field: any, value: string | number) => void;
  label: string;
  error?: string;
  disabled?: boolean;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
}

const TruncationInput: React.FC<TruncationInputProps> = ({
  field,
  value,
  onChange,
  label,
  error,
  disabled,
  min = 10,
  max,
  step = 50,
  placeholder = 'unset',
}) => {
  const displayValue = value === '' ? '' : value;
  
  return (
    <div className={TRUNCATION_ITEM_CLASSES}>
      <label className="shrink-0 text-[1.1rem]">{label}</label>
      <input
        type="number"
        className={classNames(
          "ml-3 w-20 rounded-[4px] border p-1.5 text-right text-primary",
          !!error ? "border-error-main" : "border-grey-400",
          disabled ? "pointer-events-none bg-grey-100 opacity-50" : "bg-default",
        )}
        value={displayValue}
        onChange={(e) => onChange(field, e.target.value)}
        min={min}
        max={max}
        step={step}
        placeholder={placeholder}
        disabled={disabled}
      />
      {error && <p className={ERROR_MESSAGE_CLASSES}>{error}</p>}
    </div>
  );
};

const checkForNonstandardValues = (
  originalSettings: UltraFeedSettingsType,
  maps: { commentMap: Record<TruncationLevel, number>, postMap: Record<TruncationLevel, number> }
) => { 
  const commentMap = maps.commentMap;
  const postMap = maps.postMap;
  const allowedCommentValues = new Set(Object.values(commentMap));
  const allowedPostValues = new Set(Object.values(postMap));

  const { displaySettings } = originalSettings;

  // Temporarily commenting out lineclamp check while broken
  // if (displaySettings.lineClampNumberOfLines !== 0) return true;

  // Check if the current word count settings match standard truncation levels
  if (!allowedCommentValues.has(displaySettings.commentCollapsedInitialWords)) return true;
  if (!allowedCommentValues.has(displaySettings.commentExpandedInitialWords)) return true;
  if (!allowedCommentValues.has(displaySettings.commentMaxWords)) return true;
  if (!allowedPostValues.has(displaySettings.postInitialWords)) return true;
  if (!allowedPostValues.has(displaySettings.postMaxWords)) return true;

  return false;
};

export interface TruncationGridSettingsProps {
  levels: SimpleViewTruncationLevels;
  onChange: (field: keyof SimpleViewTruncationLevels, value: TruncationLevel) => void;
  originalSettings: UltraFeedSettingsType;
  defaultOpen?: boolean;
  postBreakpointError?: string;
  commentBreakpointError?: string;
  maps: { commentMap: Record<TruncationLevel, number>, postMap: Record<TruncationLevel, number> };
}

export const TruncationGridSettings: React.FC<TruncationGridSettingsProps> = ({
  levels,
  onChange,
  originalSettings,
  defaultOpen = true,
  postBreakpointError,
  commentBreakpointError,
  maps,
}) => {
  const showWarning = checkForNonstandardValues(originalSettings, maps);

  return (
    <CollapsibleSettingGroup title="Content Display Length" defaultOpen={defaultOpen} className={SETTING_GROUP_CLASSES}>
      <div className={GROUP_DESCRIPTION_CLASSES}>
        <ul>
          <li>If text is longer than max word in-place, "read more" triggers a popup.</li>
          <li>Some comments are deemphasized and will be truncated to a lower level.</li>
        </ul>
      </div>
      {showWarning && (
        <p className="text-[1.1rem] text-warning-main">
          Note: Some settings were customized in the Advanced view. Saving from the Simple view will overwrite them.
        </p>
      )}
      
      <div className="mb-5">
        <h4 className={TRUNCATION_SECTION_TITLE_CLASSES}>Posts</h4>
        <TruncationLevelDropdown
          field="postInitialLevel"
          value={levels.postInitialLevel}
          onChange={onChange}
          label="Initial words to display"
          maps={maps}
        />
        <TruncationLevelDropdown
          field="postMaxLevel"
          value={levels.postMaxLevel}
          onChange={onChange}
          label="Max words in-place"
          maps={maps}
        />
        {postBreakpointError && (
          <p className={ERROR_MESSAGE_CLASSES}>{postBreakpointError}</p>
        )}
      </div>

      <div className="mb-5">
        <h4 className={TRUNCATION_SECTION_TITLE_CLASSES}>Comments</h4>
        <TruncationLevelDropdown
          field="commentCollapsedInitialLevel"
          value={levels.commentCollapsedInitialLevel}
          onChange={onChange}
          label="Initial (deemphasized)"
          maps={maps}
        />
        <TruncationLevelDropdown
          field="commentExpandedInitialLevel"
          value={levels.commentExpandedInitialLevel}
          onChange={onChange}
          label="Initial (emphasized)"
          maps={maps}
        />
        <TruncationLevelDropdown
          field="commentMaxLevel"
          value={levels.commentMaxLevel}
          onChange={onChange}
          label="Max words in-place"
          maps={maps}
        />
        {commentBreakpointError && (
          <p className={ERROR_MESSAGE_CLASSES}>{commentBreakpointError}</p>
        )}
      </div>
    </CollapsibleSettingGroup>
  );
};

export interface AdvancedTruncationSettingsProps {
  values: {
    lineClampNumberOfLines: number | '';
    postInitialWords: number | '';
    postMaxWords: number | '';
    commentCollapsedInitialWords: number | '';
    commentExpandedInitialWords: number | '';
    commentMaxWords: number | '';
  };
  errors: {
    lineClampNumberOfLines?: string;
    postInitialWords?: string;
    postMaxWords?: string;
    commentCollapsedInitialWords?: string;
    commentExpandedInitialWords?: string;
    commentMaxWords?: string;
  };
  onLineClampChange: (value: number | string) => void;
  onWordCountChange: (field: 'postInitialWords' | 'postMaxWords' | 'commentCollapsedInitialWords' | 'commentExpandedInitialWords' | 'commentMaxWords', value: string | number) => void;
  defaultOpen?: boolean;
}

export const AdvancedTruncationSettings: React.FC<AdvancedTruncationSettingsProps> = ({
  values,
  errors,
  onLineClampChange,
  onWordCountChange,
  defaultOpen = true,
}) => {
  return (
    <CollapsibleSettingGroup title="Advanced Truncation" defaultOpen={defaultOpen} className={SETTING_GROUP_CLASSES}>
      <p className={GROUP_DESCRIPTION_CLASSES}>
        If text is longer than max word in-place, "read more" triggers a popup.
      </p>
      
      <div className="mb-5">
        <h4 className={TRUNCATION_SECTION_TITLE_CLASSES}>Posts</h4>
        <TruncationInput
          field="postInitialWords"
          value={values.postInitialWords}
          onChange={onWordCountChange}
          label="Initial words"
          error={errors.postInitialWords}
        />
        <TruncationInput
          field="postMaxWords"
          value={values.postMaxWords}
          onChange={onWordCountChange}
          label="Max words in-place"
          error={errors.postMaxWords}
        />
      </div>

      <div className="mb-5">
        <h4 className={TRUNCATION_SECTION_TITLE_CLASSES}>Comments</h4>
        {/* Temporarily commenting out lineclamp settings while broken
        <TruncationInput
          field="lineClampNumberOfLines"
          value={values.lineClampNumberOfLines}
          onChange={onLineClampChange}
          label="Truncate by line count"
          error={errors.lineClampNumberOfLines}
          min={0}
          max={10}
          step={1}
        />
        {values.lineClampNumberOfLines !== 0 && values.lineClampNumberOfLines !== '' && (
          <p className={classes.groupDescription}>
            When line clamp is non-zero, deemphasized comments are truncated based on number of lines instead of word count.
          </p>
        )}
        */}
        <p className={GROUP_DESCRIPTION_CLASSES}>
          Some comments are deemphasized and will be truncated to a shorter length.
        </p>
        <TruncationInput
          field="commentCollapsedInitialWords"
          value={values.commentCollapsedInitialWords}
          onChange={onWordCountChange}
          label="Initial (deemphasized)"
          error={errors.commentCollapsedInitialWords}
        />
        <TruncationInput
          field="commentExpandedInitialWords"
          value={values.commentExpandedInitialWords}
          onChange={onWordCountChange}
          label="Initial (emphasized)"
          error={errors.commentExpandedInitialWords}
        />
        <TruncationInput
          field="commentMaxWords"
          value={values.commentMaxWords}
          onChange={onWordCountChange}
          label="Max words in-place"
          error={errors.commentMaxWords}
        />
      </div>
    </CollapsibleSettingGroup>
  );
};

export interface ExploreExploitBiasSettingsProps {
  currentLogImpactFactor: number | ''; 
  onExploreBiasChange: (newExploreBiasValue: number) => void;
  defaultOpen?: boolean;
}

export const ExploreExploitBiasSettings: React.FC<ExploreExploitBiasSettingsProps> = ({
  currentLogImpactFactor,
  onExploreBiasChange,
  defaultOpen = true, 
}) => {
  // Convert logImpactFactor (0-3 range, where 0 is high exploration in LIF terms) to exploreBias (0-2 range, where 2 is high exploration)
  // exploreBias = 2 - logImpactFactor. Slider default is 1.5, means logImpactFactor = 0.5
  const exploreBiasValue = typeof currentLogImpactFactor === 'number' ? (2 - currentLogImpactFactor) : 1.5; 
  // Ensure slider value is within its bounds, clamping might be good defense if currentLogImpactFactor is outside expected 0-2 for (2-LIF)
  const clampedExploreBiasValue = Math.max(0, Math.min(2, exploreBiasValue));

  return (
    <CollapsibleSettingGroup title="Explore-Exploit Bias" defaultOpen={defaultOpen} className={SETTING_GROUP_CLASSES}>
      <p className={classNames(GROUP_DESCRIPTION_CLASSES, "whitespace-pre-line")}>
        Choose how much the feed prioritizes content based on your past engagement versus popular or new content.
      </p>
      <div className="mb-4">
        <div className="flex items-center gap-4">
          <label className="w-40 shrink-0 text-[1.15rem]">Explore Bias</label>
          <Slider
            className="w-full grow"
            value={clampedExploreBiasValue} // Slider displays 0-2 range
            onChange={(_, newValue) => onExploreBiasChange(newValue as number)}
            min={0}
            max={2}
            step={0.5}
          />
          <input
            type="number"
            className="ml-3 w-20 rounded-[4px] border border-grey-400 bg-default p-1.5 text-right text-primary"
            value={clampedExploreBiasValue} // Input displays 0-2 range
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              if (!isNaN(val)) {
                onExploreBiasChange(Math.max(0, Math.min(2, val)));
              }
            }}
            min={0}
            max={2}
            step={0.5}
          />
        </div>
        <div className={SOURCE_WEIGHT_DESCRIPTION_CLASSES}>
          <ul>
            <li>Left: Strongly prefer content related to what you've read, upvoted, commented on, or from authors you follow.</li>
            <li>Right: Indifferent to your past interactions, recommend what generally seems good.</li>
          </ul>
          <p>
            This adjusts <code>Log Impact Factor</code> and <code>Subscribed Author Boost</code> located in Advanced Settings and <code>Subscribed Author</code> proportion in Source Weights.
          </p>
        </div>
      </div>
    </CollapsibleSettingGroup>
  );
};

interface MultipliersSettingsProps {
  formValues: CommentScoringFormState;
  errors: ZodFormattedError<CommentScoringFormState, string> | null;
  onFieldChange: (field: keyof CommentScoringFormState, value: number | string) => void;
  defaultOpen?: boolean;
}

export const MultipliersSettings: React.FC<MultipliersSettingsProps> = ({
  formValues, 
  errors,
  onFieldChange,
  defaultOpen,
}) => {
  const onChangeForField = (fieldName: keyof CommentScoringFormState) => {
    return (value: number | string) => onFieldChange(fieldName, value);
  };

  const defaultCommentScoringSettings = DEFAULT_SETTINGS.resolverSettings.commentScoring;

  const multiplierFieldsConfig = [
    {
      key: 'quickTakeBoost' as const,
      label: "Quick Take Boost",
      description: "Multiplier applied to the score of Quick Takes comments.",
      min: 0.5, max: 3.0, step: 0.01, defaultVal: defaultCommentScoringSettings.quickTakeBoost,
    },
    {
      key: 'commentSubscribedAuthorMultiplier' as const,
      label: "Subscribed Boost",
      description: `Multiplier for comments by authors you subscribe to or follow. Default: ${defaultCommentScoringSettings.commentSubscribedAuthorMultiplier}`,
      min: 1, max: 5, step: 0.1, defaultVal: defaultCommentScoringSettings.commentSubscribedAuthorMultiplier,
    },
    {
      key: 'commentDecayFactor' as const,
      label: "Decay Factor",
      description: `Controls how quickly comments lose score over time. Higher values mean faster decay. Default: ${defaultCommentScoringSettings.commentDecayFactor}`,
      min: 1.0, max: 2.5, step: 0.1, defaultVal: defaultCommentScoringSettings.commentDecayFactor,
    },
    {
      key: 'commentDecayBiasHours' as const,
      label: "Decay Bias (hours)",
      description: `Hours to add to comment age for decay calculation. Higher values give newer comments a boost. Default: ${defaultCommentScoringSettings.commentDecayBiasHours}`,
      min: 0, max: 8, step: 0.5, defaultVal: defaultCommentScoringSettings.commentDecayBiasHours,
    },
    {
      key: 'threadScoreFirstN' as const,
      label: "Thread First N",
      description: `Number of top comments to consider when calculating thread score. Default: ${defaultCommentScoringSettings.threadScoreFirstN}`,
      min: 1, max: 20, step: 1, defaultVal: defaultCommentScoringSettings.threadScoreFirstN,
    },
  ];

  // Separate config for threadScoreAggregation due to different input type
  const threadScoreAggregationConfig = {
    key: 'threadScoreAggregation' as const,
    label: "Thread Agg.",
    description: `How to aggregate comment scores into a thread score. Default: ${defaultCommentScoringSettings.threadScoreAggregation}`,
    options: [
      { value: "sum", label: "Sum" },
      { value: "max", label: "Max" },
      { value: "logSum", label: "Log Sum" },
      { value: "avg", label: "Average" },
    ],
    defaultVal: defaultCommentScoringSettings.threadScoreAggregation,
  };

  return (
    <CollapsibleSettingGroup title="Comment Scoring" defaultOpen={defaultOpen} className={SETTING_GROUP_CLASSES}>
      <div className={GROUP_DESCRIPTION_CLASSES}>
        <p className={FORMULA_DESCRIPTION_CLASSES}>
          <code>timeDecayedKarma = ((karma + 1) / (ageHours + commentDecayBiasHours)^(commentDecayFactor))</code><br/>
          <code>individualCommentScore = timeDecayedKarma * quickTakeBoost * subscribedMultiplier * (0 if seen already)</code><br/>
          <code>baseThreadScore = aggregateMethod(firstN(individualCommentScore))</code>
        </p>
      </div>

      {multiplierFieldsConfig.map(field => {
        const currentValue = formValues[field.key];
        const currentError = errors?.[field.key]?._errors[0];
        const sliderValue = typeof currentValue === 'number' ? currentValue : field.defaultVal;
        const handleChange = onChangeForField(field.key);

        return (
          <div key={field.key} className="mb-4">
            <div className="flex items-center gap-4">
              <label className="w-40 shrink-0 text-[1.15rem]">{field.label}</label>
              <Slider
                className="w-full grow"
                value={sliderValue}
                onChange={(_, val) => handleChange(val as number)}
                min={field.min}
                max={field.max}
                step={field.step}
              />
              <input
                type="number"
                className={classNames(
                  SOURCE_WEIGHT_INPUT_CLASSES,
                  !!currentError ? "border-error-main" : "border-grey-400",
                )}
                value={currentValue}
                onChange={(e) => handleChange(e.target.value)}
                min={field.min}
                max={field.max}
                step={field.step}
              />
            </div>
            <p className={SOURCE_WEIGHT_DESCRIPTION_CLASSES}>{field.description}</p>
            {currentError && (
              <p className={ERROR_MESSAGE_CLASSES}>{currentError}</p>
            )}
          </div>
        );
      })}

      {/* Special handling for threadScoreAggregation */}
      {(() => {
        const field = threadScoreAggregationConfig;
        const currentValue = formValues[field.key];
        const currentError = errors?.[field.key]?._errors[0];
        const handleChange = onChangeForField(field.key);

        return (
          <div key={field.key} className="mb-4">
            <div className="flex items-center gap-4">
              <label className="w-40 shrink-0 text-[1.15rem]">{field.label}</label>
              <select
                className={classNames(
                  SOURCE_WEIGHT_INPUT_CLASSES,
                  "ml-auto! min-w-[150px]",
                  !!currentError ? "border-error-main" : "border-grey-400",
                )}
                value={currentValue}
                onChange={(e) => handleChange(e.target.value)}
              >
                {field.options.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <p className={SOURCE_WEIGHT_DESCRIPTION_CLASSES}>{field.description}</p>
            {currentError && (
              <p className={ERROR_MESSAGE_CLASSES}>{currentError}</p>
            )}
          </div>
        );
      })()}

    </CollapsibleSettingGroup>
  );
};

interface ThreadInterestTuningSettingsProps {
  formValues: ThreadInterestModelFormState;
  errors: ZodFormattedError<ThreadInterestModelFormState, string> | null;
  onFieldChange: (field: keyof ThreadInterestModelFormState, value: number | string) => void;
  defaultOpen?: boolean;
}

export const ThreadInterestTuningSettings: React.FC<ThreadInterestTuningSettingsProps> = ({
  formValues,
  errors,
  onFieldChange,
  defaultOpen,
}) => {
  const defaultThreadInterestModelSettings = DEFAULT_SETTINGS.resolverSettings.threadInterestModel;

  const fields = [
    {
      key: 'commentCoeff' as const,
      label: "Comment Coefficient",
      description: "How much each comment you have in a thread contributes to further activity in that thread being shown.",
      min: 0, max: 10, step: 0.5, defaultVal: defaultThreadInterestModelSettings.commentCoeff,
    },
    {
      key: 'voteCoeff' as const,
      label: "Vote Coefficient",
      description: "How much each vote you have in a thread contributes to further activity in that thread being shown.",
      min: 0, max: 5, step: 0.25, defaultVal: defaultThreadInterestModelSettings.voteCoeff,
    },
    {
      key: 'viewCoeff' as const,
      label: "View Coefficient",
      description: "How much viewing (and especially expanding) an item contributes to further activity in a thread being shown.",
      min: 0, max: 2, step: 0.25, defaultVal: defaultThreadInterestModelSettings.viewCoeff,
    },
    {
      key: 'onReadPostFactor' as const,
      label: "Read Post Factor",
      description: "Multiplier if the thread is on a post a user has read.",
      min: 0.5, max: 2.0, step: 0.5, defaultVal: defaultThreadInterestModelSettings.onReadPostFactor,
    },
    {
      key: 'logImpactFactor' as const,
      label: "Log Impact Factor",
      description: "Scales the effect of the combined log-of-factors on the final multiplier (Multiplier = 1 + LogOfFactors * Impact).",
      min: 0, max: 3, step: 0.5, defaultVal: defaultThreadInterestModelSettings.logImpactFactor,
    },
    {
      key: 'minOverallMultiplier' as const,
      label: "Min Overall Multiplier",
      description: "The minimum final multiplier applied to the thread's base score (e.g., 0.5 for max 50% reduction).",
      min: 0.1, max: 1.0, step: 0.05, defaultVal: defaultThreadInterestModelSettings.minOverallMultiplier,
    },
    {
      key: 'maxOverallMultiplier' as const,
      label: "Max Overall Multiplier",
      description: "The maximum final multiplier applied to the thread's base score (e.g., 20 for max 20× boost).",
      min: 1.0, max: 20.0, step: 0.5, defaultVal: defaultThreadInterestModelSettings.maxOverallMultiplier,
    },
    {
      key: 'repetitionDecayHours' as const,
      label: "Repetition Decay Hours",
      description: "Hours added to time-since-serving for hyperbolic decay calculation. Higher values mean slower penalty decay.",
      min: 0.5, max: 8.0, step: 0.5, defaultVal: defaultThreadInterestModelSettings.repetitionDecayHours,
    },
    {
      key: 'repetitionPenaltyStrength' as const,
      label: "Repetition Penalty Strength",
      description: "How much to penalize a thread each time it's recently shown (0 = no penalty, 0.5 = 50% penalty per recent showing).",
      min: 0, max: 0.5, step: 0.05, defaultVal: defaultThreadInterestModelSettings.repetitionPenaltyStrength,
    },
  ];

  return (
    <CollapsibleSettingGroup title="Comment Thread Scoring" defaultOpen={defaultOpen} className={SETTING_GROUP_CLASSES}>
      <div className={GROUP_DESCRIPTION_CLASSES}>
        <p className={FORMULA_DESCRIPTION_CLASSES}>
          <code>engagementFactor = (1+commentCoeff*numComments) * (1+voteCoeff*voteScore) * (1+viewCoeff*viewScore) * onReadPostFactor</code><br/>
          <code>repetitionPenalty = ∏(1 - repetitionPenaltyStrength / (1 + hoursAgo/repetitionDecayHours))</code><br/>
          <code>threadMultiplier = (1 + log(engagementFactor) * logImpactFactor) * repetitionPenalty</code><br/>
          <code>clampedThreadMultiplier = clamped(threadMultiplier, minOverallMultiplier, maxOverallMultiplier)</code><br/><br/>
          <code>overallThreadScore = baseThreadScore * clampedThreadMultiplier</code>
        </p>
        <ul>
          <li>See Comment Scoring section for calculation of baseThreadScore</li>
          <li>voteScore: smallUpvotes = 1 vote unit, bigUpovtes = 5</li>
          <li>viewScore: itemOnViewport = 1 view unit, itemExpanded = 3 view units</li>
          <li>onReadPostFactor applies if thread is on a post user has read, otherwise 1.0</li>
          <li>repetitionPenalty applies exponentially decaying penalty for each recent showing of the thread</li>
        </ul>
      </div>
      {fields.map(f => {
        const currentValue = formValues[f.key];
        const currentError = errors?.[f.key]?._errors[0];
        const sliderValue = typeof currentValue === 'number' ? currentValue : f.defaultVal;

        return (
          <div key={f.key} className="mb-4">
            <div className="flex items-center gap-4">
              <label className="w-40 shrink-0 text-[1.15rem]">{f.label}</label>
              <Slider
                className="w-full grow"
                value={sliderValue}
                onChange={(_, val) => onFieldChange(f.key, val as number)}
                min={f.min}
                max={f.max}
                step={f.step}
              />
              <input
                type="number"
                className={classNames(
                  SOURCE_WEIGHT_INPUT_CLASSES,
                  !!currentError ? "border-error-main" : "border-grey-400",
                )}
                value={currentValue}
                onChange={(e) => onFieldChange(f.key, e.target.value)}
                min={f.min}
                max={f.max}
                step={f.step}
              />
            </div>
            <p id={`${f.key}-label`} className={SOURCE_WEIGHT_DESCRIPTION_CLASSES}>{f.description} Default: {f.defaultVal}</p>
            {currentError && <p id={`${f.key}-error`} className={ERROR_MESSAGE_CLASSES}>{currentError}</p>}
          </div>
        );
      })}
    </CollapsibleSettingGroup>
  );
};

export interface UnifiedScoringSettingsProps {
  formValues: UnifiedScoringFormState;
  errors: ZodFormattedError<UnifiedScoringFormState, string> | null;
  onFieldChange: (field: keyof UnifiedScoringFormState, value: number | string) => void;
  defaultOpen?: boolean;
  className?: string;
}

export const UnifiedScoringSettings: React.FC<UnifiedScoringSettingsProps> = ({
  formValues,
  errors,
  onFieldChange,
  defaultOpen = true,
  className,
}) => {
  const defaultUnifiedScoringSettings = DEFAULT_SETTINGS.resolverSettings.unifiedScoring;

  const allFields = [
    {
      key: 'postsMultiplier' as const,
      label: "Posts Multiplier",
      description: `Multiplier applied to final post scores. Increase to see more posts, decrease to see fewer. Default: ${defaultUnifiedScoringSettings.postsMultiplier}`,
      min: 0.1, max: 10, step: 0.1,
    },
    {
      key: 'threadsMultiplier' as const,
      label: "Threads Multiplier",
      description: `Multiplier applied to final non-Quick-Take thread scores. Increase to see more discussion threads, decrease to see fewer. Default: ${defaultUnifiedScoringSettings.threadsMultiplier}`,
      min: 0.1, max: 10, step: 0.1,
    },
    {
      key: 'quicktakeBonus' as const,
      label: "Quick Take Bonus",
      description: `Bonus score for Quick Take threads. Default: ${defaultUnifiedScoringSettings.quicktakeBonus}`,
      min: 0, max: 50, step: 1,
    },
    {
      key: 'subscribedBonusSetting' as const,
      label: "Subscribed Bonus",
      description: `Scale: 0 (None) to 5 (Very Strong). Applies to both posts and comments.`,
      min: 0, max: 5, step: 1,
    },
    {
      key: 'timeDecayHalfLifeHours' as const,
      label: "Time Decay Scale",
      description: `Controls time decay rate (applies to posts and comments). Higher = slower decay. Formula: scale^0.25 / (ageHrs + 12)^0.25. At ${defaultUnifiedScoringSettings.timeDecayHalfLifeHours}hrs: 1day old = 78%, 1week old = 56%. Default: ${defaultUnifiedScoringSettings.timeDecayHalfLifeHours} hours`,
      min: 1, max: 48, step: 1,
    },
  ];

  return (
    <CollapsibleSettingGroup title="Unified Scoring Settings" defaultOpen={defaultOpen} className={className ?? SETTING_GROUP_CLASSES}>
      <div className={GROUP_DESCRIPTION_CLASSES}>
        <p>Adjust scoring parameters for the unified scoring algorithm.</p>
      </div>

      {allFields.map(field => {
        const currentValue = formValues[field.key];
        const currentError = errors?.[field.key]?._errors[0];
        const defaultVal = defaultUnifiedScoringSettings[field.key];
        const sliderValue = typeof currentValue === 'number' ? currentValue : defaultVal;

        return (
          <div key={field.key} className="mb-4">
            <div className="flex items-center gap-4">
              <label className="w-40 shrink-0 text-[1.15rem]">{field.label}</label>
              <Slider
                className="w-full grow"
                value={sliderValue}
                onChange={(_, val) => onFieldChange(field.key, val as number)}
                min={field.min}
                max={field.max}
                step={field.step}
              />
              <input
                type="number"
                className={classNames(
                  SOURCE_WEIGHT_INPUT_CLASSES,
                  !!currentError ? "border-error-main" : "border-grey-400",
                )}
                value={currentValue}
                onChange={(e) => onFieldChange(field.key, e.target.value)}
                min={field.min}
                max={field.max}
                step={field.step}
              />
            </div>
            <p className={SOURCE_WEIGHT_DESCRIPTION_CLASSES}>{field.description}</p>
            {currentError && (
              <p className={ERROR_MESSAGE_CLASSES}>{currentError}</p>
            )}
          </div>
        );
      })}
    </CollapsibleSettingGroup>
  );
};

export interface MiscSettingsProps {
  formValues: {
    incognitoMode: boolean;
    enableDebug: boolean;
    algorithm: UltraFeedAlgorithm | undefined;
    defaultOpen?: boolean;
  };
  onBooleanChange: (field: 'incognitoMode' | 'enableDebug', checked: boolean) => void;
  onAlgorithmChange: (algorithm: UltraFeedAlgorithm | undefined) => void;
  defaultOpen?: boolean;
  currentUser: UsersCurrent | null;
}

export const MiscSettings: React.FC<MiscSettingsProps> = ({ formValues, onBooleanChange, onAlgorithmChange, defaultOpen = true, currentUser }) => {
  const isAdmin = userIsAdminOrMod(currentUser);
  
  return (
    <CollapsibleSettingGroup title="Misc" defaultOpen={defaultOpen} className={SETTING_GROUP_CLASSES}>
      <div className="mb-2 flex items-center">
        <Checkbox
          id="incognitoModeCheckbox"
          className="mr-2 p-1"
          checked={formValues.incognitoMode}
          onChange={(e) => onBooleanChange('incognitoMode', e.target.checked)}
          color="primary"
        />
        <label htmlFor="incognitoModeCheckbox" className={CHECKBOX_LABEL_CLASSES}>
          Incognito Mode
        </label>
      </div>
      <p className={GROUP_DESCRIPTION_CLASSES}>
        When enabled, the feed algorithm does not log viewing behavior (votes and comments will still influence it). This does not disable standard LessWrong analytics separate from the feed.
      </p>

      {isAdmin && (
        <>
          <div className="mb-2 flex items-center">
            <Checkbox
              id="enableDebugCheckbox"
              className="mr-2 p-1"
              checked={formValues.enableDebug}
              onChange={(e) => onBooleanChange('enableDebug', e.target.checked)}
              color="primary"
            />
            <label htmlFor="enableDebugCheckbox" className={CHECKBOX_LABEL_CLASSES}>
              Enable Debug
            </label>
          </div>
          <div className="mb-4">
            <div className="flex items-center gap-4">
              <label className="w-40 shrink-0 text-[1.15rem]">Algorithm</label>
              <select
                className="ml-auto w-fit cursor-pointer rounded-[4px] border border-grey-400 bg-default p-1.5 [font-family:inherit] text-[1.1rem] text-primary"
                value={formValues.algorithm ?? ''}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === '') {
                    onAlgorithmChange(undefined);
                  } else if (value === 'scoring' || value === 'sampling') {
                    onAlgorithmChange(value);
                  }
                }}
              >
                <option value="">Default (Admins: Scoring, Others: Sampling)</option>
                <option value="scoring">Unified Scoring</option>
                <option value="sampling">Legacy Sampling</option>
              </select>
            </div>
          </div>
        </>
      )}

    </CollapsibleSettingGroup>
  );
};

interface SettingsButtonGroupProps {
  onSave: () => void;
  onCancel?: () => void;
  hasUnsavedChanges: boolean;
  hasErrors: boolean;
  saveLabel?: string;
  cancelLabel?: string;
}

export const SettingsButtonGroup: React.FC<SettingsButtonGroupProps> = ({
  onSave,
  onCancel,
  hasUnsavedChanges,
  hasErrors,
  saveLabel = 'Save',
  cancelLabel = 'Cancel',
}) => {
  return (
    <div className="mt-3 flex items-center justify-end gap-3">
      <div className="font-sans text-[16px] text-warning-main italic">
        {hasUnsavedChanges && 'you have unsaved changes'}
      </div>
      <div className="flex gap-2">
        {onCancel && (
          <button
            className="cursor-pointer rounded-[4px] border-none bg-grey-300 px-4 py-2 font-sans text-[1.1rem] font-medium text-primary hover:bg-grey-400"
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
        )}
        <button
          className={classNames(
            "rounded-[4px] border-none bg-primary-main px-4 py-2 font-sans text-[1.1rem] font-medium text-grey-0 hover:bg-primary-dark",
            hasErrors ? "cursor-not-allowed opacity-50" : "cursor-pointer",
          )}
          onClick={onSave}
          disabled={hasErrors}
        >
          {saveLabel}
        </button>
      </div>
    </div>
  );
};
