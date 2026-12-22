import React, { useState } from 'react';
import classNames from 'classnames';
import isEqual from 'lodash/isEqual';
import mapValues from 'lodash/mapValues';
import Radio from '@/lib/vendor/@material-ui/core/src/Radio';
import FormControlLabel from '@/lib/vendor/@material-ui/core/src/FormControlLabel';
import { frontpageScoringParamSpecs, isValidFrontpageScoringOverride, type FrontpageScoringParams } from '@/lib/scoring';
import { defineStyles, useStyles } from '../hooks/useStyles';
import { useDebouncedCallback } from '../hooks/useDebouncedCallback';
import { useCurrentUser } from '../common/withUser';
import LWTooltip from '../common/LWTooltip';
import { defaultPostsListDebugOptions, hasCustomDebugOptions, visitorScenarioOptions, type PostsListDebugOptions } from './postsListDebugContext';

const styles = defineStyles('PostsListDebugSettings', (theme: ThemeType) => ({
  root: {
    ...theme.typography.commentStyle,
    marginTop: 8,
    marginBottom: 12,
    padding: '8px 12px',
    border: theme.palette.greyBorder('1px', 0.1),
    borderRadius: 3,
    background: theme.palette.panelBackground.default,
  },
  section: {
    '& + &': {
      marginTop: 12,
    },
  },
  headingRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  heading: {
    fontWeight: 600,
    fontSize: '1.1rem',
    color: theme.palette.text.primary,
  },
  description: {
    fontSize: '1rem',
    color: theme.palette.text.dim,
    marginBottom: 4,
  },
  options: {
    display: 'flex',
    flexWrap: 'wrap',
    columnGap: 16,
  },
  radio: {
    padding: 4,
  },
  label: {
    fontSize: '1rem',
  },
  reset: {
    fontSize: '1rem',
    color: theme.palette.primary.main,
    cursor: 'pointer',
  },
  formula: {
    fontSize: '1rem',
    color: theme.palette.text.dim,
  },
  fields: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
    columnGap: 24,
    rowGap: 6,
    marginTop: 8,
  },
  field: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    fontSize: '1rem',
  },
  fieldInput: {
    width: 72,
    padding: '3px 6px',
    border: theme.palette.border.grey400,
    borderRadius: 3,
    fontFamily: 'inherit',
    fontSize: '1rem',
    textAlign: 'right',
    color: theme.palette.text.primary,
    background: theme.palette.background.default,
    // The global styles remove the border from every focused input
    '&:focus': {
      border: theme.palette.border.grey800,
    },
  },
  fieldInputOverridden: {
    fontWeight: 600,
    '&, &:focus': {
      borderColor: theme.palette.primary.main,
    },
  },
  fieldInputInvalid: {
    '&, &:focus': {
      borderColor: theme.palette.error.main,
    },
  },
  error: {
    fontSize: '1rem',
    color: theme.palette.error.main,
    marginTop: 6,
  },
}));

type ScoringParamName = keyof FrontpageScoringParams;
type ScoringParamDrafts = Record<ScoringParamName, string>;

interface ScoringParamField {
  name: ScoringParamName
  label: string
  description: string
  step: number
}

const scoringParamFields: ScoringParamField[] = [
  {
    name: "karmaExponentUnread",
    label: "Unread karma exponent",
    description: "The power applied to unread posts' karma above the offset, before bonuses. Values below 1 narrow the gap between high and low karma.",
    step: 0.05,
  },
  {
    name: "karmaExponentRead",
    label: "Read karma exponent",
    description: "The power applied to read posts' karma above the offset, before bonuses.",
    step: 0.05,
  },
  {
    name: "karmaExponentOffset",
    label: "Karma exponent offset",
    description: "The amount of karma that counts linearly for both read and unread posts. With an offset of 40 and an exponent of 0.9, 60 karma counts as 40 + 20^0.9.",
    step: 1,
  },
  {
    name: "readPenalty",
    label: "Read penalty",
    description: "Multiplies a read post's entire score. Set to 0.5 to halve it or 1 to leave it unchanged.",
    step: 0.05,
  },
  {
    name: "readPostsCap",
    label: "Read posts cap",
    description: "Maximum fraction of read posts per page of Recent. On Enriched, this applies only to the posts drawn from Recent. Set to 0 for unread only or 1 for no cap.",
    step: 0.05,
  },
  {
    name: "reservedRecentSlots",
    label: "Reserved recent slots",
    description: "Of the newest N posts, randomly place unread posts with positive karma on the first page of Recent. Posts reduced or hidden by personal blog or tag filters don't get a reserved slot.",
    step: 1,
  },
  {
    name: "commentWeight",
    label: "Comment weight",
    description: "Karma added for each comment on the post.",
    step: 0.5,
  },
  {
    name: "commentedPostBonus",
    label: "Commented post bonus",
    description: "Karma added once per post you've commented on, regardless of how many comments you left.",
    step: 1,
  },
  {
    name: "frontpageBonus",
    label: "Frontpage bonus",
    description: "Karma added to frontpage posts.",
    step: 1,
  },
  {
    name: "curatedBonus",
    label: "Curated bonus",
    description: "Karma added to curated posts.",
    step: 1,
  },
  {
    name: "startingAgeHours",
    label: "Starting age (hours)",
    description: "Hours added to a post's age before the time decay is applied. Lower values favor brand-new posts more strongly.",
    step: 0.5,
  },
  {
    name: "decayFactorSlowest",
    label: "Slowest decay",
    description: "The time decay exponent for a visitor with no recent visits (an activity factor of 0).",
    step: 0.05,
  },
  {
    name: "decayFactorFastest",
    label: "Fastest decay",
    description: "The upper limit on the time decay exponent, which the most frequent visitors get.",
    step: 0.05,
  },
  {
    name: "activityWeight",
    label: "Activity weight",
    description: "How steeply the time decay exponent rises with the visitor's activity factor.",
    step: 0.1,
  },
  {
    name: "activityHalfLifeHours",
    label: "Activity half-life (hours)",
    description: "How quickly past visits stop counting towards the activity factor: a visit this many hours ago counts half as much as one just now.",
    step: 1,
  },
];

const baseDrafts: ScoringParamDrafts = mapValues(frontpageScoringParamSpecs, spec => String(spec.defaultValue));

const isDraftOverridden = (draft: string, defaultDraft: string): boolean =>
  draft !== "" && Number(draft) !== Number(defaultDraft);

const isDraftValid = (name: ScoringParamName, draft: string): boolean =>
  draft === "" || isValidFrontpageScoringOverride(name, Number(draft));

const getParamOverrides = (drafts: ScoringParamDrafts, defaults: ScoringParamDrafts): Partial<FrontpageScoringParams> => Object.fromEntries(
  scoringParamFields
    .filter(({ name }) => isDraftOverridden(drafts[name], defaults[name]))
    .map(({ name }) => [name, Number(drafts[name])])
);

const getRangeError = ({ name, label }: ScoringParamField): string => {
  const { min, max, integer } = frontpageScoringParamSpecs[name];
  return `${label} must be ${integer ? "a whole number " : ""}between ${min} and ${max}.`;
};

const ScoringParamInput = ({ field, draft, defaultDraft, onChange }: {
  field: ScoringParamField,
  draft: string,
  defaultDraft: string,
  onChange: (draft: string) => void,
}) => {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser();
  const { name, label, description, step } = field;
  const disabled = !currentUser && frontpageScoringParamSpecs[name].requiresLogin;
  return <label className={classes.field}>
    <LWTooltip title={disabled ? `Log in to use this setting. ${description}` : description} placement="top">
      <span>{label}</span>
    </LWTooltip>
    <input
      type="number"
      disabled={disabled}
      className={classNames(classes.fieldInput, {
        [classes.fieldInputOverridden]: isDraftOverridden(draft, defaultDraft),
        [classes.fieldInputInvalid]: !isDraftValid(name, draft),
      })}
      value={draft}
      placeholder={defaultDraft}
      step={step}
      onChange={ev => onChange(ev.target.value)}
    />
  </label>;
};

const ScoringParamsForm = ({ defaultDrafts, drafts, onDraftsChange }: {
  defaultDrafts: ScoringParamDrafts,
  drafts: ScoringParamDrafts,
  onDraftsChange: (drafts: ScoringParamDrafts) => void,
}) => {
  const classes = useStyles(styles);
  const invalidFields = scoringParamFields.filter(({ name }) => !isDraftValid(name, drafts[name]));

  return <div className={classes.section}>
    <div className={classes.heading}>Scoring parameters</div>
    <div className={classes.formula}>
      adjusted karma = karma below the offset, otherwise offset + (karma − offset) ^ karma exponent
    </div>
    <div className={classes.formula}>
      score = (adjusted karma + comments × comment weight + bonuses) × tag multipliers × read penalty ÷ (age + starting age) ^ decay
    </div>
    <div className={classes.formula}>
      decay = min(slowest decay × (1 + activity weight × activity factor), fastest decay)
    </div>
    <div className={classes.fields}>
      {scoringParamFields.map(field => <ScoringParamInput
        key={field.name}
        field={field}
        draft={drafts[field.name]}
        defaultDraft={defaultDrafts[field.name]}
        onChange={draft => onDraftsChange({ ...drafts, [field.name]: draft })}
      />)}
    </div>
    {invalidFields.length > 0 && <div className={classes.error}>
      Not applied: {invalidFields.map(getRangeError).join(" ")}
    </div>}
  </div>;
};

const PostsListDebugSettings = ({ defaults, options, onChange }: {
  defaults: Partial<FrontpageScoringParams> | undefined,
  options: PostsListDebugOptions,
  onChange: (options: PostsListDebugOptions) => void,
}) => {
  const classes = useStyles(styles);
  const defaultDrafts = { ...baseDrafts, ...mapValues(defaults, String) };
  const [drafts, setDrafts] = useState<ScoringParamDrafts>(() => ({ ...defaultDrafts, ...mapValues(options.paramOverrides, String) }));
  const applyParamOverrides = useDebouncedCallback(
    (paramOverrides: Partial<FrontpageScoringParams>) => onChange({ ...options, paramOverrides }),
    {
      rateLimitMs: 400,
      callOnLeadingEdge: false,
      onUnmount: "callIfScheduled",
      allowExplicitCallAfterUnmount: false,
    },
  );

  const updateDrafts = (newDrafts: ScoringParamDrafts) => {
    setDrafts(newDrafts);
    if (scoringParamFields.every(({ name }) => isDraftValid(name, newDrafts[name]))) {
      applyParamOverrides(getParamOverrides(newDrafts, defaultDrafts));
    }
  };

  // The reset is applied right away, without the delay that edits get. Going
  // through updateDrafts as well is what replaces an edit that's still waiting
  // out that delay, which would otherwise undo the reset when it's applied.
  const resetToDefaults = () => {
    updateDrafts(defaultDrafts);
    onChange(defaultPostsListDebugOptions);
  };
  const canReset = hasCustomDebugOptions(options) || !isEqual(drafts, defaultDrafts);

  return <div className={classes.root}>
    <div className={classes.section}>
      <div className={classes.headingRow}>
        <div className={classes.heading}>Simulate a visitor</div>
        {canReset && <a className={classes.reset} onClick={resetToDefaults}>
          Reset to defaults
        </a>}
      </div>
      <div className={classes.description}>
        Overrides the visit-frequency adjustment to how fast posts' scores decay with age.
      </div>
      <div className={classes.options}>
        {visitorScenarioOptions.map(({ value, label }) => <FormControlLabel
          key={value}
          control={<Radio
            checked={value === options.scenario}
            onChange={() => onChange({ ...options, scenario: value })}
            className={classes.radio}
            value={value}
          />}
          label={<span className={classes.label}>{label}</span>}
        />)}
      </div>
    </div>
    <ScoringParamsForm defaultDrafts={defaultDrafts} drafts={drafts} onDraftsChange={updateDrafts} />
  </div>;
};

export default PostsListDebugSettings;
