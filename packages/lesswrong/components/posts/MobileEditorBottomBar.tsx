import React, { useState, useContext, useRef, useEffect } from "react";
import classNames from "classnames";
import { defineStyles, useStyles } from "../hooks/useStyles";
import ForumIcon from "../common/ForumIcon";
import EditorSettingsSidebar, { type EditorSettingsSidebarStyles } from "./EditorSettingsSidebar";
import UnanchoredCommentsBadge from "./UnanchoredCommentsBadge";
import { getDraftLabel, postGetRejectionReviewUrl, shouldPublishGoToRejectionReview, type EditablePost, type PostSubmitMeta } from "@/lib/collections/posts/helpers";
import type { TypedReactFormApi } from "../tanstack-form-components/BaseAppForm";
import type { AddOnSubmitCallback, AddOnSuccessCallback } from "../editor/EditorFormComponent";
import { InlineCommentsPanelContext, EditorUserModeContext } from "../common/sharedContexts";
import { getAvailableEditorModes, editorModeLabels } from "../editor/lexicalPlugins/suggestions/EditorUserMode";
import { useRapidPostingConfirmation } from "./useRapidPostingConfirmation";
import { useNavigate } from "@/lib/routeUtil";
import { getClassName } from '@/lib/jssStyles';

type SidebarMode = "publish" | "settings" | "sharing";

const styles = defineStyles("MobileEditorBottomBar", () => ({
  sheetContent: {
    padding: "12px 0 24px",

    // ── Override sidebar root: flat, full-width, proper padding ──
    '& .EditorSettingsSidebar-root': {
      position: "static",
      width: "100%",
      maxHeight: "none",
      height: "auto",
      right: "unset",
      top: "unset",
      overflowY: "visible",
      paddingTop: 0,
      paddingBottom: 0,
      paddingLeft: 16,
      paddingRight: 16,
      display: "block",
    },

    // ── Flatten all inner card containers (no nested bubbles) ──
    [`& .${getClassName<EditorSettingsSidebarStyles>("EditorSettingsSidebar", "panel")}`]: {
      border: "none",
      borderRadius: 0,
      padding: 0,
      background: "none",
    },
    [`& .${getClassName<EditorSettingsSidebarStyles>("EditorSettingsSidebar", "socialPreviewCard")}`]: {
      border: "none",
      borderRadius: 0,
      padding: 0,
      marginBottom: 0,
    },
    [`& .${getClassName<EditorSettingsSidebarStyles>("EditorSettingsSidebar", "sharingPanel")}`]: {
      border: "none",
      borderRadius: 0,
      padding: 0,
      marginBottom: 0,
    },

    // ── Submit area: tighter spacing ──
    [`& .${getClassName<EditorSettingsSidebarStyles>("EditorSettingsSidebar", "submitArea")}`]: {
      marginBottom: 10,
    },

    // ── Social preview: compact for mobile ──
    '& .EditorSettingsSidebar-socialPreviewCardTitle': {
      marginTop: 4,
    },
  },
}));

const SETTINGS_BUTTON_CLASSES = "flex size-[38px] cursor-pointer items-center justify-center rounded-full border hover:border-grey-alpha/25 hover:text-grey-alpha/96";
const SETTINGS_BUTTON_ACTIVE_CLASSES = "border-grey-alpha/34 bg-grey-alpha/6 text-grey-alpha/98";
const PUBLISH_BUTTON_CLASSES = "MobileEditorBottomBar-publishButton cursor-pointer rounded-[8px] border-none bg-always-primary px-[18px] py-2 text-[14px] font-medium text-always-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-45";

const TABS: { key: SidebarMode; label: string }[] = [
  { key: "publish", label: "Publish" },
  { key: "settings", label: "Settings" },
  { key: "sharing", label: "Sharing" },
];

interface MobileEditorBottomBarProps {
  form: TypedReactFormApi<EditablePost & { title: string }, PostSubmitMeta>;
  initialData: EditablePost;
  formType: "new" | "edit";
  currentUser: UsersCurrent | null;
  isSaving?: boolean;
  editorType?: string;
  sidebarPanel: SidebarMode | null;
  setSidebarPanel: React.Dispatch<React.SetStateAction<SidebarMode | null>>;
  addOnSubmitCallbackCustom: AddOnSubmitCallback<PostsEditMutationFragment>;
  addOnSuccessCallbackCustom: AddOnSuccessCallback<PostsEditMutationFragment>;
  addOnSubmitCallbackModerationGuidelines: AddOnSubmitCallback<PostsEditMutationFragment>;
  addOnSuccessCallbackModerationGuidelines: AddOnSuccessCallback<PostsEditMutationFragment>;
  isMajorUpdate: boolean;
  setIsMajorUpdate: (isMajorUpdate: boolean) => void;
}

const MobileEditorBottomBar = ({
  form,
  initialData,
  formType,
  currentUser,
  isSaving = false,
  editorType,
  sidebarPanel,
  setSidebarPanel,
  addOnSubmitCallbackCustom,
  addOnSuccessCallbackCustom,
  addOnSubmitCallbackModerationGuidelines,
  addOnSuccessCallbackModerationGuidelines,
  isMajorUpdate,
  setIsMajorUpdate,
}: MobileEditorBottomBarProps) => {
  const classes = useStyles(styles);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<SidebarMode>("publish");
  const [modeExpanded, setModeExpanded] = useState(false);
  // Transitions on the sheet are only enabled while it's open or playing its
  // close animation. When the sheet is idle and closed, if its closed-state
  // styles get (re)applied for any reason (hydration, style injection timing,
  // etc), we want it to snap into place rather than play the close animation.
  const [sheetClosing, setSheetClosing] = useState(false);
  const transitionsEnabled = sheetOpen || sheetClosing;
  const modeSelectorRef = useRef<HTMLDivElement>(null);

  const editorModeContext = useContext(EditorUserModeContext);
  const availableModes = editorModeContext
    ? getAvailableEditorModes(editorModeContext.canEdit, editorModeContext.canComment)
    : [];
  const showModeSelector = editorType === "lexical" && editorModeContext && availableModes.length > 1;

  const { showComments, setShowComments, commentCount } = useContext(InlineCommentsPanelContext);
  const { confirmRapidPosting, isCheckingRapidPosting } = useRapidPostingConfirmation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!modeExpanded) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (modeSelectorRef.current && !modeSelectorRef.current.contains(e.target as Node)) {
        setModeExpanded(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [modeExpanded]);

  const openSheet = () => {
    setSheetOpen(true);
    // Also open the corresponding sidebar panel so the desktop sidebar stays in sync
    setSidebarPanel(activeTab);
  };

  const closeSheet = () => {
    if (!sheetOpen) return;
    setSheetOpen(false);
    setSheetClosing(true);
  };

  const handleSheetTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    // Ignore transitions bubbling up from elements inside the sheet
    if (e.target === e.currentTarget && e.propertyName === "translate") {
      setSheetClosing(false);
    }
  };

  const handleTabChange = (tab: SidebarMode) => {
    setActiveTab(tab);
    setSidebarPanel(tab);
  };

  return (
    <>
      {/* Fixed bottom bar */}
      <form.Subscribe selector={(s) => ({
        canSubmit: s.canSubmit,
        isSubmitting: s.isSubmitting,
        draft: s.values.draft,
        isRejected: shouldPublishGoToRejectionReview(currentUser, s.values),
      })}>
        {({ canSubmit, isSubmitting, draft, isRejected }) => {
          const disabled = !canSubmit || isSubmitting || isSaving || isCheckingRapidPosting;
          return (
            <div className="fixed inset-x-0 bottom-0 z-[calc(--theme(--z-index-header)-1)] flex h-14 items-center justify-between gap-2 border-t border-grey-alpha/12 bg-panel-default px-3 pt-0 pb-[env(safe-area-inset-bottom,0px)] md:hidden">
              <button
                type="submit"
                className="cursor-pointer rounded-[8px] border border-grey-alpha/14 bg-transparent px-3.5 py-2 type-comment text-[14px] font-medium text-grey-alpha/68 hover:bg-grey-alpha/4 disabled:cursor-not-allowed disabled:opacity-45"
                disabled={disabled}
                onClick={() => form.setFieldValue("draft", true)}
              >
                {getDraftLabel({ draft })}
              </button>
              <div className="flex items-center gap-2">
                {showModeSelector && (
                  <div ref={modeSelectorRef} className="relative">
                    <button
                      type="button"
                      className={classNames(
                        "flex h-[38px] cursor-pointer items-center gap-[3px] rounded-full border bg-panel-default py-0 pr-2.5 pl-3 type-comment text-[13px] font-medium",
                        editorModeContext.isConnected ? "border-grey-alpha/16 text-grey-alpha/75" : "border-warning-main text-warning-main",
                      )}
                      onClick={() => setModeExpanded(v => !v)}
                    >
                      {editorModeLabels[editorModeContext.userMode]}
                      <ForumIcon
                        icon="ThickChevronDown"
                        className={classNames(
                          "transition-transform duration-200 [--icon-size:14px]",
                          modeExpanded && "rotate-180",
                        )}
                      />
                    </button>
                    {modeExpanded && (
                      <div className="absolute bottom-full left-0 mb-1.5 min-w-[150px] overflow-hidden rounded-[8px] border border-grey-alpha/10 bg-panel-default shadow-[0_2px_12px_--alpha(var(--lw-color-grey-alpha)/15%)]">
                        {availableModes.map(mode => (
                          <button
                            key={mode}
                            type="button"
                            className={classNames(
                              "flex w-full cursor-pointer items-center border-none bg-transparent px-3.5 py-2.5 type-comment text-[13px]",
                              mode === editorModeContext.userMode ? "font-semibold text-primary-main" : "font-medium text-grey-alpha/65",
                            )}
                            onClick={() => {
                              editorModeContext.setUserMode(mode);
                              setModeExpanded(false);
                            }}
                          >
                            {editorModeLabels[mode]}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {(commentCount > 0 || showComments) && (
                  <button
                    type="button"
                    className={classNames(
                      SETTINGS_BUTTON_CLASSES,
                      // Positioning context for UnanchoredCommentsBadge
                      "relative",
                      showComments ? SETTINGS_BUTTON_ACTIVE_CLASSES : "border-grey-alpha/16 bg-panel-default text-grey-alpha/75",
                    )}
                    onClick={() => {
                      setSidebarPanel(null);
                      closeSheet();
                      setShowComments((v) => !v);
                    }}
                  >
                    <ForumIcon icon="Comment" className="[--icon-size:18px]" />
                    <UnanchoredCommentsBadge />
                  </button>
                )}
                <button
                  type="button"
                  className={classNames(
                    SETTINGS_BUTTON_CLASSES,
                    sheetOpen ? SETTINGS_BUTTON_ACTIVE_CLASSES : "border-grey-alpha/16 bg-panel-default text-grey-alpha/75",
                  )}
                  onClick={() => sheetOpen ? closeSheet() : openSheet()}
                >
                  <ForumIcon icon="Settings" className="[--icon-size:18px]" />
                </button>
                {isRejected ? <button
                  type="button"
                  className={classNames(PUBLISH_BUTTON_CLASSES, "type-comment")}
                  onClick={() => navigate(postGetRejectionReviewUrl(form.state.values._id))}
                >
                  Request Review
                </button> : <button
                  type="submit"
                  className={classNames(PUBLISH_BUTTON_CLASSES, "type-comment")}
                  disabled={disabled}
                  onClick={async (e) => {
                    e.preventDefault();
                    if (!await confirmRapidPosting(form.state.values)) {
                      return;
                    }
                    form.setFieldValue("draft", false);
                    await form.handleSubmit();
                  }}
                >
                  {draft ? "Publish" : "Publish Changes"}
                </button>}
              </div>
            </div>
          );
        }}
      </form.Subscribe>

      {/* Bottom sheet overlay */}
      <div
        className={classNames(
          "fixed inset-0 z-drawer bg-grey-alpha/50 transition-opacity lg:hidden",
          sheetOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0",
          transitionsEnabled ? "duration-300 ease-in-out" : "transition-none",
        )}
        onClick={closeSheet}
      />

      {/* Bottom sheet panel */}
      <div
        className={classNames(
          "fixed inset-x-0 bottom-0 z-[calc(--theme(--z-index-drawer)+1)] max-h-[85vh] overflow-y-auto rounded-t-[8px] rounded-b-none bg-panel-default pb-[env(safe-area-inset-bottom,0px)] transition-transform lg:hidden",
          sheetOpen ? "translate-y-0" : "translate-y-full",
          transitionsEnabled ? "duration-300 ease-out" : "transition-none",
        )}
        onTransitionEnd={handleSheetTransitionEnd}
      >
        <div className="flex border-b border-grey-alpha/10 px-4 py-0">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={classNames(
                "cursor-pointer border-t-0 border-r-0 border-b-2 border-l-0 bg-transparent px-4 py-2.5 type-comment text-[13px] font-medium transition-[color,border-color] duration-150 hover:text-grey-alpha/75",
                activeTab === tab.key ? "border-b-primary-main text-grey-alpha/90" : "border-transparent text-grey-alpha/50",
              )}
              onClick={() => handleTabChange(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className={classes.sheetContent}>
          <EditorSettingsSidebar
            form={form}
            initialData={initialData}
            formType={formType}
            mode={activeTab}
            currentUser={currentUser}
            isSaving={isSaving}
            addOnSubmitCallbackCustom={addOnSubmitCallbackCustom}
            addOnSuccessCallbackCustom={addOnSuccessCallbackCustom}
            addOnSubmitCallbackModerationGuidelines={addOnSubmitCallbackModerationGuidelines}
            addOnSuccessCallbackModerationGuidelines={addOnSuccessCallbackModerationGuidelines}
            isMajorUpdate={isMajorUpdate}
            setIsMajorUpdate={setIsMajorUpdate}
          />
        </div>
      </div>
    </>
  );
};

export default MobileEditorBottomBar;
