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
import { breakpoints } from "@/lib/breakpoints";
import { getClassName } from '@/lib/jssStyles';

type SidebarMode = "publish" | "settings" | "sharing";

const MOBILE_BUTTON_SIZE = 38;

const styles = defineStyles("MobileEditorBottomBar", (theme: ThemeType) => ({
  bottomBar: {
    position: "fixed",
    bottom: 0,
    left: 0,
    right: 0,
    height: 56,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "0 12px",
    paddingBottom: "env(safe-area-inset-bottom, 0px)",
    gap: 8,
    background: theme.palette.panelBackground.default,
    borderTop: theme.palette.greyBorder("1px", 0.12),
    zIndex: theme.zIndexes.header - 1,
    [breakpoints.up("md")]: {
      display: "none",
    },
  },
  draftButton: {
    ...theme.typography.commentStyle,
    fontSize: 14,
    fontWeight: 500,
    background: "none",
    border: theme.palette.greyBorder("1px", 0.14),
    borderRadius: 8,
    padding: "8px 14px",
    color: theme.palette.greyAlpha(0.68),
    cursor: "pointer",
    "&:hover": {
      background: theme.palette.greyAlpha(0.04),
    },
    "&:disabled": {
      opacity: 0.45,
      cursor: "not-allowed",
    },
  },
  rightGroup: {
    display: "flex",
    alignItems: "center",
    gap: 8,
  },
  settingsButton: {
    width: 38,
    height: 38,
    borderRadius: 999,
    border: theme.palette.greyBorder("1px", 0.16),
    background: theme.palette.panelBackground.default,
    color: theme.palette.greyAlpha(0.75),
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    "&:hover": {
      color: theme.palette.greyAlpha(0.96),
      borderColor: theme.palette.greyAlpha(0.25),
    },
  },
  commentsButton: {
    // Positioning context for UnanchoredCommentsBadge
    position: "relative",
  },
  settingsButtonActive: {
    color: theme.palette.greyAlpha(0.98),
    borderColor: theme.palette.greyAlpha(0.34),
    background: theme.palette.greyAlpha(0.06),
  },
  publishButton: {
    ...theme.typography.commentStyle,
    fontSize: 14,
    fontWeight: 500,
    background: theme.palette.buttons.alwaysPrimary,
    color: theme.palette.text.alwaysWhite,
    border: "none",
    borderRadius: 8,
    padding: "8px 18px",
    cursor: "pointer",
    "&:hover": {
      background: theme.palette.primary.dark,
    },
    "&:disabled": {
      opacity: 0.45,
      cursor: "not-allowed",
    },
  },
  settingsIcon: {
    width: 18,
    height: 18,
  },
  // Editor mode selector (text dropdown, opens upward)
  modeSelector: {
    position: 'relative',
  },
  modeSelectorButton: {
    ...theme.typography.commentStyle,
    fontSize: 13,
    fontWeight: 500,
    display: 'flex',
    alignItems: 'center',
    gap: 3,
    height: MOBILE_BUTTON_SIZE,
    borderRadius: 999,
    border: theme.palette.greyBorder("1px", 0.16),
    background: theme.palette.panelBackground.default,
    color: theme.palette.greyAlpha(0.75),
    padding: '0 10px 0 12px',
    cursor: 'pointer',
  },
  modeSelectorButtonDisconnected: {
    borderColor: theme.palette.warning.main,
    color: theme.palette.warning.main,
  },
  modeSelectorChevron: {
    width: 14,
    height: 14,
    transition: 'transform 0.2s ease',
  },
  modeSelectorChevronOpen: {
    transform: 'rotate(180deg)',
  },
  modeSelectorMenu: {
    position: 'absolute',
    bottom: '100%',
    left: 0,
    marginBottom: 6,
    background: theme.palette.panelBackground.default,
    borderRadius: 8,
    boxShadow: `0 2px 12px ${theme.palette.boxShadowColor(0.15)}`,
    border: theme.palette.greyBorder("1px", 0.1),
    overflow: 'hidden',
    minWidth: 150,
  },
  modeSelectorMenuItem: {
    ...theme.typography.commentStyle,
    fontSize: 13,
    fontWeight: 500,
    display: 'flex',
    alignItems: 'center',
    width: '100%',
    padding: '10px 14px',
    background: 'none',
    border: 'none',
    color: theme.palette.greyAlpha(0.65),
    cursor: 'pointer',
  },
  modeSelectorMenuItemActive: {
    color: theme.palette.primary.main,
    fontWeight: 600,
  },

  // Bottom sheet
  sheetOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: theme.palette.greyAlpha(0.5),
    zIndex: theme.zIndexes.drawer,
    opacity: 0,
    transition: "opacity 0.3s ease-in-out",
    pointerEvents: "none",
    [breakpoints.up("lg")]: {
      display: "none",
    },
  },
  sheetOverlayVisible: {
    opacity: 1,
    pointerEvents: "auto",
  },
  sheetOverlayWithoutTransition: {
    transition: "none",
  },
  sheetPanel: {
    position: "fixed",
    bottom: 0,
    left: 0,
    right: 0,
    background: theme.palette.panelBackground.default,
    borderRadius: "8px 8px 0 0",
    maxHeight: "85vh",
    overflowY: "auto",
    WebkitOverflowScrolling: "touch",
    transform: "translateY(100%)",
    transition: "transform 0.3s ease-out",
    zIndex: theme.zIndexes.drawer + 1,
    paddingBottom: "env(safe-area-inset-bottom, 0px)",
    [breakpoints.up("lg")]: {
      display: "none",
    },
  },
  sheetPanelOpen: {
    transform: "translateY(0)",
  },
  sheetPanelWithoutTransition: {
    transition: "none",
  },
  sheetTabs: {
    display: "flex",
    borderBottom: theme.palette.greyBorder("1px", 0.1),
    padding: "0 16px",
  },
  sheetTab: {
    ...theme.typography.commentStyle,
    fontSize: 13,
    fontWeight: 500,
    padding: "10px 16px",
    color: theme.palette.greyAlpha(0.5),
    background: "none",
    border: "none",
    borderBottom: "2px solid transparent",
    cursor: "pointer",
    transition: "color 0.15s ease, border-color 0.15s ease",
    "&:hover": {
      color: theme.palette.greyAlpha(0.75),
    },
  },
  sheetTabActive: {
    color: theme.palette.greyAlpha(0.9),
    borderBottomColor: theme.palette.primary.main,
  },
  sheetContent: {
    padding: "12px 0 24px",

    // ── Override sidebar root: flat, full-width, proper padding ──
    [`& .${getClassName<EditorSettingsSidebarStyles>("EditorSettingsSidebar", "root")}`]: {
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
    [`& .${getClassName<EditorSettingsSidebarStyles>("EditorSettingsSidebar", "socialPreviewCardTitle")}`]: {
      marginTop: 4,
    },
  },
}));

export type MobileEditorBottomBarStyles = typeof styles;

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
    if (e.target === e.currentTarget && e.propertyName === "transform") {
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
            <div className={classes.bottomBar}>
              <button
                type="submit"
                className={classes.draftButton}
                disabled={disabled}
                onClick={() => form.setFieldValue("draft", true)}
              >
                {getDraftLabel({ draft })}
              </button>
              <div className={classes.rightGroup}>
                {showModeSelector && (
                  <div ref={modeSelectorRef} className={classes.modeSelector}>
                    <button
                      type="button"
                      className={classNames(
                        classes.modeSelectorButton,
                        !editorModeContext.isConnected && classes.modeSelectorButtonDisconnected,
                      )}
                      onClick={() => setModeExpanded(v => !v)}
                    >
                      {editorModeLabels[editorModeContext.userMode]}
                      <ForumIcon
                        icon="ThickChevronDown"
                        className={classNames(
                          classes.modeSelectorChevron,
                          modeExpanded && classes.modeSelectorChevronOpen,
                        )}
                      />
                    </button>
                    {modeExpanded && (
                      <div className={classes.modeSelectorMenu}>
                        {availableModes.map(mode => (
                          <button
                            key={mode}
                            type="button"
                            className={classNames(
                              classes.modeSelectorMenuItem,
                              mode === editorModeContext.userMode && classes.modeSelectorMenuItemActive,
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
                      classes.settingsButton,
                      classes.commentsButton,
                      showComments && classes.settingsButtonActive,
                    )}
                    onClick={() => {
                      setSidebarPanel(null);
                      closeSheet();
                      setShowComments((v) => !v);
                    }}
                  >
                    <ForumIcon icon="Comment" className={classes.settingsIcon} />
                    <UnanchoredCommentsBadge />
                  </button>
                )}
                <button
                  type="button"
                  className={classNames(
                    classes.settingsButton,
                    sheetOpen && classes.settingsButtonActive,
                  )}
                  onClick={() => sheetOpen ? closeSheet() : openSheet()}
                >
                  <ForumIcon icon="Settings" className={classes.settingsIcon} />
                </button>
                {isRejected ? <button
                  type="button"
                  className={classes.publishButton}
                  onClick={() => navigate(postGetRejectionReviewUrl(form.state.values._id))}
                >
                  Request Review
                </button> : <button
                  type="submit"
                  className={classes.publishButton}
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
          classes.sheetOverlay,
          !transitionsEnabled && classes.sheetOverlayWithoutTransition,
          sheetOpen && classes.sheetOverlayVisible,
        )}
        onClick={closeSheet}
      />

      {/* Bottom sheet panel */}
      <div
        className={classNames(
          classes.sheetPanel,
          !transitionsEnabled && classes.sheetPanelWithoutTransition,
          sheetOpen && classes.sheetPanelOpen,
        )}
        onTransitionEnd={handleSheetTransitionEnd}
      >
        <div className={classes.sheetTabs}>
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={classNames(
                classes.sheetTab,
                activeTab === tab.key && classes.sheetTabActive,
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
