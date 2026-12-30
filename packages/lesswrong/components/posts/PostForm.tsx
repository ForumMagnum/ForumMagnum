import { EditablePost, PostSubmitMeta, canUserEditPostMetadata, detectLinkpost } from "@/lib/collections/posts/helpers";
import { userGetProfileUrl } from "@/lib/collections/users/helpers";
import { Link } from "@/lib/reactRouterWrapper";
import { getDefaultEditorPlaceholder } from '@/lib/editor/defaultEditorPlaceholder';
import { useForm } from "@tanstack/react-form";
import classNames from "classnames";
import React, { useMemo, useEffect, useState } from "react";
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
import CollabEditorPermissionsNotices from "../editor/CollabEditorPermissionsNotices";
import { gql } from "@/lib/generated/gql-codegen";
import type { EditorTypeString } from "../editor/Editor";
import { useMessages } from "../common/withMessages";
import ContentStyles from "../common/ContentStyles";
import { ContentItemBody } from "../contents/ContentItemBody";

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

const formStyles = defineStyles('PostForm', () => ({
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

const ICON_BUTTON_CLASSES = "flex size-[34px] cursor-pointer items-center justify-center rounded-full border bg-panel-default transition-[background-color,color,border-color] duration-150 hover:border-grey-alpha/25 hover:text-grey-alpha/96 disabled:cursor-not-allowed disabled:opacity-45";
const ICON_BUTTON_ACTIVE_CLASSES = "border-grey-alpha/34 text-grey-alpha/98 shadow-[inset_0_0_0_1px_--alpha(var(--lw-color-grey-alpha)/8%)]";
const LINKPOST_CONFIRM_BUTTON_CLASSES = "my-0 mr-0 ml-0.5 inline-flex cursor-pointer items-center justify-center border-none bg-transparent p-0 text-grey-600 opacity-50 hover:opacity-100";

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
  useStyles(formStyles);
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
    <form className="max-lg:pb-[72px]" onSubmit={(e) => {
      e.preventDefault();
      e.stopPropagation();
      void form.handleSubmit();
    }}>
      {displayedErrorComponent}

      <div className="fixed top-(--editor-right-rail-top) right-5 z-[calc(--theme(--z-index-hide-table-of-contents-button)+2)] flex flex-col items-center gap-2.5 transition-[top] duration-200 ease-in-out max-md:hidden">
        {canEditMetadata && <>
          <LWTooltip title="Publishing menu" placement="left">
          <button
            type="button"
            className={classNames(
              "editor-sidebar-toggle PostForm-publishIconButton flex size-[34px] cursor-pointer items-center justify-center rounded-full border-none text-always-white transition-[background-color,color,border-color] duration-150 hover:border-grey-alpha/25 hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-45",
              sidebarPanel === "publish" ? "border-grey-alpha/34 bg-primary-dark shadow-[0_0_0_1px_var(--lw-color-primary-main)]" : "border-grey-alpha/16 bg-always-primary",
            )}
            onClick={() => setSidebarPanel((panel) => panel === "publish" ? null : "publish")}
          >
            <ForumIcon icon="PublishSettings" className="[--icon-size:16px]" />
          </button>
          </LWTooltip>
          <LWTooltip title="Sharing and collaboration" placement="left">
          <button
            type="button"
            className={classNames(
              ICON_BUTTON_CLASSES,
              "editor-sidebar-toggle",
              sidebarPanel === "sharing" ? ICON_BUTTON_ACTIVE_CLASSES : "border-grey-alpha/16 text-grey-alpha/75",
            )}
            title={sidebarPanel === "sharing" ? "Hide sharing panel" : "Share & collaborate"}
            onClick={() => setSidebarPanel((panel) => panel === "sharing" ? null : "sharing")}
          >
            <ForumIcon icon="GroupAdd" className="[--icon-size:16px]" />
          </button>
          </LWTooltip>
          <LWTooltip title="Settings" placement="left">
          <button
            type="button"
            className={classNames(
              ICON_BUTTON_CLASSES,
              "editor-sidebar-toggle",
              sidebarPanel === "settings" ? ICON_BUTTON_ACTIVE_CLASSES : "border-grey-alpha/16 text-grey-alpha/75",
            )}
            title={sidebarPanel === "settings" ? "Hide settings" : "Show settings"}
            onClick={() => setSidebarPanel((panel) => panel === "settings" ? null : "settings")}
          >
            <ForumIcon icon="Settings" className="[--icon-size:16px]" />
          </button>
          </LWTooltip>
        </>}
        {(commentCount > 0 || showComments) && <LWTooltip
          title={unanchoredCommentCount > 0
            ? `Comments (${unanchoredCommentCount} not attached to any text)`
            : "Comments"
          }
          placement="left"
        >
        <button
          type="button"
          className={classNames(
            ICON_BUTTON_CLASSES,
            // Positioning context for UnanchoredCommentsBadge
            "relative",
            showComments ? ICON_BUTTON_ACTIVE_CLASSES : "border-grey-alpha/16 text-grey-alpha/75",
          )}
          title={showComments ? "Hide comments" : "Show comments"}
          onClick={() => {
            setSidebarPanel(null);
            setShowComments((v) => !v);
          }}
        >
          <ForumIcon icon="Comment" className="[--icon-size:16px]" />
          <UnanchoredCommentsBadge />
        </button>
        </LWTooltip>}
        {editorType === "lexical" && (
          <div className="relative size-[34px]">
            <div className="group/editor-mode-selector absolute top-0 right-0 flex h-[34px] max-w-[34px] items-center justify-end overflow-hidden rounded-full bg-panel-default shadow-[inset_0_0_0_1px_--alpha(var(--lw-color-grey-alpha)/16%)] [transition:max-width_0.25s_ease,box-shadow_0.15s_ease] hover:max-w-[102px] hover:shadow-[inset_0_0_0_1px_--alpha(var(--lw-color-grey-alpha)/25%)]">
              {availableModes.map(mode => (
                <LWTooltip key={mode} title={editorModeLabels[mode]} placement="bottom">
                  <button
                    type="button"
                    className={classNames(
                      "flex size-[34px] min-w-[34px] cursor-pointer items-center justify-center rounded-full border-none bg-transparent p-0 transition-[color,background-color] duration-150 hover:bg-grey-alpha/8",
                      mode === userMode ? "text-primary-main hover:text-primary-dark" : "text-grey-alpha/45 hover:text-grey-alpha/96",
                    )}
                    onClick={() => setUserMode(mode)}
                  >
                    <ForumIcon icon={editorModeIcons[mode]} className="[--icon-size:16px]" />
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
                <div className="absolute top-0 right-0 flex size-[34px] items-center justify-center rounded-full bg-panel-default text-grey-alpha/75 transition-opacity duration-150 group-hover/editor-mode-selector:pointer-events-none group-hover/editor-mode-selector:opacity-0">
                  <ForumIcon icon={editorModeIcons[userMode]} className="[--icon-size:16px]" />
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
          <div className={classNames(
            "form-component-EditTitle",
            // Override EditTitle margins to match LWPostsPageHeader layout:
            // LWPostsPageHeader uses paddingTop: 110 on its wrapper; we replicate
            // by keeping marginTop on EditTitle and zeroing out marginBottom
            // (the metadata row provides spacing below instead).
            showMetadataRow && "[&_.EditTitle-root]:mb-0",
          )}>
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
          <div className="type-display3 mt-[110px] mb-0 font-header text-[3.75rem] leading-[1.1] text-balance">
            {initialData.title}
          </div>
        )}
        {!canEditMetadata && !markdownPreview && <CollabEditorPermissionsNotices post={initialData} />}
      </LegacyFormGroupLayout>

      {showMetadataRow && (
        <LegacyFormGroupLayout groupStyling={false} paddingStyling={false}>
          <div className={classNames(
            "type-content-numerals",
            // Metadata row below title — matches LWPostsPageHeader.authorAndSecondaryInfo exactly
            "mt-3 mb-24 flex flex-wrap items-baseline gap-x-5 text-[16px] text-grey-600",
          )}>
            <span className="text-primary">
              by{" "}
              <Link to={userGetProfileUrl(initialData.user ?? currentUser)} className="font-semibold">
                {initialData.user?.displayName ?? currentUser?.displayName}
              </Link>
              <form.Field name="coauthorUserIds">
                {(field) => <>
                  {(field.state.value ?? []).map((userId) => (
                    <span key={userId}>
                      , <UsersNameWrapper documentId={userId} simple className="font-semibold" />
                      {canEditMetadata && <span className="ml-[3px] cursor-pointer opacity-35 hover:opacity-70" onClick={() => {
                        field.handleChange((field.state.value ?? []).filter((uid) => uid !== userId));
                      }}>&times;</span>}
                    </span>
                  ))}
                  {canEditMetadata && (
                    <LWTooltip title="Add co-author">
                      <button
                        type="button"
                        className="my-0 mr-0 ml-0.5 inline cursor-pointer border-none bg-transparent px-0.5 py-0 align-baseline type-comment text-[1.1em] leading-none text-grey-600 opacity-40 hover:opacity-85"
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

            <span className="cursor-default">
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
                    <span
                      // Inline linkpost display (after URL is set) — matches live post page style
                      className="inline"
                    >
                      <LWTooltip title={<div>View the original at:<br/>{url}</div>}>
                        <a href={url} target="_blank" rel="noopener noreferrer" className="text-inherit no-underline hover:underline">
                          Linkpost for {linkpostDomain}
                        </a>
                      </LWTooltip>
                      <button
                        type="button"
                        className="my-0 mr-0 ml-1.5 inline cursor-pointer border-none bg-transparent p-0 align-baseline type-comment text-[12px] text-grey-600 opacity-35 hover:opacity-70"
                        title="Edit linkpost URL"
                        onClick={() => {
                          setLinkpostUrlBeforeEdit(url);
                          setEditingLinkpostUrl(true);
                        }}
                      >
                        <ForumIcon icon="Edit" className="[--icon-size:16px]" />
                      </button>
                    </span>
                  );
                }

                if (isLinkpost) {
                  // Show "Linkpost for" label + inline input
                  return (
                    <span
                      // Inline linkpost URL input — sits inside the metadata row as a flex item
                      className="inline-flex items-baseline gap-1"
                    >
                      <button
                        type="button"
                        className={classNames(
                          "type-comment text-inherit opacity-100 hover:opacity-75",
                          // Linkpost toggle styled as inline text link, matching metadata row aesthetic
                          "m-0 inline cursor-pointer border-none bg-transparent p-0 [font-size:inherit] [line-height:inherit]",
                        )}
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
                        className="w-[200px] border-t-0 border-r-0 border-b border-l-0 border-grey-alpha/30 bg-transparent px-0.5 pt-0 pb-px type-comment [font-size:inherit] text-normal outline-none placeholder:text-grey-600 placeholder:opacity-60 focus:border-b-grey-alpha/60"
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
                        className={LINKPOST_CONFIRM_BUTTON_CLASSES}
                        title="Confirm URL"
                        onClick={() => {
                          if (url) {
                            setEditingLinkpostUrl(false);
                          }
                        }}
                      >
                        <ForumIcon icon="Check" className="[--icon-size:14px]" />
                      </button>
                      <button
                        type="button"
                        className={LINKPOST_CONFIRM_BUTTON_CLASSES}
                        title="Remove linkpost"
                        onClick={() => {
                          form.setFieldValue("postCategory", "post");
                          form.setFieldValue("url", "");
                          setEditingLinkpostUrl(false);
                        }}
                      >
                        <ForumIcon icon="Close" className="[--icon-size:14px]" />
                      </button>
                    </span>
                  );
                }

                return (
                  <LWTooltip title="Make this a linkpost">
                    <button
                      type="button"
                      className="m-0 inline cursor-pointer border-none bg-transparent p-0 type-comment [font-size:inherit] [line-height:inherit] text-grey-600 opacity-50 hover:opacity-100"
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
                <span className="text-warning-main">
                  <ForumIcon icon="CloudOff" className="-mb-0.5 [--icon-size:14px]" />
                </span>
              </LWTooltip>
            )}
          </div>

          {canEditMetadata && showCoauthorSearch && (
            <div className={classNames(
              "-mt-7 mb-6 max-w-[300px] type-content-numerals [&_.MuiInputBase-input]:font-sans [&_.MuiInputBase-input]:text-[13px] [&_.UsersSearchInput-input]:font-sans [&_.UsersSearchInput-input]:text-[13px] [&_.UsersSearchInput-input_svg]:text-[18px] [&_.UsersSearchInput-input_svg]:text-grey-alpha/35",
              // Form controls don't inherit this by default
              "[&_input]:[font-variant-numeric:inherit] [&_textarea]:[font-variant-numeric:inherit]",
            )}>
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
        <div className="form-input input-contents form-component-EditorFormComponent">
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
        <div className="my-4">
          <form.Field name="onlineEvent">
            {(field) => (
              <FormComponentCheckbox
                field={field}
                label="Online event"
              />
            )}
          </form.Field>
        </div>

        <div className="my-4">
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

        <div className="my-4">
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

        <div className="my-4">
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

        {form.state.values.eventType !== "course" && <div className="my-4">
          <form.Field name="endTime">
            {(field) => (
              <FormComponentDatePicker
                field={field}
                label="End Time"
              />
            )}
          </form.Field>
        </div>}

        <div className="my-4">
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

        <div className="my-4">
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

        <div className="my-4">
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

        <div className="my-4">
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

        <div className="my-4">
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

        <div className="my-4">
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

        <div className="my-4">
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

        <div className="my-4">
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

        <div className="my-4">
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
