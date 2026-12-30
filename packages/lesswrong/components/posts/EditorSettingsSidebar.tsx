import { useForumType } from '@/components/hooks/useForumType';
import type { ForumTypeString } from '@/lib/instanceSettings';
import React, { useCallback, useEffect, useState } from "react";
import classNames from "classnames";
import { EditablePost, PostSubmitMeta, extractGoogleDocId, googleDocIdToUrl, postGetEditUrl, postGetAbsoluteEditUrl, userCanEditPostSharingSettings } from "@/lib/collections/posts/helpers";
import { postStatusLabels, MODERATION_GUIDELINES_OPTIONS } from "@/lib/collections/posts/constants";
import { getDefaultEditorPlaceholder } from "@/lib/editor/defaultEditorPlaceholder";
import { hasGoogleDocImportSetting } from "@/lib/instanceSettings";
import { getVotingSystems } from "@/lib/voting/getVotingSystem";
import { userIsAdmin, userIsAdminOrMod, userIsMemberOf } from "@/lib/vulcan-users/permissions";
import { userCanUseSharing } from "@/lib/betas";
import { tagGetUrl } from "@/lib/collections/tags/helpers";
import type { EditorTypeString } from "../editor/Editor";
import { disconnectCollaborationForPost } from "../lexical/collaboration";
import ClickAwayListener from "../../lib/vendor/react-click-away-listener";
import { defaultSharingSettings, type SharingSettings, type CollaborativeEditingAccessLevel } from "@/lib/collections/posts/collabEditingPermissions";
import { defineStyles, useStyles } from "../hooks/useStyles";
import { TypedReactFormApi, TypedFieldApi } from "../tanstack-form-components/BaseAppForm";
import { AddOnSubmitCallback, AddOnSuccessCallback, EditorFormComponent } from "../editor/EditorFormComponent";
import { CoauthorsListEditor } from "../form-components/CoauthorsListEditor";
import { SocialPreviewUpload } from "../form-components/SocialPreviewUpload";
import { FormComponentDatePicker, type DatePickerStyles } from "../form-components/FormComponentDateTime";
import { FormComponentSelect } from "../form-components/FormComponentSelect";
import { MuiTextField } from "../form-components/MuiTextField";
import { PodcastEpisodeInput } from "../form-components/PodcastEpisodeInput";
import { EditableUsersList } from "../editor/EditableUsersList";
import { MenuItem } from "../common/Menus";
import Select from "@/lib/vendor/@material-ui/core/src/Select";
import { CopyToClipboard } from "react-copy-to-clipboard";
import FooterTagList from "../tagging/FooterTagList";
import LWTooltip from "../common/LWTooltip";
import { PostSubmit } from "./PostSubmit";
import { SubmitToFrontpageCheckbox } from "./SubmitToFrontpageCheckbox";
import { DialogueSubmit } from "./dialogues/DialogueSubmit";
import { Link } from "../../lib/reactRouterWrapper";
import ForumIcon from "../common/ForumIcon";
import { useDialog } from "../common/withDialog";
import { useMessages } from "../common/withMessages";
import { userCanCommentLock, userUseMarkdownPostEditor } from "@/lib/collections/users/helpers";
import { useMutation } from "@apollo/client/react";
import { useQuery } from "@/lib/crud/useQuery";
import { useLocation, useNavigate } from "@/lib/routeUtil";
import { useTracking } from "@/lib/analyticsEvents";
import Loading from "../vulcan-core/Loading";
import { gql } from "@/lib/generated/gql-codegen";
import { PostVersionHistoryDialog } from "../editor/PostVersionHistory";
import { ToggleSwitch } from "../common/ToggleSwitch";
import { ClaudeSparkIcon } from "../icons/claudeSparkIcon";
import ClaudeOnboardingModal from "./ClaudeOnboardingModal";
import { getClassName } from '@/lib/jssStyles';
import type { LexicalContentEditableStyles } from '@/components/lexical/ui/contentEditableStyles';
import type { styles as muiCheckboxStyles } from '@/lib/vendor/@material-ui/core/src/Checkbox/Checkbox';
import type { styles as muiInputStyles } from '@/lib/vendor/@material-ui/core/src/Input/Input';
import type { styles as muiInputBaseStyles } from '@/lib/vendor/@material-ui/core/src/InputBase/InputBase';
import type { styles as muiInputLabelStyles } from '@/lib/vendor/@material-ui/core/src/InputLabel/InputLabel';
import type { styles as muiSelectStyles } from '@/lib/vendor/@material-ui/core/src/Select/Select';
import type { MuiSvgIconStyles } from '@/components/icons/SvgIcon';

const muiCheckboxRootClass = getClassName<typeof muiCheckboxStyles>("MuiCheckbox", "root");
const muiSvgIconRootClass = getClassName<MuiSvgIconStyles>("MuiSvgIcon", "root");
const muiTextFieldClass = "MuiTextField-textField";
const muiInputBaseInputClass = getClassName<typeof muiInputBaseStyles>("MuiInputBase", "input");
const muiInputUnderlineClass = getClassName<typeof muiInputStyles>("MuiInput", "underline");
const muiSelectClass = getClassName<typeof muiSelectStyles>("MuiSelect", "select");
const clearInputClass = "ClearInput-formComponentClear";
const usersSearchInputClass = "UsersSearchInput-input";
const singleUsersItemChipClass = "SingleUsersItem-chip";
const editableUsersListEditorClass = "EditableUsersList-listEditor";
const coauthorsEditorClass = "CoauthorsListEditor-root";
const editableUsersListClass = "EditableUsersList-list";
const coauthorsListClass = "CoauthorsListEditor-list";
const styles = defineStyles("EditorSettingsSidebar", (theme: ThemeType) => ({
  submitArea: {
    marginBottom: 14,
    display: "flex",
    flexDirection: "column",
    gap: 10,
    '& .PostSubmit-submitButtons': {
      marginLeft: 0,
      display: "flex",
      flexDirection: "column",
      gap: 8,
      width: "100%",
    },
    '& .PostSubmit-formButton': {
      fontFamily: "var(--lw-font-sans)",
      fontSize: 13,
      fontWeight: 500,
      marginLeft: "0 !important",
      width: "100%",
      justifyContent: "center",
      borderRadius: 6,
      padding: "7px 12px",
      textTransform: "none",
      boxShadow: "none",
      letterSpacing: 0,
    },
    '& .PostSubmit-submitButton': {
      background: theme.palette.buttons.alwaysPrimary,
      color: theme.palette.text.alwaysWhite,
      "&:hover": {
        background: theme.palette.primary.dark,
        boxShadow: "none",
      },
    },
    '& .PostSubmit-secondaryButton': {
      color: theme.palette.greyAlpha(0.68),
      background: "transparent",
      border: theme.palette.greyBorder("1px", 0.14),
      "&:hover": {
        background: theme.palette.greyAlpha(0.04),
      },
    },
    '& .PostSubmit-feedbackRow': {
      order: 1,
      "& > *": {
        width: "50%",
      },
    },
    '& .SubmitToFrontpageCheckbox-checkboxLabel': {
      fontFamily: "var(--lw-font-sans)",
      fontSize: 13,
      color: theme.palette.greyAlpha(0.68),
    },
    [`& .${muiCheckboxRootClass}`]: {
      padding: 4,
    },
    [`& .${muiCheckboxRootClass} .${muiSvgIconRootClass}`]: {
      fontSize: 18,
    },
  },
  panel: {
    // Form controls don't inherit this by default
    '& input, & textarea': {
      fontVariantNumeric: 'inherit',
    },
    border: theme.palette.greyBorder("1px", 0.08),
    borderRadius: 12,
    padding: "0 12px",
    background: theme.palette.background.pageActiveAreaBackground,
    "& > .EditorSettingsSidebar-accordionSection:last-child": {
      borderBottom: "none",
    },
    // Base font size for all panel content
    fontSize: 13,
    "& p": {
      fontFamily: "var(--lw-font-sans)",
      fontSize: 13,
      margin: "4px 0",
    },
    // ── Global sidebar form-element overrides ──
    // Text fields
    [`& .${muiTextFieldClass}`]: {
      width: "100%",
    },
    [`& .${muiInputBaseInputClass}`]: {
      fontFamily: "var(--lw-font-sans)",
      fontSize: 13,
    },
    [`& .${muiInputUnderlineClass}:before`]: {
      borderBottomColor: theme.palette.greyAlpha(0.15),
    },
    [`& .${muiInputUnderlineClass}:after`]: {
      borderBottomColor: theme.palette.primary.main,
    },
    [`& .${getClassName<typeof muiInputLabelStyles>("MuiInputLabel", "root")}`]: {
      fontFamily: "var(--lw-font-sans)",
      fontSize: 13,
      color: theme.palette.greyAlpha(0.5),
    },
    // Select dropdowns
    [`& .${muiSelectClass}`]: {
      fontFamily: "var(--lw-font-sans)",
      fontSize: 13,
    },
    // ClearInput (the × button next to selects)
    [`& .${clearInputClass}`]: {
      display: "inline-flex",
      alignItems: "center",
      "& span": {
        position: "static",
        top: "auto",
        padding: "2px 6px",
        fontFamily: "var(--lw-font-sans)",
        fontSize: 11,
        color: theme.palette.greyAlpha(0.3),
        cursor: "pointer",
        "&:hover": {
          color: theme.palette.greyAlpha(0.65),
        },
      },
    },
    // Date picker labels
    [`& .${getClassName<DatePickerStyles>("DatePicker", "label")}`]: {
      fontFamily: "var(--lw-font-sans)",
      fontSize: 13,
      color: theme.palette.greyAlpha(0.5),
    },
    [`& .${getClassName<DatePickerStyles>("DatePicker", "input")}`]: {
      fontFamily: "var(--lw-font-sans)",
      fontSize: 13,
    },
    [`& .${getClassName<DatePickerStyles>("DatePicker", "timezone")}`]: {
      fontFamily: "var(--lw-font-sans)",
      fontSize: 11,
      color: theme.palette.greyAlpha(0.4),
    },
    // Editor component (moderation guidelines, custom highlight)
    "& .form-component-EditorFormComponent": {
      "& .ck.ck-editor__main > .ck-editor__editable": {
        minHeight: 60,
        maxHeight: 200,
      },
      [`& .${getClassName<LexicalContentEditableStyles>("LexicalContentEditable", "root")}`]: {
        maxHeight: 200,
        overflowY: "auto",
      },
      [`& .${getClassName<LexicalContentEditableStyles>("LexicalContentEditable", "rootComment")}`]: {
        "--lexical-comment-min-height": "50px",
      },
    },
    // User search inputs (coauthors, sharing)
    [`& .${usersSearchInputClass}`]: {
      fontFamily: "var(--lw-font-sans)",
      fontSize: 13,
      [`& .${muiSvgIconRootClass}`]: {
        fontSize: 18,
        color: theme.palette.greyAlpha(0.35),
      },
    },
    // User chips
    [`& .${singleUsersItemChipClass}`]: {
      minHeight: 24,
      height: "auto",
      fontFamily: "var(--lw-font-sans)",
      fontSize: 12,
    },
    // Sortable user lists
    [`& .${coauthorsEditorClass}, & .${editableUsersListEditorClass}`]: {
      flexDirection: "column",
      gap: 4,
    },
    [`& .${coauthorsListClass}, & .${editableUsersListClass}`]: {
      gap: 4,
    },
  },
  // Sharing panel styles
  sharingPanel: {
    '& input, & textarea': {
      fontVariantNumeric: 'inherit',
    },
    fontSize: 13,
    background: theme.palette.panelBackground.default,
    border: theme.palette.greyBorder("1px", 0.14),
    borderRadius: 12,
    padding: "14px 12px 12px",
    marginBottom: 14,
    // User list layout
    [`& .${coauthorsEditorClass}, & .${editableUsersListEditorClass}`]: {
      flexDirection: "column",
    },
    // User search inputs
    [`& .${usersSearchInputClass}`]: {
      fontFamily: "var(--lw-font-sans)",
      fontSize: 13,
      [`& .${muiSvgIconRootClass}`]: {
        fontSize: 18,
        color: theme.palette.greyAlpha(0.35),
      },
      padding: 0,
    },
    [`& .${muiInputBaseInputClass}`]: {
      fontFamily: "var(--lw-font-sans)",
      fontSize: 13,
      padding: 0,
    },
    [`& .${usersSearchInputClass}.${muiInputUnderlineClass}:before`]: {
      borderBottom: "none !important",
    },
    [`& .${muiInputUnderlineClass}:after`]: {
      transform: "scaleX(0)",
    },
    // User chips
    [`& .${singleUsersItemChipClass}`]: {
      minHeight: 24,
      height: "auto",
      fontFamily: "var(--lw-font-sans)",
      fontSize: 12,
    },
  },
  moderationStyleSelect: {
    flex: 1,
    minWidth: 0,
    [`& .${muiSelectClass}`]: {
      fontFamily: "var(--lw-font-sans)",
      fontSize: 12,
      padding: "4px 24px 4px 6px",
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis",
    },
  },
  socialPreviewCard: {
    marginBottom: 10,
    // Card title text
    '& .SocialPreviewUpload-cardTitle': {
      fontFamily: "var(--lw-font-sans)",
      fontSize: 13,
      fontWeight: 700,
    },
    // Description editor
    '& .SocialPreviewUpload-descriptionWrapper': {
      minHeight: 40,
    },
    '& .SocialPreviewUpload-description': {
      fontFamily: "var(--lw-font-sans)",
      fontSize: 12,
      maxHeight: 56,
    },
    // Revert button
    '& .SocialPreviewUpload-revertButton': {
      fontFamily: "var(--lw-font-sans)",
      fontSize: 11,
    },
    // Image upload button
    '& .ImageUpload2-button': {
      fontFamily: "var(--lw-font-sans)",
      fontSize: 12,
      padding: "4px 10px",
      margin: "2px 0",
    },
  },
}));

const ACCORDION_SECTION_CLASSES = "EditorSettingsSidebar-accordionSection border-b border-grey-alpha/8";
const ACCORDION_HEADER_CLASSES = "flex cursor-pointer items-center justify-between px-0 py-[11px] text-[13px] font-medium tracking-[0.02em] text-grey-alpha/60 transition-[color] duration-150 select-none hover:text-grey-alpha/87";

// Puts a select's ClearInput (×) on the same row as the select, rather than
// letting the full-width select push it onto its own line
const SELECT_FIELD_WRAPPER_CLASSES = "flex items-end [&_.ClearInput-formComponentClear]:mb-1.5 [&_.MuiTextField-textField]:min-w-0 [&_.MuiTextField-textField]:flex-1";

const TOGGLE_ROW_CLASSES = "group/toggle-row flex cursor-pointer items-center justify-between px-0 py-[11px] select-none";
const TOGGLE_LABEL_CLASSES = "flex-1 pr-3 text-[13px] leading-[1.3] text-grey-alpha/68 group-hover/toggle-row:text-grey-alpha/87";
const TOGGLE_CLASSES = "relative h-[18px] w-8 shrink-0 rounded-[9px] transition-[background-color] duration-200";
const TOGGLE_HANDLE_CLASSES = "absolute top-0.5 size-3.5 rounded-full bg-always-white transition-[left] duration-200";
const SHARE_LINK_BUTTON_CONTAINER_CLASSES = "flex items-center justify-between gap-1";
const SHARE_LINK_BUTTON_CLASSES = "mt-4 mb-3.5 flex w-1/2 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] border-none bg-primary-main px-3 py-2 text-[13px] font-semibold text-always-white transition-all duration-150 hover:bg-primary-dark";
const CLAUDE_ONBOARDING_LINK_CLASSES = "mt-1 flex items-center gap-[5px] border-none bg-transparent p-0 text-[12px] text-grey-alpha/60";
const COMPACT_SELECT_CLASSES = "text-[13px] [&_.MuiInput-underline]:before:border-b-grey-alpha/12! [&_.MuiInput-underline]:after:border-b-primary-main [&_.MuiSelect-icon]:text-[18px] [&_.MuiSelect-icon]:text-grey-alpha/40";
const DISABLED_MESSAGE_CLASSES = "px-0 py-1.5 text-center text-[12px] text-grey-alpha/45 italic";

export type EditorSettingsSidebarStyles = typeof styles;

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

const STICKY_PRIORITIES: Record<number, string> = {
  1: "Low",
  2: "Normal",
  3: "Elevated",
  4: "Max",
};

const CLAUDE_BUTTON_TOOLTIP_ENABLED = "Opens a new conversation in claude.ai with our default feedback prompt.  If you change it, you need to explicitly tell Claude to leave feedback in the editor, or it will respond to you in chat.  (We can't do this for you since it's treated as a prompt injection.)";
const CLAUDE_BUTTON_TOOLTIP_DISABLED = "Click \"Connect Claude to LW Docs\" below to enable this button.";

function getFeedbackQuery(postId: string, linkSharingKey: string | undefined, forumType: ForumTypeString) {
  const postUrl = postGetAbsoluteEditUrl(postId, forumType, linkSharingKey);
  return `I'm writing a post on LessWrong, at ${postUrl} and documentation for interacting with the site's API is at https://www.lesswrong.com/api/EDITOR_API_AND_GUIDELINES.md.`;
}

function AccordionSection({ title, defaultOpen = false, children, className, contentClassName }: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className={classNames(ACCORDION_SECTION_CLASSES, className)}>
      <div className={classNames(ACCORDION_HEADER_CLASSES, "type-comment")} onClick={() => setOpen(!open)}>
        {title}
        <ForumIcon
          icon="ChevronRight"
          className={classNames(
            "[--icon-size:14px] [transition:rotate_0.2s_ease,color_0.15s_ease]",
            open ? "rotate-90 text-grey-alpha/60" : "text-grey-alpha/35",
          )}
        />
      </div>
      {open && <div className={classNames("pb-3.5", contentClassName)}>{children}</div>}
    </div>
  );
}

function SidebarToggle({ field, label }: {
  field: TypedFieldApi<boolean | null | undefined>;
  label: string;
}) {
  return (
    <div className={TOGGLE_ROW_CLASSES} onClick={() => field.handleChange(!field.state.value)}>
      <span className={TOGGLE_LABEL_CLASSES}>{label}</span>
      <div className={classNames(TOGGLE_CLASSES, !!field.state.value ? "bg-primary-main" : "bg-grey-alpha/18")}>
        <div className={classNames(TOGGLE_HANDLE_CLASSES, !!field.state.value ? "left-4" : "left-0.5")} />
      </div>
    </div>
  );
}

function SharingPermissionSelect({ field, settingsKey, label, disabled }: {
  field: TypedFieldApi<SharingSettings | null | undefined>;
  settingsKey: keyof SharingSettings;
  label?: string;
  disabled?: boolean;
}) {
  const settings = field.state.value ?? defaultSharingSettings;
  return (
    <div className="flex items-center justify-between px-0 py-1">
      {label && <div className="text-[13px] text-grey-alpha/68">{label}</div>}
      <Select
        className={classNames(
          COMPACT_SELECT_CLASSES,
          "min-w-[90px] type-comment! [&_.MuiSelect-select]:py-0.5! [&_.MuiSelect-select]:pr-6! [&_.MuiSelect-select]:pl-1.5! [&_.MuiSelect-select]:font-sans [&_.MuiSelect-select]:text-[13px]",
        )}
        value={settings[settingsKey]}
        disabled={disabled}
        onChange={(e) => field.handleChange({
          ...settings,
          [settingsKey]: e.target.value as CollaborativeEditingAccessLevel,
        })}
      >
        <MenuItem value="none">None</MenuItem>
        <MenuItem value="read">Read</MenuItem>
        <MenuItem value="comment">Comment</MenuItem>
        <MenuItem value="edit">Edit</MenuItem>
      </Select>
    </div>
  );
}

function ShareWithClaudeButton({ form, postId, currentUser, canEditSharingSettings, panel, className }: {
  form: TypedReactFormApi<EditablePost & { title: string }, PostSubmitMeta>;
  postId: string;
  currentUser: UsersCurrent | null;
  canEditSharingSettings: boolean;
  panel: "sharing" | "publish";
  className?: string;
}) {
  const { forumType } = useForumType();
  const { captureEvent } = useTracking();
  const isConnected = !!currentUser?.claudeLinkedAt;
  const linkSharingKey = form.state.values.linkSharingKey ?? undefined;
  const claudeUrl = `https://www.claude.ai/new?q=${encodeURIComponent(getFeedbackQuery(postId, linkSharingKey, forumType))}`;
  const tooltip = isConnected ? CLAUDE_BUTTON_TOOLTIP_ENABLED : CLAUDE_BUTTON_TOOLTIP_DISABLED;

  const inner = (
    <LWTooltip className="flex! w-full items-center justify-center gap-1.5" title={tooltip}>
      <ForumIcon icon="OpenInNew" className="[--icon-size:15px]" />
      Claude
    </LWTooltip>
  );

  if (!isConnected) {
    return (
      <span className={classNames(
        "mt-4 mb-3.5 flex w-1/2 cursor-default items-center justify-center gap-1.5 rounded-[8px] border-none bg-grey-alpha/30 px-3 py-2 type-comment text-[13px] font-semibold text-always-white no-underline transition-all duration-150",
        // By default, links get opacity 0.5 in our codebase, but we want this to feel more like a button
        "hover:opacity-100",
        className,
      )}>
        {inner}
      </span>
    );
  }

  return (
    <a
      href={claudeUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={classNames(
        "mt-4 mb-3.5 flex w-1/2 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] border-none bg-share-with-claude px-3 py-2 type-comment text-[13px] font-semibold text-always-white no-underline transition-all duration-150 hover:bg-share-with-claude-hover hover:opacity-100",
        className,
      )}
      onClick={() => {
        captureEvent("shareWithClaudeClicked", { postId, panel });
        const settings = form.state.values.sharingSettings ?? defaultSharingSettings;
        if (canEditSharingSettings && settings.anyoneWithLinkCan === 'none') {
          form.setFieldValue('sharingSettings', {
            ...settings,
            anyoneWithLinkCan: "edit",
          });
        }
      }}
    >
      {inner}
    </a>
  );
}

function ClaudeConnectionStatus({ currentUser, postId }: { currentUser: UsersCurrent | null; postId: string }) {
  const { openDialog } = useDialog();
  const { captureEvent } = useTracking();
  const isConnected = !!currentUser?.claudeLinkedAt;

  if (isConnected) {
    return (
      <span className={classNames(CLAUDE_ONBOARDING_LINK_CLASSES, "type-comment")}>
        <ClaudeSparkIcon className="size-3" />
        Claude connected
      </span>
    );
  }

  return (
    <button
      type="button"
      className={classNames(CLAUDE_ONBOARDING_LINK_CLASSES, "type-comment")}
      onClick={() => {
        captureEvent("claudeOnboardingStarted", { postId });
        openDialog({
          name: "ClaudeOnboardingModal",
          contents: ({ onClose }) => <ClaudeOnboardingModal onClose={onClose} postId={postId} />,
        });
      }}
    >
      <ClaudeSparkIcon className="size-3 cursor-pointer hover:text-grey-alpha/80 [&_path]:fill-grey-alpha/40" />
      Connect Claude to LW Docs
    </button>
  );
}

function SharingPanel({ form, canShare, canEditSharingSettings, flash, currentUser }: {
  form: TypedReactFormApi<EditablePost & { title: string }, PostSubmitMeta>;
  canShare: boolean;
  canEditSharingSettings: boolean;
  flash: (message: string) => void;
  currentUser: UsersCurrent | null;
}) {
  const { forumType } = useForumType();
  const classes = useStyles(styles);

  const postId = form.state.values._id;
  const linkSharingKey = form.state.values.linkSharingKey ?? undefined;

  return (
    <div className={classNames("type-content-numerals", classes.sharingPanel)}>
      <div className="mb-0.5 flex flex-col gap-0.5">
        <div className="text-[12px] font-bold tracking-[0.07em] text-grey-alpha/58 uppercase">Sharing</div>
      </div>

      {canShare ? <>
        {/* Share link section */}
        <div>
          <form.Field name="sharingSettings">
            {(field) => {
              const settings = field.state.value ?? defaultSharingSettings;
              const linkEnabled = settings.anyoneWithLinkCan !== "none";

              if (!postId) {
                return (
                  <div className={DISABLED_MESSAGE_CLASSES}>
                  Save this post first to share a link
                </div>
                );
              }

              const shareWithClaudeButton = (
                <ShareWithClaudeButton form={form} postId={postId} currentUser={currentUser} canEditSharingSettings={canEditSharingSettings} panel="sharing" />
              );

              const shareLinkButton = (
                <button
                  type="button"
                  className={classNames(SHARE_LINK_BUTTON_CLASSES, "type-comment")}
                  onClick={() => {
                    field.handleChange({
                      ...settings,
                      anyoneWithLinkCan: "edit",
                    });
                    // Copy link after enabling
                    const url = postGetAbsoluteEditUrl(postId, forumType, linkSharingKey);
                    void navigator.clipboard.writeText(url)
                      .then(() => flash("Link sharing enabled & link copied"))
                      .catch(() => flash("Failed to copy link"));
                  }}
                >
                  <ForumIcon icon="Link" className="[--icon-size:15px]" />
                  Share link
                </button>
              );

              if (!linkEnabled && !canEditSharingSettings) {
                return <ClaudeConnectionStatus currentUser={currentUser} postId={postId} />;
              }

              if (!linkEnabled) {
                return <>
                  <div className={SHARE_LINK_BUTTON_CONTAINER_CLASSES}>{shareLinkButton}{shareWithClaudeButton}</div>
                  <ClaudeConnectionStatus currentUser={currentUser} postId={postId} />
                </>;
              }

              const copyLinkButton = (
                <CopyToClipboard
                  text={postGetAbsoluteEditUrl(postId, forumType, linkSharingKey)}
                  onCopy={() => flash("Link copied")}
                >
                  <button type="button" className={classNames(SHARE_LINK_BUTTON_CLASSES, "type-comment")}>
                    <ForumIcon icon="Link" className="[--icon-size:14px]" />
                    Copy link
                  </button>
                </CopyToClipboard>
              );

              return <>
                <div className={SHARE_LINK_BUTTON_CONTAINER_CLASSES}>{copyLinkButton}{shareWithClaudeButton}</div>
                <ClaudeConnectionStatus currentUser={currentUser} postId={postId} />
              </>;
            }}
          </form.Field>

          <form.Field name="sharingSettings">
            {(field) => (
              <SharingPermissionSelect field={field} settingsKey="anyoneWithLinkCan" label="Anyone with link can" disabled={!canEditSharingSettings} />
            )}
          </form.Field>
        </div>

        {/* Shared users section */}
        <div className="flex items-end justify-between gap-2 [&_.EditableUsersList-listEditor]:min-w-0">
          <form.Field name="shareWithUsers">
            {(field) => (
              <EditableUsersList
                value={field.state.value ?? []}
                setValue={(newUsers) => {
                  field.handleChange(newUsers);
                  if (form.state.values.sharingSettings == null) {
                    form.setFieldValue('sharingSettings', defaultSharingSettings);
                  }
                }}
                label="Add people by name"
              />
            )}
          </form.Field>

          <form.Field name="sharingSettings">
            {(field) => (
              <SharingPermissionSelect field={field} settingsKey="explicitlySharedUsersCan" disabled={!canEditSharingSettings} />
            )}
          </form.Field>
        </div>

        {!canEditSharingSettings && (
          <div className={DISABLED_MESSAGE_CLASSES}>
            Only the post's author can change sharing permissions
          </div>
        )}

        {/* Co-Authors */}
        <div className="mx-0 my-3.5 h-px bg-grey-alpha/10" />
        <div>
          <form.Field name="coauthorUserIds">
            {(field) => (
              <CoauthorsListEditor
                field={field}
                post={form.state.values}
                label="Add co-author"
              />
            )}
          </form.Field>
        </div>
      </> : (
        <div className={DISABLED_MESSAGE_CLASSES}>
          You need to be logged in to use sharing features
        </div>
      )}
    </div>
  );
}

const latestGoogleDocMetadataSidebarQuery = gql(`
  query latestGoogleDocMetadataSidebar($postId: String!) {
    latestGoogleDocMetadata(postId: $postId)
  }
`);

const importGoogleDocSidebarMutation = gql(`
  mutation ImportGoogleDocSidebar($fileUrl: String!, $postId: String) {
    ImportGoogleDoc(fileUrl: $fileUrl, postId: $postId) {
      ...PostsBase
    }
  }
`);

function GoogleDocImportSection({ postId }: { postId: string }) {
  const [googleDocUrl, setGoogleDocUrl] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { captureEvent } = useTracking();
  const { flash } = useMessages();
  const location = useLocation();
  const navigate = useNavigate();

  const { data: metadataData } = useQuery(
    latestGoogleDocMetadataSidebarQuery,
    {
      variables: { postId },
      context: { batchKey: "docImportInfo" },
    }
  );
  const previousDocId = metadataData?.latestGoogleDocMetadata?.id;

  useEffect(() => {
    if (previousDocId) {
      setGoogleDocUrl(googleDocIdToUrl(previousDocId));
    }
  }, [previousDocId]);

  const fileId = extractGoogleDocId(googleDocUrl);
  const canImport = !!fileId;

  const [importGoogleDocMutation, { loading: mutationLoading }] = useMutation(
    importGoogleDocSidebarMutation,
    {
      onCompleted: (data) => {
        setErrorMessage(null);
        const result = data?.ImportGoogleDoc;
        if (!result) return;

        const editPostUrl = postGetEditUrl(result._id, result.linkSharingKey ?? undefined);

        captureEvent("googleDocImportSubmitted", {
          success: true,
          fileUrl: googleDocUrl,
          postId: result._id,
        });

        if (location.url === editPostUrl) {
          window.location.reload();
        } else {
          void navigate(editPostUrl);
        }
      },
      onError: (error) => {
        captureEvent("googleDocImportSubmitted", {
          success: false,
          fileUrl: googleDocUrl,
          postId,
        });
        setErrorMessage(error.message);
        flash(error.message);
      },
    }
  );

  const handleImportClick = useCallback((event: React.FormEvent<HTMLFormElement>|React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    void (async () => {
      // Clear any live/local Yjs state before the import replaces the server copy.
      await disconnectCollaborationForPost(postId);
      void importGoogleDocMutation({
        variables: { fileUrl: googleDocUrl, postId },
      });
  })();
  }, [googleDocUrl, importGoogleDocMutation, postId]);

  return (
    <AccordionSection title="Import Google Doc">
      <div className="mb-2 text-[12px] leading-[1.4] text-grey-alpha/60">
        Paste a link to a publicly accessible Google Doc (sharing set to "Anyone with the link can view")
      </div>
      <form onSubmit={handleImportClick}>
        <input
          className="w-full rounded-[6px] bg-grey-alpha/4 p-2 type-comment text-[13px] text-normal outline-none placeholder:text-grey-alpha/35"
          type="url"
          placeholder="https://docs.google.com/document/d/..."
          value={googleDocUrl}
          onChange={(e) => setGoogleDocUrl(e.target.value)}
        />
        {errorMessage && <div className="mt-1 text-[12px] text-error-main">{errorMessage}</div>}
        <button
          type="button"
          className="mt-2 flex w-full cursor-pointer items-center justify-center rounded-[6px] border-none bg-primary-main px-3 py-[7px] type-comment text-[13px] font-semibold text-always-white transition-[background-color] duration-150 hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!canImport || mutationLoading}
          onClick={handleImportClick}
        >
          {mutationLoading ? <Loading className="-mt-2" /> : "Import"}
        </button>
      </form>
      <div className="mt-1.5 text-[11px] text-grey-alpha/45 italic">
        This will overwrite any unsaved changes, but you can still restore saved versions from "Version history"
      </div>
    </AccordionSection>
  );
}

const convertDocumentEditorTypeMutation = gql(`
  mutation ConvertDocumentEditorType($documentId: String!, $collectionName: ConvertibleCollectionName!, $fieldName: String!, $document: JSON!, $targetFormat: String!) {
    convertDocumentEditorType(documentId: $documentId, collectionName: $collectionName, fieldName: $fieldName, document: $document, targetFormat: $targetFormat)
  }
`);

function MarkdownEditorToggle({ form }: {
  form: TypedReactFormApi<EditablePost & { title: string }, PostSubmitMeta>;
}) {
  const contents = form.state.values.contents;
  const currentType = contents?.originalContents?.type;
  const isMarkdown = currentType === "markdown";
  const postId = form.state.values._id;

  const [convertEditorType, { loading }] = useMutation(convertDocumentEditorTypeMutation, {
    onCompleted: () => {
      // Reload to remount the editor with the new revision
      window.location.reload();
    },
  });

  const handleToggle = useCallback(async () => {
    if (loading || !postId || !contents?.originalContents) return;
    const targetFormat: EditorTypeString = isMarkdown ? "lexical" : "markdown";

    // Disconnect local Hocuspocus providers before converting, same as
    // PostVersionHistory does before restoring a revision. Prevents stale
    // local Yjs state from being re-synced after the server resets the document.
    await disconnectCollaborationForPost(postId);

    void convertEditorType({
      variables: {
        documentId: postId,
        collectionName: "Posts",
        fieldName: "contents",
        document: {
          type: contents.originalContents.type,
          value: contents.originalContents.data,
        },
        targetFormat,
      },
    });
  }, [loading, postId, contents, isMarkdown, convertEditorType]);

  return (
    <div className={TOGGLE_ROW_CLASSES} onClick={handleToggle}>
      <span className={TOGGLE_LABEL_CLASSES}>
        {loading ? "Converting…" : "Markdown editor"}
      </span>
      <div className={classNames(TOGGLE_CLASSES, isMarkdown ? "bg-primary-main" : "bg-grey-alpha/18")}>
        <div className={classNames(TOGGLE_HANDLE_CLASSES, isMarkdown ? "left-4" : "left-0.5")} />
      </div>
    </div>
  );
}

interface EditorSettingsSidebarProps {
  form: TypedReactFormApi<EditablePost & { title: string }, PostSubmitMeta>;
  initialData: EditablePost;
  formType: "new" | "edit";
  mode: "publish" | "settings" | "sharing";
  currentUser: UsersCurrent | null;
  isSaving?: boolean;
  onClose?: () => void;
  addOnSubmitCallbackCustom: AddOnSubmitCallback<PostsEditMutationFragment>;
  addOnSuccessCallbackCustom: AddOnSuccessCallback<PostsEditMutationFragment>;
  addOnSubmitCallbackModerationGuidelines: AddOnSubmitCallback<PostsEditMutationFragment>;
  addOnSuccessCallbackModerationGuidelines: AddOnSuccessCallback<PostsEditMutationFragment>;
  isMajorUpdate: boolean;
  setIsMajorUpdate: (isMajorUpdate: boolean) => void;
}

const EditorSettingsSidebar = ({
  form,
  initialData,
  formType,
  mode,
  currentUser,
  isSaving = false,
  onClose,
  addOnSubmitCallbackCustom,
  addOnSuccessCallbackCustom,
  addOnSubmitCallbackModerationGuidelines,
  addOnSuccessCallbackModerationGuidelines,
  isMajorUpdate,
  setIsMajorUpdate,
}: EditorSettingsSidebarProps) => {
  const { forumType } = useForumType();
  const classes = useStyles(styles);
  const { openDialog } = useDialog();
  const { flash } = useMessages();
  const { captureEvent } = useTracking();

  const isEvent = !!initialData.isEvent;
  const isDialogue = !!initialData.collabEditorDialogue;

  const isAdminOrMod = userIsAdminOrMod(currentUser);
  const canSeeHighlight = isAdminOrMod;
  const canSeeAdmin = isAdminOrMod;
  const canSeeAudio = userIsAdmin(currentUser) || userIsMemberOf(currentUser, "podcasters");
  const canSeeTags = !initialData.isEvent && !initialData.collabEditorDialogue;
  const canSeeSocialPreview = !initialData.collabEditorDialogue;
  const canShare = userCanUseSharing(currentUser);
  const canEditSharingSettings = formType === "new" || userCanEditPostSharingSettings(currentUser, { userId: initialData.userId ?? null });
  const contentType = initialData.contents?.originalContents?.type;
  const postId = initialData._id;
  const canSeeMarkdownToggle = contentType === "markdown"
    || (contentType === "lexical" && userUseMarkdownPostEditor(currentUser));

  const openVersionHistory = useCallback(() => {
    if (!postId) {
      return;
    }

    captureEvent("versionHistoryButtonClicked", { postId });
    openDialog({
      name: "PostVersionHistory",
      contents: ({ onClose }) => (
        <PostVersionHistoryDialog
          onClose={onClose}
          post={{
            ...initialData,
            userId: initialData.userId ?? null,
          }}
          postId={postId}
        />
      ),
    });
  }, [captureEvent, initialData, openDialog, postId]);

  const publishClaudeButton = postId ? (
    <ShareWithClaudeButton form={form} postId={postId} currentUser={currentUser} canEditSharingSettings={canEditSharingSettings} panel="publish" className="my-0! box-border h-9 w-auto flex-1 rounded-[6px]! px-3 py-[7px]" />
  ) : undefined;

  const content = (
    <div className="EditorSettingsSidebar-root fixed top-(--editor-right-rail-top) right-[86px] z-1 h-max max-h-(--editor-right-rail-height) w-[300px] scrollbar-none overflow-y-auto bg-panel-default pr-0.5 pl-1.5 transition-[top,height] duration-200 ease-in-out max-md:hidden [&::-webkit-scrollbar]:w-0">
      {mode === "publish" && <>
        <div className={classes.submitArea}>
          <form.Subscribe selector={(s) => ({ canSubmit: s.canSubmit, isSubmitting: s.isSubmitting, draft: s.values.draft })}>
            {({ canSubmit, isSubmitting, draft }) => {
              const draftLabel = (isSubmitting && draft) ? "Saving…" : (!draft ? "Move to Drafts" : "Save Draft");
              const submitLabel = (isSubmitting && !draft) ? "Publishing…" : (draft ? "Publish" : "Publish Changes");
              const disabled = !canSubmit || isSubmitting || isSaving;

              return isDialogue
                ? <DialogueSubmit
                    formApi={form}
                    disabled={disabled}
                    submitLabel={submitLabel}
                    saveDraftLabel={draftLabel}
                  />
                : <>
                    <div className="w-full">
                      <PostSubmit
                        formApi={form}
                        disabled={disabled}
                        submitLabel={submitLabel}
                        saveDraftLabel={draftLabel}
                        feedbackLabel="Get Feedback"
                        claudeButton={publishClaudeButton}
                      />
                    </div>
                    {postId && <ClaudeConnectionStatus currentUser={currentUser} postId={postId} />}
                    {!isEvent && <div className="mt-1.5 border-t border-grey-alpha/10 pt-2">
                      <form.Field name="submitToFrontpage">
                        {(field) => <SubmitToFrontpageCheckbox field={field} />}
                      </form.Field>
                    </div>}
                  </>
            }}
          </form.Subscribe>
        </div>

        {canSeeSocialPreview && (
          <div className={classes.socialPreviewCard}>
            <div className="EditorSettingsSidebar-socialPreviewCardTitle mb-2.5 text-[12px] font-bold tracking-[0.07em] text-grey-alpha/58 uppercase">Social Preview</div>
            <form.Field name="socialPreview">
              {(field) => (
                <form.Subscribe selector={(state) => state.values.contents?.originalContents}>
                  {() => (
                    <SocialPreviewUpload field={field} post={form.state.values} />
                  )}
                </form.Subscribe>
              )}
            </form.Field>
          </div>
        )}
      </>}

      {mode === "sharing" && (
        <SharingPanel
          form={form}
          canShare={canShare}
          canEditSharingSettings={canEditSharingSettings}
          flash={flash}
          currentUser={currentUser}
        />
      )}

      {mode === "settings" && <div className={classNames("type-content-numerals", classes.panel)}>
        {canSeeTags && (
          <AccordionSection title="Wikitags" defaultOpen contentClassName="min-h-[106px]">
            <form.Field name="tagRelevance">
              {() => (
                <FooterTagList
                  post={getFooterTagListPostInfo(initialData)}
                  hideScore
                  hidePostTypeTag
                  showCoreTags
                  link={false}
                />
              )}
            </form.Field>
          </AccordionSection>
        )}

        {hasGoogleDocImportSetting.get(forumType) && (
          <GoogleDocImportSection postId={initialData._id} />
        )}

        {canSeeMarkdownToggle && (
          <div className={ACCORDION_SECTION_CLASSES}>
            <MarkdownEditorToggle form={form} />
          </div>
        )}

        {userIsMemberOf(currentUser, "alignmentForum") && (
          <div className={ACCORDION_SECTION_CLASSES}>
            <form.Field name="af">
              {(field) => (
                <div className={TOGGLE_ROW_CLASSES} onClick={() => field.handleChange(!field.state.value)}>
                  <span className={TOGGLE_LABEL_CLASSES}>Alignment Forum Post</span>
                  <ToggleSwitch value={!!field.state.value} smallVersion />
                </div>
              )}
            </form.Field>
          </div>
        )}

        {canSeeHighlight && (
          <AccordionSection title="Custom Highlight">
            <p className="text-[12px] text-grey-alpha/68"><em>Admin only. Changes the post hover text.</em></p>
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
          </AccordionSection>
        )}

        <div className={ACCORDION_SECTION_CLASSES}>
          <button
            type="button"
            className={classNames(
              ACCORDION_HEADER_CLASSES,
              "w-full border-none bg-transparent text-left type-comment [font-family:inherit]",
            )}
            onClick={openVersionHistory}
          >
            Version History
          </button>
        </div>

        {formType === "edit" && (
          <form.Subscribe selector={(s) => s.values.draft}>
            {(draft) => !draft && (
              <AccordionSection title="Advanced">
                <div className={TOGGLE_ROW_CLASSES} onClick={() => setIsMajorUpdate(!isMajorUpdate)}>
                  <span className={TOGGLE_LABEL_CLASSES}>Publish as major update</span>
                  <ToggleSwitch value={isMajorUpdate} smallVersion />
                </div>
                <p className="text-[12px] text-grey-alpha/68">
                  <em>When you next publish changes, existing comments will be marked as responses to the previous version of the post.</em>
                </p>
              </AccordionSection>
            )}
          </form.Subscribe>
        )}

        <AccordionSection title="Moderation">
        {!isDialogue && (
          <div className="my-1.5">
            <form.Field name="moderationStyle">
              {(field) => (
                <div className="flex items-center justify-between gap-2">
                  <div className="shrink-0 text-[13px] text-grey-alpha/68">Style</div>
                  <Select
                    className={classNames(COMPACT_SELECT_CLASSES, classes.moderationStyleSelect, "type-comment!")}
                    value={field.state.value ?? ""}
                    onChange={(e) => field.handleChange(e.target.value as string)}
                    displayEmpty
                  >
                    {MODERATION_GUIDELINES_OPTIONS.map((opt) => (
                      <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                    ))}
                  </Select>
                </div>
              )}
            </form.Field>
          </div>
        )}

        <div className="form-component-EditorFormComponent my-1.5">
          <form.Field name="moderationGuidelines">
            {(field) => (
              <EditorFormComponent
                field={field}
                name="moderationGuidelines"
                formType={formType}
                document={form.state.values}
                addOnSubmitCallback={addOnSubmitCallbackModerationGuidelines}
                addOnSuccessCallback={addOnSuccessCallbackModerationGuidelines}
                hintText="Add your own moderation guidelines..."
                fieldName="moderationGuidelines"
                collectionName="Posts"
                commentEditor={true}
                commentStyles={true}
                hideControls={true}
              />
            )}
          </form.Field>
        </div>

        {!isDialogue && (
          <div className="my-1.5">
            <form.Field name="ignoreRateLimits">
              {(field) => (
                <LWTooltip title="Allow rate-limited users to comment freely on this post" placement="left-start" inlineBlock={false}>
                  <SidebarToggle field={field} label="Ignore rate limits" />
                </LWTooltip>
              )}
            </form.Field>
          </div>
        )}

        {userCanCommentLock(currentUser, { ...form.state.values, userId: form.state.values.userId ?? null }) && (
          <div className="my-1.5">
            <form.Field name="commentsLocked">
              {(field) => (
                <SidebarToggle field={field} label="Lock comments" />
              )}
            </form.Field>
          </div>
        )}

        {userCanCommentLock(currentUser, { ...form.state.values, userId: form.state.values.userId ?? null }) && (
          <div className="my-1.5">
            <form.Field name="commentsLockedToAccountsCreatedAfter">
              {(field) => (
                <FormComponentDatePicker field={field} label="Lock comments from accounts created after" />
              )}
            </form.Field>
          </div>
        )}

        {userIsAdmin(currentUser) && (
          <div className="my-1.5">
            <form.Field name="hideFrontpageComments">
              {(field) => (
                <SidebarToggle field={field} label="Hide frontpage comments" />
              )}
            </form.Field>
          </div>
        )}
        </AccordionSection>

        {canSeeAdmin && <AccordionSection title="Admin Controls">
          <div className="my-1.5">
            <form.Field name="sticky">
              {(field) => <SidebarToggle field={field} label="Sticky" />}
            </form.Field>
          </div>

          {userIsAdmin(currentUser) && (
            <div className="my-1.5">
              <form.Field name="metaSticky">
                {(field) => <SidebarToggle field={field} label="Sticky (Meta)" />}
              </form.Field>
            </div>
          )}

          {(userIsAdmin(currentUser) || userIsMemberOf(currentUser, "alignmentForumAdmins")) && <div className="my-1.5">
              <form.Field name="afSticky">
                {(field) => <SidebarToggle field={field} label="Sticky (Alignment)" />}
              </form.Field>
            </div>}

          <div className={classNames(SELECT_FIELD_WRAPPER_CLASSES, "my-1.5")}>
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

          <div className="my-1.5">
            <form.Field name="unlisted">
              {(field) => <SidebarToggle field={field} label="Make only accessible via link" />}
            </form.Field>
          </div>

          {userIsAdmin(currentUser) && (
            <div className="my-1.5">
              <form.Field name="legacy">
                {(field) => <SidebarToggle field={field} label="Legacy" />}
              </form.Field>
            </div>
          )}

          <div className="my-1.5">
            <form.Field name="disableRecommendation">
              {(field) => <SidebarToggle field={field} label="Exclude from Recommendations" />}
            </form.Field>
          </div>

          {userIsAdmin(currentUser) && (
            <div className="my-1.5">
              <form.Field name="forceAllowType3Audio">
                {(field) => <SidebarToggle field={field} label="Force allow type3 audio" />}
              </form.Field>
            </div>
          )}

          <div className="my-1.5">
            <form.Field name="defaultRecommendation">
              {(field) => <SidebarToggle field={field} label="Include in default recommendations" />}
            </form.Field>
          </div>

          {userIsAdmin(currentUser) && (
            <div className="my-1.5">
              <form.Field name="slug">
                {(field) => <MuiTextField field={field} label="Slug" updateOnBlur />}
              </form.Field>
            </div>
          )}

          {userIsAdmin(currentUser) && (
            <div className="my-1.5">
              <form.Field name="postedAt">
                {(field) => <FormComponentDatePicker field={field} label="Posted at" />}
              </form.Field>
            </div>
          )}

          <div className={classNames(SELECT_FIELD_WRAPPER_CLASSES, "my-1.5")}>
            <form.Field name="status">
              {(field) => <FormComponentSelect field={field} options={postStatusLabels} label="Status" />}
            </form.Field>
          </div>

          {userIsAdmin(currentUser) && (
            <div className="my-1.5">
              <form.Field name="userId">
                {(field) => (
                  <LWTooltip title="The user id of the author" placement="left-start" inlineBlock={false}>
                    <MuiTextField field={field} label="User ID" updateOnBlur />
                  </LWTooltip>
                )}
              </form.Field>
            </div>
          )}

          <div className="my-1.5">
            <form.Field name="authorIsUnreviewed">
              {(field) => <SidebarToggle field={field} label="Author is unreviewed" />}
            </form.Field>
          </div>

          {userIsAdmin(currentUser) && (
            <div className="my-1.5">
              <form.Field name="readTimeMinutesOverride">
                {(field) => (
                  <LWTooltip title="By default, this is calculated from the word count. Enter a value to override." placement="left-start" inlineBlock={false}>
                    <MuiTextField field={field} label="Read time (minutes)" updateOnBlur />
                  </LWTooltip>
                )}
              </form.Field>
            </div>
          )}

          {userIsAdmin(currentUser) && (
            <div className="my-1.5">
              <form.Field name="canonicalSource">
                {(field) => <MuiTextField field={field} label="Canonical source" updateOnBlur />}
              </form.Field>
            </div>
          )}

          {userIsAdmin(currentUser) && <div className="my-1.5">
              <form.Field name="manifoldReviewMarketId">
                {(field) => <MuiTextField field={field} label="Manifold review market ID" updateOnBlur />}
              </form.Field>
            </div>}

          <div className="my-1.5">
            <form.Field name="noIndex">
              {(field) => <SidebarToggle field={field} label="No index" />}
            </form.Field>
          </div>

          <div className="my-1.5">
            <form.Field name="onlyVisibleToLoggedIn">
              {(field) => <SidebarToggle field={field} label="Hide from logged-out users" />}
            </form.Field>
          </div>

          <div className="my-1.5">
            <form.Field name="onlyVisibleToEstablishedAccounts">
              {(field) => <SidebarToggle field={field} label="Hide from logged-out & new accounts" />}
            </form.Field>
          </div>

          <div className="my-1.5">
            <form.Field name="hideFromRecentDiscussions">
              {(field) => <SidebarToggle field={field} label="Hide from recent discussions" />}
            </form.Field>
          </div>

          <div className={classNames(SELECT_FIELD_WRAPPER_CLASSES, "my-1.5")}>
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

          {userIsAdmin(currentUser) && (
            <div className="my-1.5">
              <form.Field name="feedId">
                {(field) => <MuiTextField field={field} label="Feed ID" updateOnBlur />}
              </form.Field>
            </div>
          )}

          {userIsAdmin(currentUser) && (
            <div className="my-1.5">
              <form.Field name="feedLink">
                {(field) => <MuiTextField field={field} label="Feed link" updateOnBlur />}
              </form.Field>
            </div>
          )}

          {userIsAdmin(currentUser) && (
            <div className="my-1.5">
              <form.Field name="curatedDate">
                {(field) => <FormComponentDatePicker field={field} label="Curated date" />}
              </form.Field>
            </div>
          )}

          <div className="my-1.5">
            <form.Field name="metaDate">
              {(field) => <FormComponentDatePicker field={field} label="Meta date" />}
            </form.Field>
          </div>

          {userIsAdmin(currentUser) && (
            <div className="my-1.5">
              <form.Field name="reviewForCuratedUserId">
                {(field) => <MuiTextField field={field} label="Curated Review UserId" updateOnBlur />}
              </form.Field>
            </div>
          )}

          {userIsAdmin(currentUser) && (
            <div className="my-1.5">
              <form.Field name="commentSortOrder">
                {(field) => <MuiTextField field={field} label="Comment sort order" updateOnBlur />}
              </form.Field>
            </div>
          )}

          {userIsAdmin(currentUser) && (
            <div className="my-1.5">
              <form.Field name="hideAuthor">
                {(field) => <SidebarToggle field={field} label="Hide author" />}
              </form.Field>
            </div>
          )}
          </AccordionSection>}

        {canSeeAudio && (
          <AccordionSection title="Audio">
          <div className="my-1.5">
            <form.Field name="podcastEpisodeId">
              {(field) => (
                <PodcastEpisodeInput field={field} document={form.state.values} />
              )}
            </form.Field>
          </div>
          </AccordionSection>
        )}
      </div>
      }

      {mode === "settings" && <Link to={tagGetUrl({ slug: "guide-to-the-lesswrong-editor" })} className="flex items-center gap-1.5 px-0.5 py-3.5 text-[13px] text-grey-alpha/45 transition-[color] duration-150 hover:text-grey-alpha/75">
        <ForumIcon icon="QuestionMarkCircle" className="[--icon-size:16px]" />
        Editor Guide
      </Link>}
    </div>
  );

  if (onClose) {
    return (
      <ClickAwayListener
        onClickAway={onClose}
        ignoreClasses=".editor-sidebar-toggle, .MuiPopover-root, .ck-body-wrapper, .ck-balloon-panel"
      >
        {content}
      </ClickAwayListener>
    );
  }

  return content;
};

export default EditorSettingsSidebar;
