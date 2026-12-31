import type { ForumTypeString } from '@/lib/instanceSettings';
import { useForumType } from '@/components/hooks/useForumType';
import { MODERATION_GUIDELINES_OPTIONS, postStatusLabels } from "@/lib/collections/posts/constants";
import { EditablePost, PostSubmitMeta, userPassesCrosspostingKarmaThreshold } from "@/lib/collections/posts/helpers";
import { getDefaultEditorPlaceholder } from '@/lib/editor/defaultEditorPlaceholder';
import { fmCrosspostBaseUrlSetting, fmCrosspostSiteNameSetting } from "@/lib/instanceSettings";
import { getVotingSystems } from "@/lib/voting/getVotingSystem";
import { OwnableDocument, userIsAdmin, userIsAdminOrMod, userIsMemberOf, userOwns } from "@/lib/vulcan-users/permissions";
import classNames from "classnames";
import React, { useState } from "react";
import { CoauthorsListEditor } from "../form-components/CoauthorsListEditor";
import { FMCrosspostControl } from "../form-components/FMCrosspostControl";
import { FormComponentDatePicker } from "../form-components/FormComponentDateTime";
import { PodcastEpisodeInput } from "../form-components/PodcastEpisodeInput";
import { SocialPreviewUpload } from "../form-components/SocialPreviewUpload";
import { AddOnSubmitCallback, AddOnSuccessCallback, EditorFormComponent } from "../editor/EditorFormComponent";
import { MuiTextField } from "@/components/form-components/MuiTextField";
import { FormComponentSelect } from "@/components/form-components/FormComponentSelect";
import FooterTagList from "../tagging/FooterTagList";
import FormComponentCheckbox from "../form-components/FormComponentCheckbox";
import LWTooltip from "../common/LWTooltip";
import { userCanCommentLock } from "@/lib/collections/users/helpers";
import { TypedReactFormApi } from "../tanstack-form-components/BaseAppForm";
import { useCommentBodyClassName } from '@/components/common/ContentStyles';

const FORM_GROUP_CLASSES = "mt-1 w-full rounded-[2px] border border-grey-300 px-6 pt-3 pb-6";

function getFooterTagListPostInfo(post: EditablePost) {
  const {
    _id, tags, postCategory, isEvent,
    curatedDate = null,
    frontpageDate = null,
    reviewedByUserId = null,
  } = post;

  return {
    _id,
    tags,
    curatedDate: curatedDate?.toISOString() ?? null,
    frontpageDate: frontpageDate?.toISOString() ?? null,
    reviewedByUserId,
    postCategory,
    isEvent: isEvent ?? false,
  };
}

function userCanEditCrosspostSettings(user: UsersCurrent | null, document: OwnableDocument, forumType: ForumTypeString) {
  return userIsAdmin(user) || (userOwns(user, document) && userPassesCrosspostingKarmaThreshold(user, forumType));
}

function getVotingSystemOptions(user: UsersCurrent | null, forumType: ForumTypeString) {
  const votingSystems = getVotingSystems();

  const filteredVotingSystems = user?.isAdmin
    ? votingSystems
    : votingSystems.filter((votingSystem) => votingSystem.userCanActivate?.(forumType));

  return filteredVotingSystems.map((votingSystem) => ({
    label: votingSystem.description,
    value: votingSystem.name,
  }));
}

const STICKY_PRIORITIES = {
  1: "Low",
  2: "Normal",
  3: "Elevated",
  4: "Max",
};

const PostFormSecondaryGroups = ({
  form,
  initialData,
  formType,
  currentUser,
  addOnSubmitCallbackCustom,
  addOnSuccessCallbackCustom,
  addOnSubmitCallbackModerationGuidelines,
  addOnSuccessCallbackModerationGuidelines,
}: {
  form: TypedReactFormApi<EditablePost & { title: string }, PostSubmitMeta>;
  initialData: EditablePost;
  formType: 'new' | 'edit';
  currentUser: UsersCurrent | null;
  addOnSubmitCallbackCustom: AddOnSubmitCallback<PostsEditMutationFragment>
  addOnSuccessCallbackCustom: AddOnSuccessCallback<PostsEditMutationFragment>;
  addOnSubmitCallbackModerationGuidelines: AddOnSubmitCallback<PostsEditMutationFragment>
  addOnSuccessCallbackModerationGuidelines: AddOnSuccessCallback<PostsEditMutationFragment>;
}) => {
  const { forumType } = useForumType();
  const commentBodyClassName = useCommentBodyClassName();

  const isEvent = !!initialData.isEvent;
  const isDialogue = !!initialData.collabEditorDialogue;

  const isAdminOrMod = userIsAdminOrMod(currentUser);
  const canSeeHighlight = isAdminOrMod; // same condition as render guard
  const canSeeAdmin = isAdminOrMod;
  const canSeeAudio = userIsAdmin(currentUser) || userIsMemberOf(currentUser, 'podcasters');
  const canSeeModeration = true;
  // const canSeeGlossary = userCanCreateAndEditJargonTerms(currentUser);
  const canSeeTags = !initialData.isEvent && !initialData.collabEditorDialogue;
  const canSeeSocialPreview = !initialData.collabEditorDialogue;

  type formGroupType = 'Tags' | 'Coauthors' | 'Link Preview' | 'Moderation' | 'Options' | 'Admin' | 'Audio' | 'Glossary';

  type expandedFormGroupLabelType = 'Apply WikiTags' | 'Add Co-Authors' | 'Link Preview' | 'Moderation' | 'Options' | 'Admin' | 'Audio' | 'Glossary';

  const allSecondaryFormGroups: Array<{label: formGroupType, title: expandedFormGroupLabelType, shortTitle?: expandedFormGroupLabelType}> = [
    {label: 'Tags', title: 'Apply WikiTags'},
    {label: 'Coauthors', title: 'Add Co-Authors'},
    {label: 'Link Preview', title: 'Link Preview'},
    {label: 'Moderation', title: 'Moderation'},
    {label: 'Options', title: 'Options'},
    {label: 'Admin', title: 'Admin'},
    {label: 'Audio', title: 'Audio'},
    // 'Glossary', // removed for now, will try improve Jargon generation someday
  ];

  const secondaryFormGroups = allSecondaryFormGroups.filter((group) => {
    switch (group.label) {
      case 'Tags':
        return canSeeTags;
      case 'Link Preview':
        return canSeeSocialPreview;
      case 'Admin':
        return canSeeAdmin;
      case 'Audio':
        return canSeeAudio;
      case 'Moderation':
        return canSeeModeration;
      // case 'Glossary':
      //   return canSeeGlossary;
      default:
        return true;
    }
  });

  const [expandedFormGroup, setExpandedFormGroup] = useState<formGroupType>(secondaryFormGroups[0].label);

  const hideSocialPreviewGroup = !!initialData.collabEditorDialogue;

  const hideCrosspostControl = !fmCrosspostSiteNameSetting.get(forumType) || isEvent;
  const crosspostControlTooltip = fmCrosspostBaseUrlSetting.get(forumType)?.includes("forum.effectivealtruism.org")
    ? "The EA Forum is for discussions that are relevant to doing good effectively. If you're not sure what this means, consider exploring the Forum's Frontpage before posting on it."
    : undefined;

  return (
    <div className="my-6">
      <div className="flex w-full flex-wrap gap-1">
        {secondaryFormGroups.map((group) => (
          <div key={group.label} className={classNames(
            "grow cursor-pointer rounded-[2px] border border-grey-300 p-2 text-center type-comment max-sm:px-1.5 max-sm:pt-1.5",
            expandedFormGroup === group.label ? "-mb-[5px] border-b-0 bg-page-active-area-background pb-0 text-[15px] text-normal" : "max-sm:pb-1.5",
          )} onClick={() => setExpandedFormGroup(group.label)}>
            {group.label}
          </div>
        ))}
      </div>
      <div>
        {expandedFormGroup === 'Tags' &&  <div className={classNames(FORM_GROUP_CLASSES, commentBodyClassName)}>
          <h3 className="mt-0 mb-6">Apply Wikitags</h3>
          <form.Field name="tagRelevance">
            {() => (<FooterTagList
              post={getFooterTagListPostInfo(initialData)}
              hideScore
              hidePostTypeTag
              showCoreTags
              link={false}
            />)}
          </form.Field>
      </div>}

        {expandedFormGroup === 'Coauthors' && <div className={classNames(FORM_GROUP_CLASSES, commentBodyClassName)}>
          <h3 className="mt-0 mb-6">Co-Authors</h3>
            <form.Field name="coauthorUserIds">
              {(field) => (
                <CoauthorsListEditor
                  field={field}
                  post={form.state.values}
                  label="Co-Authors"
                />
              )}
            </form.Field>
        </div>}

        {expandedFormGroup === 'Link Preview' && !hideSocialPreviewGroup && <div className={classNames(
          FORM_GROUP_CLASSES,
          commentBodyClassName,
        )}>
          <h3 className="mt-0 mb-6">Link Preview</h3>
          <div className="my-4">
            <form.Field name="socialPreview">
              {(field) => (
                <form.Subscribe selector={(state) => state.values}>
                  {(values) => (
                    <SocialPreviewUpload
                      field={field}
                      post={values}
                    />
                  )}
                </form.Subscribe>
              )}
            </form.Field>
          </div>
          {canSeeHighlight && <div
            // TODO: figure out how to reduce the weirdly-tall height of this element
            className="px-1 pt-6 pb-1"
          >
            <h3 className="mt-0 mb-6">Custom Highlight</h3>
            <p><em>Admin Only. Changes the post hover text on LessWrong. (Doesn't appear in post previews yet)</em></p>
            <form.Field name="customHighlight">
              {(field) => (
                <EditorFormComponent
                  field={field}
                  name="custom"
                  formType={formType}
                  document={form.state.values}
                  addOnSubmitCallback={addOnSubmitCallbackCustom}
                  addOnSuccessCallback={addOnSuccessCallbackCustom}
                  hintText={getDefaultEditorPlaceholder()}
                  fieldName="customHighlight"
                  collectionName="Posts"
                  commentEditor={false}
                  commentStyles={false}
                  hideControls={false}
                />
              )}
            </form.Field>
          </div>}
        </div>}

        {expandedFormGroup === 'Admin' && userIsAdminOrMod(currentUser) && <div className={classNames(
          FORM_GROUP_CLASSES,
          commentBodyClassName,
        )}>
          <h3 className="mt-0 mb-6">Admin</h3>
          <div className="my-4">
            <form.Field name="sticky">
              {(field) => (
                <FormComponentCheckbox
                  field={field}
                  label="Sticky"
                />
              )}
            </form.Field>
          </div>

          {userIsAdmin(currentUser) && <div className="my-4">
            <form.Field name="metaSticky">
              {(field) => (
                <FormComponentCheckbox
                  field={field}
                  label="Sticky (Meta)"
                />
              )}
            </form.Field>
          </div>}

          {(userIsAdmin(currentUser) || userIsMemberOf(currentUser, 'alignmentForumAdmins')) && <div className="my-4">
            <form.Field name="afSticky">
              {(field) => (
                <FormComponentCheckbox
                  field={field}
                  label="Sticky (Alignment)"
                />
              )}
            </form.Field>
          </div>}

          <div className="my-4">
            <form.Field name="stickyPriority">
              {(field) => (
                <FormComponentSelect
                  field={field}
                  options={Object.entries(STICKY_PRIORITIES).map(([level, name]) => ({
                    value: parseInt(level),
                    label: name,
                  }))}
                  label="Sticky priority"
                />
              )}
            </form.Field>
          </div>

          <div className="my-4">
            <form.Field name="unlisted">
              {(field) => (
                <FormComponentCheckbox
                  field={field}
                  label="Make only accessible via link"
                />
              )}
            </form.Field>
          </div>

          {userIsAdmin(currentUser) && <div className="my-4">
            <form.Field name="legacy">
              {(field) => (
                <FormComponentCheckbox
                  field={field}
                  label="Legacy"
                />
              )}
            </form.Field>
          </div>}

          <div className="my-4">
            <form.Field name="disableRecommendation">
              {(field) => (
                <FormComponentCheckbox
                  field={field}
                  label="Exclude from Recommendations"
                />
              )}
            </form.Field>
          </div>

          {userIsAdmin(currentUser) && <div className="my-4">
            <form.Field name="forceAllowType3Audio">
              {(field) => (
                <FormComponentCheckbox
                  field={field}
                  label="Force allow type3 audio"
                />
              )}
            </form.Field>
          </div>}

          <div className="my-4">
            <form.Field name="defaultRecommendation">
              {(field) => (
                <FormComponentCheckbox
                  field={field}
                  label="Include in default recommendations"
                />
              )}
            </form.Field>
          </div>

          {userIsAdmin(currentUser) && <div className="my-4">
            <form.Field name="slug">
              {(field) => (
                <MuiTextField
                  field={field}
                  label="Slug"
                />
              )}
            </form.Field>
          </div>}

          {userIsAdmin(currentUser) && <div className="my-4">
            <form.Field name="postedAt">
              {(field) => (
                <FormComponentDatePicker
                  field={field}
                  label="Posted at"
                />
              )}
            </form.Field>
          </div>}

          <div className="my-4">
            <form.Field name="status">
              {(field) => (
                <FormComponentSelect
                  field={field}
                  options={postStatusLabels}
                  label="Status"
                />
              )}
            </form.Field>
          </div>

          {userIsAdmin(currentUser) && <div className="my-4">
            <form.Field name="userId">
              {(field) => (
                <LWTooltip title="The user id of the author" placement="left-start" inlineBlock={false}>
                  <MuiTextField
                    field={field}
                    label="User ID"
                  />
                </LWTooltip>
              )}
            </form.Field>
          </div>}

          <div className="my-4">
            <form.Field name="authorIsUnreviewed">
              {(field) => (
                <FormComponentCheckbox
                  field={field}
                  label="Author is unreviewed"
                />
              )}
            </form.Field>
          </div>

          {userIsAdmin(currentUser) && <div className="my-4">
            <form.Field name="readTimeMinutesOverride">
              {(field) => (
                <LWTooltip title="By default, this is calculated from the word count. Enter a value to override." placement="left-start" inlineBlock={false}>
                  <MuiTextField
                    field={field}
                    label="Read time (minutes)"
                  />
                </LWTooltip>
              )}
            </form.Field>
          </div>}

          {userIsAdmin(currentUser) && <div className="my-4">
            <form.Field name="canonicalSource">
              {(field) => (
                <MuiTextField
                  field={field}
                  label="Canonical source"
                />
              )}
            </form.Field>
          </div>}

          {userIsAdmin(currentUser) && <div className="my-4">
            <form.Field name="manifoldReviewMarketId">
              {(field) => (
                <MuiTextField
                  field={field}
                  label="Manifold review market ID"
                />
              )}
            </form.Field>
          </div>}

          <div className="my-4">
            <form.Field name="noIndex">
              {(field) => (
                <FormComponentCheckbox
                  field={field}
                  label="No index"
                />
              )}
            </form.Field>
          </div>

          <div className="my-4">
            <form.Field name="onlyVisibleToLoggedIn">
              {(field) => (
                <FormComponentCheckbox
                  field={field}
                  label="Hide this post from users who are not logged in"
                />
              )}
            </form.Field>
          </div>

          <div className="my-4">
            <form.Field name="onlyVisibleToEstablishedAccounts">
              {(field) => (
                <FormComponentCheckbox
                  field={field}
                  label="Hide this post from logged out users and newly created accounts"
                />
              )}
            </form.Field>
          </div>

          <div className="my-4">
            <form.Field name="hideFromRecentDiscussions">
              {(field) => (
                <FormComponentCheckbox
                  field={field}
                  label="Hide this post from recent discussions"
                />
              )}
            </form.Field>
          </div>

          <div className="my-4">
            <form.Field name="votingSystem">
              {(field) => (
                <FormComponentSelect
                  field={field}
                  options={getVotingSystemOptions(currentUser, forumType)}
                  label="Voting system"
                />
              )}
            </form.Field>
          </div>

          {userIsAdmin(currentUser) && <div className="my-4">
            <form.Field name="feedId">
              {(field) => (
                <MuiTextField
                  field={field}
                  label="Feed ID"
                />
              )}
            </form.Field>
          </div>}

          {userIsAdmin(currentUser) && <div className="my-4">
            <form.Field name="feedLink">
              {(field) => (
                <MuiTextField
                  field={field}
                  label="Feed link"
                />
              )}
            </form.Field>
          </div>}

          <div className="my-4">
            <form.Field name="curatedDate">
              {(field) => (
                <FormComponentDatePicker
                  field={field}
                  label="Curated date"
                />
              )}
            </form.Field>
          </div>

          <div className="my-4">
            <form.Field name="metaDate">
              {(field) => (
                <FormComponentDatePicker
                  field={field}
                  label="Meta date"
                />
              )}
            </form.Field>
          </div>

          <div className="my-4">
            <form.Field name="reviewForCuratedUserId">
              {(field) => (
                <MuiTextField
                  field={field}
                  label="Curated Review UserId"
                />
              )}
            </form.Field>
          </div>

          {userIsAdmin(currentUser) && <div className="my-4">
            <form.Field name="commentSortOrder">
              {(field) => (
                <MuiTextField
                  field={field}
                  label="Comment sort order"
                />
              )}
            </form.Field>
          </div>}

          {userIsAdmin(currentUser) && <div className="my-4">
            <form.Field name="hideAuthor">
              {(field) => (
                <FormComponentCheckbox
                  field={field}
                  label="Hide author"
                />
              )}
            </form.Field>
          </div>}
        </div>}

        {expandedFormGroup === 'Options' && <div className={classNames(FORM_GROUP_CLASSES, commentBodyClassName)}>
          <h3 className="mt-0 mb-6">Options</h3>
            {!hideCrosspostControl && form.state.values.userId && userCanEditCrosspostSettings(currentUser, { userId: form.state.values.userId }, forumType) && <div className="my-4">
              <form.Field name="fmCrosspost">
                {(field) => (
                  <LWTooltip title={crosspostControlTooltip}>
                    <FMCrosspostControl
                      field={field}
                    />
                  </LWTooltip>
                )}
              </form.Field>
            </div>}

            {(userIsAdmin(currentUser) || userIsMemberOf(currentUser, 'alignmentForum')) && <div className="my-4">
              <form.Field name="af">
                {(field) => (
                  <FormComponentCheckbox
                    field={field}
                    label="Alignment Forum"
                  />
                )}
              </form.Field>
            </div>}

            <div className="my-4">
              <form.Field name="disableSidenotes">
                {(field) => (
                  <FormComponentCheckbox
                    field={field}
                    label="Disable sidenotes"
                  />
                )}
              </form.Field>
            </div>
        </div>}

        {expandedFormGroup === 'Audio' && (userIsAdmin(currentUser) || userIsMemberOf(currentUser, 'podcasters')) && <div className={classNames(
          FORM_GROUP_CLASSES,
          commentBodyClassName,
        )}>
            <h3 className="mt-0 mb-6">Audio</h3>
            <div className="my-4">
              <form.Field name="podcastEpisodeId">
                {(field) => (
                  <PodcastEpisodeInput
                    field={field}
                    document={form.state.values}
                  />
                )}
              </form.Field>
            </div>
          </div>
        }

        {expandedFormGroup === 'Moderation' && <div className={classNames(FORM_GROUP_CLASSES, commentBodyClassName)}>
          <h3 className="mt-0 mb-6">Moderation</h3>
          <div className="form-component-EditorFormComponent my-4">
            <form.Field name="moderationGuidelines">
              {(field) => (
                <EditorFormComponent
                  field={field}
                  name="moderationGuidelines"
                  formType={formType}
                  document={form.state.values}
                  addOnSubmitCallback={addOnSubmitCallbackModerationGuidelines}
                  addOnSuccessCallback={addOnSuccessCallbackModerationGuidelines}
                  hintText={getDefaultEditorPlaceholder()}
                  fieldName="moderationGuidelines"
                  collectionName="Posts"
                  commentEditor={true}
                  commentStyles={true}
                  hideControls={false}
                />
              )}
            </form.Field>
          </div>

          {!isDialogue && <div className="my-4">
            <form.Field name="moderationStyle">
              {(field) => (
                <FormComponentSelect
                  field={field}
                  options={MODERATION_GUIDELINES_OPTIONS}
                  label="Style"
                />
              )}
            </form.Field>
          </div>}

          {!isDialogue && <div className="my-4">
            <form.Field name="ignoreRateLimits">
              {(field) => (
                <LWTooltip title="Allow rate-limited users to comment freely on this post" placement="left-start" inlineBlock={false}>
                  <FormComponentCheckbox
                    field={field}
                    label="Ignore rate limits"
                  />
                </LWTooltip>
              )}
            </form.Field>
          </div>}

          {userIsAdmin(currentUser) && <div className="my-4">
            <form.Field name="hideFrontpageComments">
              {(field) => (
                <FormComponentCheckbox
                  field={field}
                  label="Hide frontpage comments"
                />
              )}
            </form.Field>
          </div>}

          {userCanCommentLock(currentUser, { ...form.state.values, userId: form.state.values.userId ?? null }) && <div className="my-4">
            <form.Field name="commentsLocked">
              {(field) => (
                <FormComponentCheckbox
                  field={field}
                  label="Comments locked"
                />
              )}
            </form.Field>
          </div>}

          {userCanCommentLock(currentUser, { ...form.state.values, userId: form.state.values.userId ?? null }) && <div className="my-4">
            <form.Field name="commentsLockedToAccountsCreatedAfter">
              {(field) => (
                <FormComponentDatePicker
                  field={field}
                  label="Comments locked to accounts created after"
                />
              )}
            </form.Field>
          </div>}
        </div>}

        {/* {expandedFormGroup === 'Glossary' && userCanCreateAndEditJargonTerms(currentUser) && <div className={classNames(commentBodyClassName, classes.formGroup)}>
            <GlossaryEditFormWrapper
              document={form.state.values}
            />
        </div>} */}
      </div>
    </div>
  );
};

export default PostFormSecondaryGroups;

