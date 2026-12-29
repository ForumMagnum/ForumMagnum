import { EditablePost, PostSubmitMeta, canUserEditPostMetadata, detectLinkpost, userCanListenToDraftNarration } from "@/lib/collections/posts/helpers";
import { userGetProfileUrl } from "@/lib/collections/users/helpers";
import { Link } from "@/lib/reactRouterWrapper";
import { getDefaultEditorPlaceholder } from '@/lib/editor/defaultEditorPlaceholder';
import { useForm } from "@tanstack/react-form";
import classNames from "classnames";
import React, { useMemo, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { createPortal } from "react-dom";
import { useCurrentUser } from "../common/withUser";
import { EditTitle } from "../editor/EditTitle";
import { SelectLocalgroup } from "../form-components/SelectLocalgroup";
import { defineStyles, useStyles } from "../hooks/useStyles";
import { useDebouncedFalse } from "../hooks/useDebouncedFalse";
import { getUpdatedFieldValues } from "@/components/tanstack-form-components/helpers";
import { LegacyFormGroupLayout } from "@/components/tanstack-form-components/LegacyFormGroupLayout";
import { EditorFormComponent, useEditorFormCallbacks } from "../editor/EditorFormComponent";
import { LocationFormComponent } from "@/components/form-components/LocationFormComponent";
import { MuiTextField } from "@/components/form-components/MuiTextField";
import { MultiSelectButtons } from "@/components/form-components/MultiSelectButtons";
import { FormComponentDatePicker } from "../form-components/FormComponentDateTime";
import { submitButtonStyles } from "@/components/tanstack-form-components/TanStackSubmit";
import { useFormErrors } from "@/components/tanstack-form-components/BaseAppForm";
import LWTooltip from "../common/LWTooltip";
import Error404 from "../common/Error404";
import FormComponentCheckbox from "../form-components/FormComponentCheckbox";
import ForumIcon from "../common/ForumIcon";
import { useMutation } from "@apollo/client/react";
import EditorSettingsSidebar from "./EditorSettingsSidebar";
import MobileEditorBottomBar from "./MobileEditorBottomBar";
import UnanchoredCommentsBadge from "./UnanchoredCommentsBadge";
import { useIsAboveBreakpoint } from "../hooks/useScreenWidth";
import { localGroupTypeFormOptions } from "@/lib/collections/localgroups/groupTypes";
import { isClient } from "@/lib/executionEnvironment";
import FormatDate from "../common/FormatDate";
import UsersSearchAutoComplete from "../search/UsersSearchAutoComplete";
import UsersNameWrapper from "../users/UsersNameWrapper";
import ErrorBoundary from "../common/ErrorBoundary";
import { InlineCommentsPanelContext, EditorUserModeContext } from "../common/sharedContexts";
import { useAutoSavePostFields } from "./useAutoSavePostFields";
import { getDefaultEditorUserMode, getAvailableEditorModes, editorModeLabels, editorModeIcons, type EditorUserModeType } from "../editor/lexicalPlugins/suggestions/EditorUserMode";
import { useEventListener } from "../hooks/useEventListener";
import { accessLevelCan, type CollaborativeEditingAccessLevel } from "@/lib/collections/posts/collabEditingPermissions";
import { LW_POST_TITLE_FONT_SIZE } from "../posts/PostsPage/PostsPageTitle";
import CollabEditorPermissionsNotices from "../editor/CollabEditorPermissionsNotices";
import { gql } from "@/lib/generated/gql-codegen";
import type { EditorTypeString } from "../editor/Editor";
import { breakpoints } from "@/lib/breakpoints";
import { useMessages } from "../common/withMessages";
import ContentStyles from "../common/ContentStyles";
import { ContentItemBody } from "../contents/ContentItemBody";
import { useForumType } from "../hooks/useForumType";
import { getDraftEditorContainerId } from "../narration/narrationPosition";

const DraftNarrationPlayer = dynamic(() => import("../narration/DraftNarrationPlayer"), { loading: () => null });

const PostsEditMutationFragmentUpdateMutation = gql(`
  mutation updatePostPostForm($selector: SelectorInput!, $data: UpdatePostDataInput!) {
    updatePost(selector: $selector, data: $data) {
      data {
        ...PostsEditMutationFragment
      }
      crosspostUpdateWarning
    }
  }
`);

const PostsEditMutationFragmentMutation = gql(`
  mutation createPostPostForm($data: CreatePostDataInput!) {
    createPost(data: $data) {
      data {
        ...PostsEditMutationFragment
      }
    }
  }
`);

const ICON_BUTTON_SIZE = 34;

const formStyles = defineStyles('PostForm', (theme: ThemeType) => ({
  fieldWrapper: {
    marginTop: 16,
    marginBottom: 16,
  },
  formSubmit: {
    display: "flex",
    flexWrap: "wrap",
    marginTop: 20,
  },
  submitButton: submitButtonStyles(theme),
  topRightControls: {
    position: "fixed",
    top: "var(--editor-right-rail-top)",
    right: 20,
    zIndex: theme.zIndexes.hideTableOfContentsButton + 2,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 10,
    transition: "top 0.2s ease-in-out",
    [breakpoints.down("sm")]: {
      display: "none",
    },
  },
  iconButton: {
    width: ICON_BUTTON_SIZE,
    height: ICON_BUTTON_SIZE,
    borderRadius: 999,
    border: theme.palette.greyBorder("1px", 0.16),
    background: theme.palette.panelBackground.default,
    color: theme.palette.greyAlpha(0.75),
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    transition: "background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease",
    "&:hover": {
      color: theme.palette.greyAlpha(0.96),
      borderColor: theme.palette.greyAlpha(0.25),
      background: theme.palette.background.pageActiveAreaBackground,
    },
    "&:disabled": {
      cursor: "not-allowed",
      opacity: 0.45,
    },
  },
  iconButtonActive: {
    color: theme.palette.greyAlpha(0.98),
    borderColor: theme.palette.greyAlpha(0.34),
    background: theme.palette.background.pageActiveAreaBackground,
    boxShadow: `0 0 0 1px ${theme.palette.greyAlpha(0.08)} inset`,
  },
  commentsButton: {
    // Positioning context for UnanchoredCommentsBadge
    position: "relative",
  },
  iconButtonDisconnected: {
    borderColor: theme.palette.warning.main,
    color: theme.palette.warning.main,
  },
  editorModeSelector: {
    position: 'relative',
    width: ICON_BUTTON_SIZE,
    height: ICON_BUTTON_SIZE,
  },
  editorModeSelectorInner: {
    position: 'absolute',
    right: 0,
    top: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: ICON_BUTTON_SIZE,
    borderRadius: 999,
    background: theme.palette.panelBackground.default,
    boxShadow: `inset 0 0 0 1px ${theme.palette.greyAlpha(0.16)}`,
    overflow: 'hidden',
    maxWidth: ICON_BUTTON_SIZE,
    transition: 'max-width 0.25s ease, box-shadow 0.15s ease',
    '&:hover': {
      maxWidth: ICON_BUTTON_SIZE * 3,
      boxShadow: `inset 0 0 0 1px ${theme.palette.greyAlpha(0.25)}`,
    },
  },
  editorModeOption: {
    width: ICON_BUTTON_SIZE,
    height: ICON_BUTTON_SIZE,
    minWidth: ICON_BUTTON_SIZE,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    background: 'none',
    border: 'none',
    borderRadius: 999,
    padding: 0,
    color: theme.palette.greyAlpha(0.45),
    transition: 'color 0.15s ease, background-color 0.15s ease',
    '&:hover': {
      color: theme.palette.greyAlpha(0.96),
      background: theme.palette.greyAlpha(0.08),
    },
  },
  editorModeOptionActive: {
    color: theme.palette.primary.main,
    '&:hover': {
      color: theme.palette.primary.dark,
    },
  },
  editorModeActiveOverlay: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: ICON_BUTTON_SIZE,
    height: ICON_BUTTON_SIZE,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    color: theme.palette.greyAlpha(0.75),
    background: theme.palette.panelBackground.default,
    transition: 'opacity 0.15s ease',
    '$editorModeSelectorInner:hover &': {
      opacity: 0,
      pointerEvents: 'none',
    },
  },
  publishIconButton: {
    background: theme.palette.buttons.alwaysPrimary,
    border: "none",
    color: theme.palette.text.alwaysWhite,
    "&:hover": {
      background: theme.palette.primary.dark,
      color: theme.palette.text.alwaysWhite,
    },
  },
  publishIconButtonActive: {
    background: theme.palette.primary.dark,
    boxShadow: `0 0 0 1px ${theme.palette.primary.main}`,
  },
  icon: {
    width: 16,
    height: 16,
  },
  // Metadata row below title — matches LWPostsPageHeader.authorAndSecondaryInfo exactly
  metadataRow: {
    display: "flex",
    alignItems: "baseline",
    columnGap: 20,
    ...theme.typography.commentStyle,
    fontSize: 16,
    flexWrap: "wrap",
    color: theme.palette.text.dim3,
    marginTop: 12,
    marginBottom: 96,
  },
  metaAuthorInfo: {
    color: theme.palette.text.primary,
  },
  metaAuthorName: {
    fontWeight: 600,
  },
  metaCoauthorName: {
    fontWeight: 600,
  },
  metaCoauthorRemove: {
    cursor: "pointer",
    marginLeft: 3,
    opacity: 0.35,
    "&:hover": {
      opacity: 0.7,
    },
  },
  addCoauthorButton: {
    ...theme.typography.commentStyle,
    display: "inline",
    background: "none",
    border: "none",
    padding: "0 2px",
    margin: 0,
    marginLeft: 2,
    cursor: "pointer",
    color: theme.palette.text.dim3,
    opacity: 0.4,
    fontSize: "1.1em",
    lineHeight: 1,
    verticalAlign: "baseline",
    "&:hover": {
      opacity: 0.85,
    },
  },
  metaDate: {
    cursor: "default",
  },
  disconnectedIndicator: {
    color: theme.palette.warning.main,
  },
  disconnectedIcon: {
    width: 14,
    height: 14,
    marginBottom: -2,
  },
  // Linkpost toggle styled as inline text link, matching metadata row aesthetic
  linkpostToggle: {
    ...theme.typography.commentStyle,
    display: "inline",
    background: "none",
    border: "none",
    padding: 0,
    margin: 0,
    cursor: "pointer",
    color: theme.palette.text.dim3,
    opacity: 0.5,
    fontSize: "inherit",
    lineHeight: "inherit",
    "&:hover": {
      opacity: 1,
    },
  },
  linkpostToggleActive: {
    opacity: 1,
    color: "inherit",
    "&:hover": {
      opacity: 0.75,
    },
  },
  // Inline linkpost URL input — sits inside the metadata row as a flex item
  linkpostInputWrapper: {
    display: "inline-flex",
    alignItems: "baseline",
    gap: 4,
  },
  linkpostInput: {
    ...theme.typography.commentStyle,
    fontSize: "inherit",
    width: 200,
    border: "none",
    borderBottom: theme.palette.greyBorder("1px", 0.3),
    padding: "0 2px 1px",
    color: theme.palette.text.normal,
    background: "transparent",
    outline: "none",
    "&:focus": {
      borderBottomColor: theme.palette.greyAlpha(0.6),
    },
    "&::placeholder": {
      color: theme.palette.text.dim3,
      opacity: 0.6,
    },
  },
  linkpostConfirmButton: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    background: "none",
    border: "none",
    padding: 0,
    margin: 0,
    marginLeft: 2,
    cursor: "pointer",
    color: theme.palette.text.dim3,
    opacity: 0.5,
    "&:hover": {
      opacity: 1,
    },
  },
  linkpostConfirmIcon: {
    width: 14,
    height: 14,
  },
  // Inline linkpost display (after URL is set) — matches live post page style
  linkpostDisplay: {
    display: "inline",
  },
  linkpostLink: {
    color: "inherit",
    textDecoration: "none",
    "&:hover": {
      textDecoration: "underline",
    },
  },
  linkpostEditIcon: {
    ...theme.typography.commentStyle,
    display: "inline",
    background: "none",
    border: "none",
    padding: 0,
    margin: 0,
    marginLeft: 6,
    cursor: "pointer",
    color: theme.palette.text.dim3,
    opacity: 0.35,
    fontSize: 12,
    verticalAlign: "baseline",
    "&:hover": {
      opacity: 0.7,
    },
  },
  coauthorSearchRow: {
    marginTop: -28,
    marginBottom: 24,
    maxWidth: 300,
    ...theme.typography.commentStyle,
    "& .UsersSearchInput-input": {
      ...theme.typography.commentStyle,
      fontSize: 13,
      "& .MuiSvgIcon-root": {
        fontSize: 18,
        color: theme.palette.greyAlpha(0.35),
      },
    },
    "& .MuiInputBase-input": {
      ...theme.typography.commentStyle,
      fontSize: 13,
    },
  },
  // Override EditTitle margins to match LWPostsPageHeader layout:
  // LWPostsPageHeader uses paddingTop: 110 on its wrapper; we replicate
  // by keeping marginTop on EditTitle and zeroing out marginBottom
  // (the metadata row provides spacing below instead).
  titleWithMetadata: {
    "& .EditTitle-root": {
      marginBottom: 0,
    },
  },
  readOnlyTitle: {
    ...theme.typography.display3,
    ...theme.typography.headerStyle,
    fontSize: LW_POST_TITLE_FONT_SIZE,
    lineHeight: '1.1',
    textWrap: 'balance',
    marginTop: 110,
    marginBottom: 0,
  },
  mobileBottomPadding: {
    [breakpoints.down("md")]: {
      paddingBottom: 72,
    },
  },
  '@global': {
    ':root': {
      '--editor-right-rail-top': '20px',
      '--editor-right-rail-height': 'calc(100vh - 28px)',
    },
    'body:has(.headroom--pinned), body:has(.headroom--unfixed)': {
      '--editor-right-rail-top': 'calc(var(--header-height, 56px) + 20px)',
      '--editor-right-rail-height': 'calc(100vh - var(--header-height, 56px) - 28px)',
    },
  },
}));

const ON_SUBMIT_META: PostSubmitMeta = {};

const SyncTitleToParent = ({ title, onTitleChange }: {
  title: string;
  onTitleChange: (title: string) => void;
}) => {
  React.useEffect(() => {
    onTitleChange(title);
  }, [title, onTitleChange]);
  return null;
};


const PostForm = ({
  initialData,
  onSuccess,
  onTitleChange,
}: {
  initialData: EditablePost;
  onSuccess: (doc: PostsEditMutationFragment, options?: { submitOptions: PostSubmitMeta }) => void;
  onTitleChange?: (title: string) => void;
}) => {
  const classes = useStyles(formStyles);
  const currentUser = useCurrentUser();
  const [editorType, setEditorType] = useState<string | undefined>(initialData.contents?.originalContents.type);
  const isAboveMobile = useIsAboveBreakpoint("md", false);
  const [sidebarPanel, setSidebarPanel] = useState<"publish" | "settings" | "sharing" | null>(null);
  const [showComments, setShowComments] = useState(false);
  const [commentCount, setCommentCount] = useState(0);
  const [unanchoredCommentCount, setUnanchoredCommentCount] = useState(0);
  const [showCoauthorSearch, setShowCoauthorSearch] = useState(false);
  const [editingLinkpostUrl, setEditingLinkpostUrl] = useState(false);
  const [linkpostUrlBeforeEdit, setLinkpostUrlBeforeEdit] = useState("");
  const [isMajorUpdate, setIsMajorUpdate] = useState(false);
  const { forumType } = useForumType();
  const [showNarration, setShowNarration] = useState(false);
  const [narratedDraft, setNarratedDraft] = useState<{ version: number, text: string|null }>({ version: 0, text: null });

  const accessLevel = (initialData.myEditorAccess ?? "edit") as CollaborativeEditingAccessLevel;
  const canEdit = accessLevelCan(accessLevel, "edit") || !!currentUser?.isAdmin;
  const canComment = accessLevelCan(accessLevel, "comment") || !!currentUser?.isAdmin;
  const canEditMetadata = canUserEditPostMetadata(currentUser, {
    ...initialData,
    userId: initialData.userId ?? null,
  });
  // Markdown saves through the post form, so collaborative editor access alone can't save edits.
  const markdownPreview = !canEditMetadata && initialData.contents?.originalContents.type === "markdown"
    ? initialData.contents
    : null;
  const [userMode, setUserMode] = useState<EditorUserModeType>(() => getDefaultEditorUserMode(canEdit, canComment));
  const [isBrowserOnline, setIsBrowserOnline] = useState(() => typeof navigator !== 'undefined' ? navigator.onLine : true);
  // Debounce the "disconnected" state so that the initial WS connection
  // handshake (disconnected → connecting → connected) and brief reconnection
  // blips don't flash the warning style. Transitions to "connected" are instant.
  const [isWsConnected, setIsWsConnected] = useDebouncedFalse(true, 2000);
  const isConnected = isBrowserOnline && isWsConnected;

  useEventListener('online', () => setIsBrowserOnline(true));
  useEventListener('offline', () => setIsBrowserOnline(false));

  const editorUserModeContext = useMemo(() => ({
    userMode,
    setUserMode,
    canEdit,
    canComment,
    isConnected,
    setIsWsConnected,
  }), [userMode, setUserMode, canEdit, canComment, isConnected, setIsWsConnected]);

  const availableModes = getAvailableEditorModes(canEdit, canComment);

  // TODO: maybe this is just an edit form?
  const formType = initialData ? 'edit' : 'new';

  const {
    onSubmitCallback,
    onSuccessCallback,
    addOnSubmitCallback,
    addOnSuccessCallback
  } = useEditorFormCallbacks<PostsEditMutationFragment>();

  const {
    onSubmitCallback: onSubmitCallbackCustomHighlight,
    onSuccessCallback: onSuccessCallbackCustomHighlight,
    addOnSubmitCallback: addOnSubmitCallbackCustomHighlight,
    addOnSuccessCallback: addOnSuccessCallbackCustomHighlight
  } = useEditorFormCallbacks<PostsEditMutationFragment>();

  const {
    onSubmitCallback: onSubmitCallbackModerationGuidelines,
    onSuccessCallback: onSuccessCallbackModerationGuidelines,
    addOnSubmitCallback: addOnSubmitCallbackModerationGuidelines,
    addOnSuccessCallback: addOnSuccessCallbackModerationGuidelines
  } = useEditorFormCallbacks<PostsEditMutationFragment>();

  const [create] = useMutation(PostsEditMutationFragmentMutation);

  const [mutate] = useMutation(PostsEditMutationFragmentUpdateMutation, {
    update(cache, {data}) {
      const post = data?.updatePost?.data;
      if (post) {
        cache.evict({id: cache.identify(post), fieldName: "pageContent"});
      }
    },
  });

  const { setCaughtError, displayedErrorComponent } = useFormErrors();
  const { flash } = useMessages();

  const form = useForm({
    defaultValues: {
      ...initialData,
      title: initialData?.title ?? "Untitled Draft",
    },
    onSubmitMeta: ON_SUBMIT_META,
    onSubmit: async ({ formApi, meta }) => {
      await awaitPendingSaves();

      await Promise.all([
        onSubmitCallback.current?.(),
        onSubmitCallbackCustomHighlight.current?.(),
        onSubmitCallbackModerationGuidelines.current?.(),
      ]);

      try {
        let result: PostsEditMutationFragment;

        if (formType === 'new') {
          const { data } = await create({ variables: { data: formApi.state.values } });
          if (!data?.createPost?.data) {
            throw new Error('Failed to create post');
          }
          result = data.createPost.data;
        } else {
          const publishAsMajorUpdate = isMajorUpdate && !formApi.state.values.draft;
          if (publishAsMajorUpdate) {
            formApi.setFieldValue('contents', (contents) => contents && { ...contents, updateType: 'major' });
          }
          const updatedFields = getUpdatedFieldValues(formApi, ['contents', 'customHighlight', 'moderationGuidelines']);
          const { data } = await mutate({
            variables: {
              selector: { _id: initialData?._id },
              data: updatedFields
            }
          });
          if (!data?.updatePost?.data) {
            throw new Error('Failed to update post');
          }
          result = data.updatePost.data;
          if (data.updatePost.crosspostUpdateWarning) {
            flash({ messageString: data.updatePost.crosspostUpdateWarning, type: "error" });
          }
          if (publishAsMajorUpdate) {
            setIsMajorUpdate(false);
          }
        }

        onSuccessCallback.current?.(result, meta);
        onSuccessCallbackCustomHighlight.current?.(result, meta);
        onSuccessCallbackModerationGuidelines.current?.(result, meta);

        meta.successCallback?.(result);

        onSuccess(result, { submitOptions: meta });
        setCaughtError(undefined);
      } catch (error) {
        setCaughtError(error);
      }
    },
  });

  // Disable auto-save for collaborators who can't edit metadata — their content
  // changes go through the collaborative editing protocol, not the form mutation.
  const { isSaving, awaitPendingSaves } = useAutoSavePostFields(form, canEditMetadata ? initialData?._id : undefined, mutate);

  // Narration reads the post as it's saved, so what's in the editor is saved
  // first, unless that's what was last narrated. A player that's already open
  // goes on in the new version.
  const openNarration = async () => {
    await onSubmitCallback.current?.();
    const text = form.state.values.contents?.originalContents?.data ?? null;
    if (text !== null && text === narratedDraft.text) {
      setShowNarration(true);
      return;
    }
    await form.handleSubmit({
      skipRedirect: true,
      successCallback: () => {
        setNarratedDraft(({ version }) => ({ version: version + 1, text }));
        setShowNarration(true);
      },
    });
  };

  useEffect(() => {
    if (sidebarPanel) {
      setShowComments(false);
    }
  }, [sidebarPanel]);

  const inlineCommentsContext = useMemo(() => ({
    showComments, setShowComments, commentCount, setCommentCount,
    unanchoredCommentCount, setUnanchoredCommentCount,
  }), [showComments, commentCount, unanchoredCommentCount]);

  if (formType === 'edit' && !initialData) {
    return <Error404 />;
  }

  const isEvent = !!initialData.isEvent;
  const isDialogue = !!initialData.collabEditorDialogue;

  const sidebarPortalTarget = isClient
    ? document.getElementById("editor-settings-portal")
    : null;

  const showMetadataRow = !(isEvent || isDialogue);

  return (
    <EditorUserModeContext.Provider value={editorUserModeContext}>
    <InlineCommentsPanelContext.Provider value={inlineCommentsContext}>
    <form className={classes.mobileBottomPadding} onSubmit={(e) => {
      e.preventDefault();
      e.stopPropagation();
      void form.handleSubmit();
    }}>
      {displayedErrorComponent}

      <div className={classes.topRightControls}>
        {canEditMetadata && <>
          <LWTooltip title="Publishing menu" placement="left">
          <button
            type="button"
            className={classNames(
              "editor-sidebar-toggle",
              classes.iconButton,
              classes.publishIconButton,
              sidebarPanel === "publish" && classes.iconButtonActive,
              sidebarPanel === "publish" && classes.publishIconButtonActive,
            )}
            onClick={() => setSidebarPanel((panel) => panel === "publish" ? null : "publish")}
          >
            <ForumIcon icon="PublishSettings" className={classes.icon} />
          </button>
          </LWTooltip>
          <LWTooltip title="Sharing and collaboration" placement="left">
          <button
            type="button"
            className={classNames("editor-sidebar-toggle", classes.iconButton, sidebarPanel === "sharing" && classes.iconButtonActive)}
            title={sidebarPanel === "sharing" ? "Hide sharing panel" : "Share & collaborate"}
            onClick={() => setSidebarPanel((panel) => panel === "sharing" ? null : "sharing")}
          >
            <ForumIcon icon="GroupAdd" className={classes.icon} />
          </button>
          </LWTooltip>
          <LWTooltip title="Settings" placement="left">
          <button
            type="button"
            className={classNames("editor-sidebar-toggle", classes.iconButton, sidebarPanel === "settings" && classes.iconButtonActive)}
            title={sidebarPanel === "settings" ? "Hide settings" : "Show settings"}
            onClick={() => setSidebarPanel((panel) => panel === "settings" ? null : "settings")}
          >
            <ForumIcon icon="Settings" className={classes.icon} />
          </button>
          </LWTooltip>
        </>}
        <form.Subscribe selector={(s) => ({ draft: s.values.draft, canSubmit: s.canSubmit, isSubmitting: s.isSubmitting })}>
          {({ draft, canSubmit, isSubmitting }) => {
            const canListen = canEditMetadata && !isDialogue && draft
              && userCanListenToDraftNarration(currentUser, { ...initialData, userId: initialData.userId ?? null }, forumType);
            const label = showNarration ? "Close narration" : "Save and listen to this draft";
            return canListen && <LWTooltip title={label} placement="left">
              <button
                type="button"
                className={classNames(classes.iconButton, showNarration && classes.iconButtonActive)}
                aria-label={label}
                disabled={!showNarration && (!canSubmit || isSubmitting || isSaving)}
                onClick={() => showNarration ? setShowNarration(false) : void openNarration()}
              >
                <ForumIcon icon="VolumeUp" className={classes.icon} />
              </button>
            </LWTooltip>;
          }}
        </form.Subscribe>
        {(commentCount > 0 || showComments) && <LWTooltip
          title={unanchoredCommentCount > 0
            ? `Comments (${unanchoredCommentCount} not attached to any text)`
            : "Comments"
          }
          placement="left"
        >
        <button
          type="button"
          className={classNames(classes.iconButton, classes.commentsButton, showComments && classes.iconButtonActive)}
          title={showComments ? "Hide comments" : "Show comments"}
          onClick={() => {
            setSidebarPanel(null);
            setShowComments((v) => !v);
          }}
        >
          <ForumIcon icon="Comment" className={classes.icon} />
          <UnanchoredCommentsBadge />
        </button>
        </LWTooltip>}
        {editorType === "lexical" && (
          <div className={classes.editorModeSelector}>
            <div className={classes.editorModeSelectorInner}>
              {availableModes.map(mode => (
                <LWTooltip key={mode} title={editorModeLabels[mode]} placement="bottom">
                  <button
                    type="button"
                    className={classNames(
                      classes.editorModeOption,
                      mode === userMode && classes.editorModeOptionActive,
                    )}
                    onClick={() => setUserMode(mode)}
                  >
                    <ForumIcon icon={editorModeIcons[mode]} className={classes.icon} />
                  </button>
                </LWTooltip>
              ))}
              <LWTooltip
                title={isConnected
                  ? editorModeLabels[userMode]
                  : `${editorModeLabels[userMode]} — offline, changes saved locally`
                }
                placement="bottom-end"
              >
                <div className={classes.editorModeActiveOverlay}>
                  <ForumIcon icon={editorModeIcons[userMode]} className={classes.icon} />
                </div>
              </LWTooltip>
            </div>
          </div>
        )}
      </div>

      <LegacyFormGroupLayout
        groupStyling={false}
        paddingStyling={false}
        flexAlignTopStyling={true}
      >
        {onTitleChange && <form.Subscribe selector={(s) => s.values.title ?? ""}>
          {(title) => <SyncTitleToParent title={title} onTitleChange={onTitleChange} />}
        </form.Subscribe>}
        {canEditMetadata ? (
          <div className={classNames('form-component-EditTitle', showMetadataRow && classes.titleWithMetadata)}>
            <form.Field name="title">
              {(field) => (
                <EditTitle
                  field={field}
                  document={form.state.values}
                />
              )}
            </form.Field>
          </div>
        ) : (
          <div className={classes.readOnlyTitle}>
            {initialData.title}
          </div>
        )}
        {!canEditMetadata && !markdownPreview && <CollabEditorPermissionsNotices post={initialData} />}
      </LegacyFormGroupLayout>

      {showMetadataRow && (
        <LegacyFormGroupLayout groupStyling={false} paddingStyling={false}>
          <div className={classes.metadataRow}>
            <span className={classes.metaAuthorInfo}>
              by{" "}
              <Link to={userGetProfileUrl(initialData.user ?? currentUser)} className={classes.metaAuthorName}>
                {initialData.user?.displayName ?? currentUser?.displayName}
              </Link>
              <form.Field name="coauthorUserIds">
                {(field) => <>
                  {(field.state.value ?? []).map((userId) => (
                    <span key={userId}>
                      , <UsersNameWrapper documentId={userId} simple className={classes.metaCoauthorName} />
                      {canEditMetadata && <span className={classes.metaCoauthorRemove} onClick={() => {
                        field.handleChange((field.state.value ?? []).filter((uid) => uid !== userId));
                      }}>&times;</span>}
                    </span>
                  ))}
                  {canEditMetadata && (
                    <LWTooltip title="Add co-author">
                      <button
                        type="button"
                        className={classes.addCoauthorButton}
                        aria-label="Add co-author"
                        onClick={() => setShowCoauthorSearch((v) => !v)}
                      >
                        {" +"}
                      </button>
                    </LWTooltip>
                  )}
                </>}
              </form.Field>
            </span>

            <span className={classes.metaDate}>
              {initialData.draft === false && initialData.postedAt
                ? <FormatDate date={initialData.postedAt} format="Do MMM YYYY" />
                : "Draft"
              }
            </span>

            {canEditMetadata && <form.Subscribe selector={(s) => ({ postCategory: s.values.postCategory, url: s.values.url })}>
              {({ postCategory, url }) => {
                const isLinkpost = postCategory === "linkpost";
                const { linkpostDomain } = detectLinkpost({ url });

                if (isLinkpost && url && linkpostDomain && !editingLinkpostUrl) {
                  // Show "Linkpost for domain.com" with edit icon
                  return (
                    <span className={classes.linkpostDisplay}>
                      <LWTooltip title={<div>View the original at:<br/>{url}</div>}>
                        <a href={url} target="_blank" rel="noopener noreferrer" className={classes.linkpostLink}>
                          Linkpost for {linkpostDomain}
                        </a>
                      </LWTooltip>
                      <button
                        type="button"
                        className={classes.linkpostEditIcon}
                        title="Edit linkpost URL"
                        onClick={() => {
                          setLinkpostUrlBeforeEdit(url);
                          setEditingLinkpostUrl(true);
                        }}
                      >
                        <ForumIcon icon="Edit" className={classes.icon} />
                      </button>
                    </span>
                  );
                }

                if (isLinkpost) {
                  // Show "Linkpost for" label + inline input
                  return (
                    <span className={classes.linkpostInputWrapper}>
                      <button
                        type="button"
                        className={classNames(classes.linkpostToggle, classes.linkpostToggleActive)}
                        title="Remove linkpost"
                        onClick={() => {
                          form.setFieldValue("postCategory", "post");
                          form.setFieldValue("url", "");
                          setEditingLinkpostUrl(false);
                        }}
                      >
                        Linkpost for
                      </button>
                      <input
                        type="url"
                        className={classes.linkpostInput}
                        placeholder="url"
                        value={url ?? ""}
                        onFocus={() => {
                          if (!editingLinkpostUrl) {
                            setLinkpostUrlBeforeEdit(url ?? "");
                            setEditingLinkpostUrl(true);
                          }
                        }}
                        onChange={(e) => form.setFieldValue("url", e.target.value.trim())}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            if (url) {
                              setEditingLinkpostUrl(false);
                            }
                          } else if (e.key === "Escape") {
                            if (linkpostUrlBeforeEdit) {
                              form.setFieldValue("url", linkpostUrlBeforeEdit);
                            } else {
                              form.setFieldValue("postCategory", "post");
                              form.setFieldValue("url", "");
                            }
                            setEditingLinkpostUrl(false);
                          }
                        }}
                        autoFocus={editingLinkpostUrl}
                      />
                      <button
                        type="button"
                        className={classes.linkpostConfirmButton}
                        title="Confirm URL"
                        onClick={() => {
                          if (url) {
                            setEditingLinkpostUrl(false);
                          }
                        }}
                      >
                        <ForumIcon icon="Check" className={classes.linkpostConfirmIcon} />
                      </button>
                      <button
                        type="button"
                        className={classes.linkpostConfirmButton}
                        title="Remove linkpost"
                        onClick={() => {
                          form.setFieldValue("postCategory", "post");
                          form.setFieldValue("url", "");
                          setEditingLinkpostUrl(false);
                        }}
                      >
                        <ForumIcon icon="Close" className={classes.linkpostConfirmIcon} />
                      </button>
                    </span>
                  );
                }

                return (
                  <LWTooltip title="Make this a linkpost">
                    <button
                      type="button"
                      className={classes.linkpostToggle}
                      aria-label="Make this a linkpost"
                      onClick={() => {
                        form.setFieldValue("postCategory", "linkpost");
                        setLinkpostUrlBeforeEdit("");
                        setEditingLinkpostUrl(true);
                      }}
                    >
                      + Linkpost
                    </button>
                  </LWTooltip>
                );
              }}
            </form.Subscribe>}
            {!isConnected && (
              <LWTooltip title="Offline — changes are saved locally">
                <span className={classes.disconnectedIndicator}>
                  <ForumIcon icon="CloudOff" className={classes.disconnectedIcon} />
                </span>
              </LWTooltip>
            )}
          </div>

          {canEditMetadata && showCoauthorSearch && (
            <div className={classes.coauthorSearchRow}>
              <ErrorBoundary>
                <form.Field name="coauthorUserIds">
                  {(field) => (
                    <UsersSearchAutoComplete
                      clickAction={(userId) => {
                        const current = field.state.value ?? [];
                        if (!current.includes(userId)) {
                          field.handleChange([...current, userId]);
                        }
                      }}
                      label="Search for co-authors"
                    />
                  )}
                </form.Field>
              </ErrorBoundary>
            </div>
          )}

        </LegacyFormGroupLayout>
      )}

      <LegacyFormGroupLayout
        groupStyling={false}
        paddingStyling={false}
      >
        <div id={initialData._id && getDraftEditorContainerId(initialData._id)} className={classNames('form-input', 'input-contents', 'form-component-EditorFormComponent', classes.fieldWrapper)}>
          <form.Field name="contents">
            {(field) => markdownPreview ? (
              <ContentStyles contentType="post">
                <ContentItemBody
                  dangerouslySetInnerHTML={{ __html: markdownPreview.html ?? "" }}
                  description={`post ${initialData._id}`}
                  justified
                />
              </ContentStyles>
            ) : (
              <EditorFormComponent
                field={field}
                name="contents"
                formType={formType}
                document={form.state.values}
                setFieldEditorType={setEditorType}
                addOnSubmitCallback={addOnSubmitCallback}
                addOnSuccessCallback={addOnSuccessCallback}
                hasToc={true}
                hintText={getDefaultEditorPlaceholder(form.state.values.contents?.originalContents.type as EditorTypeString ?? 'lexical')}
                fieldName="contents"
                collectionName="Posts"
                commentEditor={false}
                commentStyles={false}
                hideControls={true}
              />
            )}
          </form.Field>
        </div>
      </LegacyFormGroupLayout>

      {canEditMetadata && isEvent && <LegacyFormGroupLayout label={"Event Details"}>
        <div className={classes.fieldWrapper}>
          <form.Field name="onlineEvent">
            {(field) => (
              <FormComponentCheckbox
                field={field}
                label="Online event"
              />
            )}
          </form.Field>
        </div>

        <div className={classes.fieldWrapper}>
          <form.Field name="groupId">
            {(field) => (
              <SelectLocalgroup
                field={field}
                document={form.state.values}
                label="Group"
              />
            )}
          </form.Field>
        </div>

        <div className={classes.fieldWrapper}>
          <form.Field name="activateRSVPs">
            {(field) => (
              <LWTooltip title="RSVPs are public, but the associated email addresses are only visible to organizers." placement="left-start" inlineBlock={false}>
                <FormComponentCheckbox
                  field={field}
                  label="Enable RSVPs for this event"
                />
              </LWTooltip>
            )}
          </form.Field>
        </div>

        <div className={classes.fieldWrapper}>
          <form.Field name="startTime">
            {(field) => (
              <LWTooltip title="For courses/programs, this is the application deadline." placement="left-start" inlineBlock={false}>
                <FormComponentDatePicker
                  field={field}
                  label="Start Time"
                />
              </LWTooltip>
            )}
          </form.Field>
        </div>

        {form.state.values.eventType !== "course" && <div className={classes.fieldWrapper}>
          <form.Field name="endTime">
            {(field) => (
              <FormComponentDatePicker
                field={field}
                label="End Time"
              />
            )}
          </form.Field>
        </div>}

        <div className={classes.fieldWrapper}>
          <form.Field name="eventRegistrationLink">
            {(field) => (
              <LWTooltip title="https://..." placement="left-start" inlineBlock={false}>
                <MuiTextField
                  field={field}
                  label="Event Registration Link"
                  updateOnBlur
                />
              </LWTooltip>
            )}
          </form.Field>
        </div>

        <div className={classes.fieldWrapper}>
          <form.Field name="joinEventLink">
            {(field) => (
              <LWTooltip title="https://..." placement="left-start" inlineBlock={false}>
                <MuiTextField
                  field={field}
                  label="Join Online Event Link"
                  updateOnBlur
                />
              </LWTooltip>
            )}
          </form.Field>
        </div>

        <div className={classes.fieldWrapper}>
          <form.Field name="globalEvent">
            {(field) => (
              <LWTooltip title="By default, events are only advertised to people who are located nearby (for both in-person and online events). Check this to advertise it people located anywhere." placement="left-start" inlineBlock={false}>
                <FormComponentCheckbox
                  field={field}
                  label="This event is intended for a global audience"
                />
              </LWTooltip>
            )}
          </form.Field>
        </div>

        <div className={classes.fieldWrapper}>
          <form.Field name="googleLocation">
            {(field) => (
              <LocationFormComponent
                field={field}
                stringVersionFieldName="location"
                label="Event Location"
              />
            )}
          </form.Field>
        </div>

        <div className={classes.fieldWrapper}>
          <form.Field name="contactInfo">
            {(field) => (
              <MuiTextField
                field={field}
                label="Contact Info"
                updateOnBlur
              />
            )}
          </form.Field>
        </div>

        <div className={classes.fieldWrapper}>
          <form.Field name="facebookLink">
            {(field) => (
              <LWTooltip title="https://www.facebook.com/events/..." placement="left-start" inlineBlock={false}>
                <MuiTextField
                  field={field}
                  label="Facebook Event"
                  updateOnBlur
                />
              </LWTooltip>
            )}
          </form.Field>
        </div>

        <div className={classes.fieldWrapper}>
          <form.Field name="meetupLink">
            {(field) => (
              <LWTooltip title="https://www.meetup.com/..." placement="left-start" inlineBlock={false}>
                <MuiTextField
                  field={field}
                  label="Meetup.com Event"
                  updateOnBlur
                />
              </LWTooltip>
            )}
          </form.Field>
        </div>

        <div className={classes.fieldWrapper}>
          <form.Field name="website">
            {(field) => (
              <LWTooltip title="https://..." placement="left-start" inlineBlock={false}>
                <MuiTextField
                  field={field}
                  label="Website"
                  updateOnBlur
                />
              </LWTooltip>
            )}
          </form.Field>
        </div>

        <div className={classes.fieldWrapper}>
          <form.Field name="types">
            {(field) => (
              <MultiSelectButtons
                field={field}
                options={localGroupTypeFormOptions}
                label="Group Type:"
              />
            )}
          </form.Field>
        </div>
      </LegacyFormGroupLayout>}

      {showNarration && initialData._id && <form.Subscribe
        selector={(s) => ({ text: s.values.contents?.originalContents?.data ?? null, isSubmitting: s.isSubmitting })}
      >
        {({ text, isSubmitting }) => <DraftNarrationPlayer
          postId={initialData._id}
          draft={{
            version: narratedDraft.version,
            hasChanged: text !== narratedDraft.text,
            isUpdating: isSubmitting,
            onUpdate: () => void openNarration(),
          }}
          onClose={() => setShowNarration(false)}
        />}
      </form.Subscribe>}

      {canEditMetadata && sidebarPortalTarget && sidebarPanel && createPortal(
        <EditorSettingsSidebar
          form={form}
          initialData={initialData}
          formType={formType}
          mode={sidebarPanel}
          currentUser={currentUser}
          isSaving={isSaving}
          onClose={() => setSidebarPanel(null)}
          addOnSubmitCallbackCustom={addOnSubmitCallbackCustomHighlight}
          addOnSuccessCallbackCustom={addOnSuccessCallbackCustomHighlight}
          addOnSubmitCallbackModerationGuidelines={addOnSubmitCallbackModerationGuidelines}
          addOnSuccessCallbackModerationGuidelines={addOnSuccessCallbackModerationGuidelines}
          isMajorUpdate={isMajorUpdate}
          setIsMajorUpdate={setIsMajorUpdate}
        />,
        sidebarPortalTarget
      )}

      {/* 
          Technically logged out users should have access to the comments panel
          but they can always just click on a post segment with an inline comment
          to open it, so this only matters if there aren't already any comments
          and they explicitly want to leave a comment that's not on a quoted segment.
      */}
      {canEditMetadata && !isAboveMobile && <MobileEditorBottomBar
        form={form}
        initialData={initialData}
        formType={formType}
        currentUser={currentUser}
        isSaving={isSaving}
        editorType={editorType}
        sidebarPanel={sidebarPanel}
        setSidebarPanel={setSidebarPanel}
        addOnSubmitCallbackCustom={addOnSubmitCallbackCustomHighlight}
        addOnSuccessCallbackCustom={addOnSuccessCallbackCustomHighlight}
        addOnSubmitCallbackModerationGuidelines={addOnSubmitCallbackModerationGuidelines}
        addOnSuccessCallbackModerationGuidelines={addOnSuccessCallbackModerationGuidelines}
        isMajorUpdate={isMajorUpdate}
        setIsMajorUpdate={setIsMajorUpdate}
      />}
    </form>
    </InlineCommentsPanelContext.Provider>
    </EditorUserModeContext.Provider>
  );
};

export default PostForm;
