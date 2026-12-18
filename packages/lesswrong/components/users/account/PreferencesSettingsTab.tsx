import { useForumType } from '@/components/hooks/useForumType';
import React, { useRef } from 'react';
import { defaultStartingAgeHours, hasEventsSetting, isEAForum } from '@/lib/instanceSettings';
import { FRONTPAGE_STARTING_AGE_HOURS_OPTIONS, isFrontpageStartingAgeHoursOption, type FrontpageStartingAgeHours } from '@/lib/scoring';
import { getCommentViewOptions } from '@/lib/commentViewOptions';
import { LocationFormComponent } from '@/components/form-components/LocationFormComponent';
import { userIsAdminOrMod, userIsMemberOf } from '@/lib/vulcan-users/permissions';
import { HighlightableField } from './HighlightableField';
import SettingsSection from './SettingsSection';
import SettingsToggleRow from './SettingsToggleRow';
import SettingsSelectRow from './SettingsSelectRow';
import type { SettingsTabProps } from './settingsTabTypes';
import { userCanUseHailbox, userCanViewJargonTerms } from '@/lib/betas';

const SORT_DRAFTS_BY_OPTIONS = [
  { value: "wordCount", label: "Wordcount" },
  { value: "modifiedAt", label: "Last Modified" },
];

interface StartingAgeHoursOptionText {
  label: string;
  outranksPostsOlderThan: string;
}

const STARTING_AGE_HOURS_OPTION_TEXT: Record<FrontpageStartingAgeHours, StartingAgeHoursOptionText> = {
  1: { label: "Strong · 1h", outranksPostsOlderThan: "17 hours" },
  3: { label: "Moderate · 3h", outranksPostsOlderThan: "40 hours" },
  6: { label: "Mild · 6h · default until Dec 2026", outranksPostsOlderThan: "3 days" },
  12: { label: "Weak · 12h", outranksPostsOlderThan: "6 days" },
};

const STARTING_AGE_HOURS_SELECT_OPTIONS = FRONTPAGE_STARTING_AGE_HOURS_OPTIONS.map((hours) => {
  const { label } = STARTING_AGE_HOURS_OPTION_TEXT[hours];
  const defaultSuffix = hours === defaultStartingAgeHours ? " · default" : "";
  return { value: hours, label: `${label}${defaultSuffix}` };
});

function getStartingAgeHoursDescription(hours: number) {
  if (!isFrontpageStartingAgeHoursOption(hours)) {
    throw new Error(`No settings option for a frontpage starting age of ${hours} hours`);
  }
  const { outranksPostsOlderThan } = STARTING_AGE_HOURS_OPTION_TEXT[hours];
  return `How much Latest Posts favors posts in their first few hours. If you visit daily, a new 5-karma post starts above 100-karma posts older than ~${outranksPostsOlderThan}.`;
}

const PreferencesSettingsTab = ({
  settings,
  updateSettings,
  bind,
  currentUser,
  isCurrentUser,
  fieldWrapperClass,
}: SettingsTabProps) => {
  const { isAF, isLW, forumType } = useForumType();
  const startingAgeHours = settings.frontpageStartingAgeHours ?? defaultStartingAgeHours;
  // googleLocation has a companion plain-string field ("location") that
  // LocationFormComponent sets through form.setFieldValue just before it
  // calls handleChange; stash it so both fields save in one mutation.
  const pendingLocationStringRef = useRef<string | null>(null);
  const googleLocationBinding = {
    state: { value: settings.googleLocation, meta: { errors: [] } },
    handleChange: (value: AnyBecauseHard) => {
      void updateSettings({
        googleLocation: value,
        location: pendingLocationStringRef.current,
      });
      pendingLocationStringRef.current = null;
    },
    form: {
      setFieldValue: (_name: AnyBecauseHard, value: AnyBecauseHard) => {
        pendingLocationStringRef.current = value;
      },
    },
  };

  return (
    <div>
      <SettingsSection title="Comments">
        <SettingsSelectRow
          value={settings.commentSorting}
          onChange={(value) => void updateSettings({ commentSorting: value })}
          options={getCommentViewOptions(forumType)}
          label="Default comment sorting"
          description="How comments are ordered when you open a post"
        />

        <SettingsToggleRow
          value={settings.noSingleLineComments}
          onChange={(value) => void updateSettings({ noSingleLineComments: value })}
          label="Expand single-line comments"
          description="Always show comments at full height instead of collapsing short ones"
        />

        <SettingsToggleRow
          value={settings.noCollapseCommentsPosts}
          onChange={(value) => void updateSettings({ noCollapseCommentsPosts: value })}
          label="Don't truncate comments on posts"
          description="Show full comment threads on post pages"
        />

        <SettingsToggleRow
          value={settings.noCollapseCommentsFrontpage}
          onChange={(value) => void updateSettings({ noCollapseCommentsFrontpage: value })}
          label="Don't truncate comments on frontpage"
          description="Show full comment threads in the frontpage feed"
        />

        <SettingsToggleRow
          value={settings.noKibitz}
          onChange={(value) => void updateSettings({ noKibitz: value })}
          label="Hide author names"
          description="Author names are hidden until you hover over them. Reduces bias when reading. Does not work well on mobile."
        />
      </SettingsSection>

      <SettingsSection title="Content">
        <SettingsSelectRow
          value={settings.sortDraftsBy}
          onChange={(value) => void updateSettings({ sortDraftsBy: value })}
          options={SORT_DRAFTS_BY_OPTIONS}
          label="Sort drafts by"
        />

        <SettingsToggleRow
          value={settings.justifiedText}
          onChange={(value) => void updateSettings({ justifiedText: value })}
          label="Justify text"
          description="Line up both edges of the text in posts and comments, hyphenating words where it helps"
        />

        {userCanViewJargonTerms(settings, forumType) && (
          <SettingsToggleRow
            value={settings.postGlossariesPinned}
            onChange={(value) => void updateSettings({ postGlossariesPinned: value })}
            label="Pin glossaries"
            description="Keep glossaries visible on posts and highlight all instances of each term"
          />
        )}

        <SettingsToggleRow
          value={settings.hideElicitPredictions}
          onChange={(value) => void updateSettings({ hideElicitPredictions: value })}
          label="Hide others' predictions"
          description="Don't show other users' Elicit predictions until you've predicted yourself"
        />
      </SettingsSection>

      <SettingsSection title="Frontpage">
        {isLW && (
          <SettingsSelectRow
            value={startingAgeHours}
            onChange={(value) => {
              const hours = Number(value);
              void updateSettings({ frontpageStartingAgeHours: hours === defaultStartingAgeHours ? null : hours });
            }}
            options={STARTING_AGE_HOURS_SELECT_OPTIONS}
            label="Boost for new posts"
            description={getStartingAgeHoursDescription(startingAgeHours)}
          />
        )}

        {isLW && (
          <SettingsToggleRow
            value={settings.hideFrontpageMap}
            onChange={(value) => void updateSettings({ hideFrontpageMap: value })}
            label="Hide the frontpage map"
          />
        )}

          <SettingsToggleRow
            value={settings.hideFrontpageBook2020Ad}
            onChange={(value) => void updateSettings({ hideFrontpageBook2020Ad: value })}
            label="Hide the frontpage book ad"
          />

        {isAF && (
          <SettingsToggleRow
            value={settings.hideAFNonMemberInitialWarning}
            onChange={(value) => void updateSettings({ hideAFNonMemberInitialWarning: value })}
            label="Hide AIAF submission info"
            description="Hide explanations of how Alignment Forum submissions work for non-members"
          />
        )}
      </SettingsSection>

      <SettingsSection title="Editor">
        <SettingsToggleRow
          value={settings.markDownPostEditor}
          onChange={(value) => void updateSettings({ markDownPostEditor: value })}
          label="Use Markdown editor"
          description="Write posts using Markdown instead of the rich text editor"
        />
      </SettingsSection>

      {hasEventsSetting.get(forumType) && <SettingsSection title="Location">
          <HighlightableField name="googleLocation">
            <div className={fieldWrapperClass}>
              <LocationFormComponent
                field={googleLocationBinding}
                stringVersionFieldName="location"
                label="Account location (used for location-based recommendations)"
              />
            </div>
          </HighlightableField>

          <div className={fieldWrapperClass}>
            <LocationFormComponent
              field={bind('mapLocation')}
              variant="grey"
              label="Public map location"
            />
          </div>
        </SettingsSection>}

      <SettingsSection title="Other">
        <SettingsToggleRow
          value={settings.beta}
          onChange={(value) => void updateSettings({ beta: value })}
          label="Beta features"
          description="Get early access to new in-development features"
        />

        <SettingsToggleRow
          value={settings.hideIntercom}
          onChange={(value) => void updateSettings({ hideIntercom: value })}
          label="Hide Intercom"
          description="Hide the support chat widget"
        />

        {isCurrentUser && userCanUseHailbox(currentUser, forumType) && (
          <SettingsToggleRow
            value={settings.hailboxOptIn}
            onChange={(value) => void updateSettings({ hailboxOptIn: value })}
            label="Use Hailbox"
            description="Replace Intercom with Hailbox, our self-hosted support chat (admins only, while we test it)"
          />
        )}

        {/* TODO: Consider porting karma visibility controls together with the post-form control. */}
        {isEAForum() && (userIsAdminOrMod(currentUser) || userIsMemberOf(currentUser, 'trustLevel1')) && (
          <SettingsToggleRow
            value={settings.showHideKarmaOption}
            onChange={(value) => void updateSettings({ showHideKarmaOption: value })}
            label="Karma visibility controls"
            description="Enable the option on posts to hide karma visibility"
          />
        )}
      </SettingsSection>

    </div>
  );
};

export default PreferencesSettingsTab;
