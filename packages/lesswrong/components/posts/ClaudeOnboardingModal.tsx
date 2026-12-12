"use client";
import React, { useEffect, useState } from "react";
import { useMutation } from "@apollo/client/react";
import classNames from "classnames";
import LWDialog from "../common/LWDialog";
import { defineStyles } from "@/components/hooks/defineStyles";
import { useStyles } from "@/components/hooks/useStyles";
import { ClaudeSparkIcon } from "../icons/claudeSparkIcon";
import CloudinaryImage2 from "../common/CloudinaryImage2";
import ForumIcon from "../common/ForumIcon";
import { gql } from "@/lib/generated/gql-codegen";
import { useTracking } from "@/lib/analyticsEvents";
import { useRefetchCurrentUser } from "../common/withUser";
import { useMessages } from "../common/withMessages";
import { CopyToClipboard } from "react-copy-to-clipboard";

const styles = defineStyles("ClaudeOnboardingModal", (theme: ThemeType) => ({
  content: {
    padding: "24px 25px",
    width: 760,
  },
  title: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    ...theme.typography.commentStyle,
    fontSize: 16,
    fontWeight: 600,
    marginBottom: 16,
  },
  claudeIcon: {
    width: 20,
    height: 20,
  },
  targetToggle: {
    display: "flex",
    gap: 4,
    marginBottom: 16,
    padding: 3,
    width: "fit-content",
    borderRadius: 8,
    background: theme.palette.greyAlpha(0.05),
  },
  targetOption: {
    padding: "6px 12px",
    borderRadius: 6,
    border: "none",
    background: "transparent",
    cursor: "pointer",
    ...theme.typography.commentStyle,
    fontSize: 13,
    color: theme.palette.grey[600],
  },
  targetOptionSelected: {
    background: theme.palette.panelBackground.default,
    color: theme.palette.text.normal,
    fontWeight: 600,
    boxShadow: `0 1px 2px ${theme.palette.boxShadowColor(0.1)}`,
  },
  agentMessage: {
    margin: "8px 0",
    padding: "10px 12px",
    background: theme.palette.greyAlpha(0.05),
    borderRadius: 6,
    fontFamily: theme.typography.code.fontFamily,
    fontSize: 13,
    lineHeight: "1.5",
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
  },
  instructions: {
    ...theme.typography.commentStyle,
    fontSize: 15,
    lineHeight: "1.6",
    color: theme.palette.text.normal,
    "& ol": {
      paddingLeft: 20,
      margin: "0 0 16px 0",
    },
    "& li": {
      marginBottom: 12,
    },
    "& a": {
      color: theme.palette.primary.main,
    },
    "& code": {
      background: theme.palette.greyAlpha(0.07),
      padding: "2px 5px",
      borderRadius: 3,
      fontSize: 13,
    },
  },
  claudeButton: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    padding: "8px 16px",
    borderRadius: 8,
    border: "none",
    background: theme.palette.buttons.shareWithClaude,
    cursor: "pointer",
    ...theme.typography.commentStyle,
    fontSize: 13,
    fontWeight: 600,
    color: theme.palette.text.alwaysWhite,
    transition: "all 0.15s ease",
    "&:hover": {
      background: theme.palette.buttons.shareWithClaudeHover,
    },
  },
  claudeButtonIcon: {
    fontSize: 15,
  },
  claudeButtonDisabled: {
    opacity: 0.5,
    cursor: "default",
  },
  confirmButton: {
    width: "fit-content",
    marginTop: 10,
  },
  doneButton: {
    height: 36,
  },
  screenshot: {
    display: "block",
    margin: "12px auto 4px",
    marginLeft: -20,
    borderRadius: 6,
  },
  loading: {
    ...theme.typography.commentStyle,
    fontSize: 14,
    color: theme.palette.grey[600],
    padding: "8px 0",
  },
  error: {
    ...theme.typography.commentStyle,
    fontSize: 14,
    color: theme.palette.error.main,
    padding: "8px 0",
  },
  footer: {
    display: "flex",
    justifyContent: "flex-end",
    paddingTop: 16,
    borderTop: theme.palette.greyBorder("1px", 0.1),
  },
}));

const getClaudeAccessLinkMutation = gql(`
  mutation getClaudeAccessLink {
    getClaudeAccessLink
  }
`);

type OnboardingTarget = "claudeAi" | "agent";

interface OnboardingInstructionsProps {
  confirmUrl: string | null;
  error: string | null;
  postId: string;
}

function getClaudeConfirmMessage(confirmUrl: string) {
  return `Please confirm that you can access the LessWrong API by running:\n\ncurl -X POST ${confirmUrl}`;
}

function getAgentSetupMessage(confirmUrl: string) {
  return `Documentation for the LessWrong API is at https://www.lesswrong.com/api/SKILL.md. ${getClaudeConfirmMessage(confirmUrl)}`;
}

function ClaudeAiInstructions({ confirmUrl, error, postId }: OnboardingInstructionsProps) {
  const classes = useStyles(styles);
  const { captureEvent } = useTracking();
  const claudeConfirmLink = confirmUrl
    ? `https://www.claude.ai/new?q=${encodeURIComponent(getClaudeConfirmMessage(confirmUrl))}`
    : null;

  return (
    <ol>
      <li>
        Open your{" "}
        <a
          href="https://claude.ai/settings/capabilities#code-execution"
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => captureEvent("claudeOnboardingSettingsClicked", { postId })}
        >
          Claude settings
        </a>
        , ensure "Allow network egress" is toggled on, and add{" "}
        <code>www.lesswrong.com</code> to "Additional allowed
        domains".
        <CloudinaryImage2
          publicId="claude_onboarding_orange_wswu5o"
          width={710}
          className={classes.screenshot}
        />
      </li>
      <li>
        {error ? (
          <span className={classes.error}>{error}</span>
        ) : (
          <>
            After that, click the following button and send the message to
            finalize the connection: <button
              type="button"
              className={classNames(classes.claudeButton, classes.confirmButton, !claudeConfirmLink && classes.claudeButtonDisabled)}
              disabled={!claudeConfirmLink}
              onClick={() => {
                if (!claudeConfirmLink) return;
                captureEvent("claudeOnboardingConfirmClicked", { postId });
                window.open(claudeConfirmLink, "_blank", "noopener,noreferrer");
              }}
            >
              <ForumIcon icon="OpenInNew" className={classes.claudeButtonIcon} />
              Confirm in Claude
            </button>
          </>
        )}
      </li>
    </ol>
  );
}

function AgentInstructions({ confirmUrl, error, postId }: OnboardingInstructionsProps) {
  const classes = useStyles(styles);
  const { captureEvent } = useTracking();
  const { flash } = useMessages();

  if (error) {
    return <div className={classes.error}>{error}</div>;
  }
  if (!confirmUrl) {
    return <div className={classes.loading}>Generating confirmation link…</div>;
  }

  const agentMessage = getAgentSetupMessage(confirmUrl);

  return (
    <ol>
      <li>
        Send this message to Claude Code or whichever agent you're using. The
        agent needs network access to <code>www.lesswrong.com</code>.
        <div className={classes.agentMessage}>{agentMessage}</div>
        <CopyToClipboard
          text={agentMessage}
          onCopy={() => {
            captureEvent("claudeOnboardingAgentMessageCopied", { postId });
            flash("Message copied");
          }}
        >
          <button type="button" className={classNames(classes.claudeButton, classes.confirmButton)}>
            <ForumIcon icon="Copy" className={classes.claudeButtonIcon} />
            Copy message
          </button>
        </CopyToClipboard>
      </li>
      <li>
        To have the agent work on this post, give it the post's link from the
        "Share link" or "Copy link" button in the Sharing section.
      </li>
    </ol>
  );
}

const ClaudeOnboardingModal = ({
  onClose,
  postId,
}: {
  onClose: () => void;
  postId: string;
}) => {
  const classes = useStyles(styles);
  const refetchCurrentUser = useRefetchCurrentUser();
  const [target, setTarget] = useState<OnboardingTarget>("claudeAi");
  const [confirmUrl, setConfirmUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [getLink] = useMutation(getClaudeAccessLinkMutation);

  const handleClose = () => {
    onClose();
    void refetchCurrentUser();
  };

  useEffect(() => {
    void getLink().then((result) => {
      const link = result.data?.getClaudeAccessLink;
      if (link) {
        setConfirmUrl(link);
      } else {
        setError("Failed to generate confirmation link. Please try again.");
      }
    }).catch((e) => {
      setError(e.message ?? "Failed to generate confirmation link.");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <LWDialog maxWidth="md" open={true} onClose={handleClose}>
      <div className={classes.content}>
        <div className={classes.title}>
          <ClaudeSparkIcon className={classes.claudeIcon} />
          Connect Claude to LessWrong
        </div>

        <div className={classes.targetToggle}>
          <button
            type="button"
            className={classNames(classes.targetOption, target === "claudeAi" && classes.targetOptionSelected)}
            onClick={() => setTarget("claudeAi")}
          >
            Claude.ai
          </button>
          <button
            type="button"
            className={classNames(classes.targetOption, target === "agent" && classes.targetOptionSelected)}
            onClick={() => setTarget("agent")}
          >
            Claude Code or another agent
          </button>
        </div>

        <div className={classes.instructions}>
          {target === "claudeAi"
            ? <ClaudeAiInstructions confirmUrl={confirmUrl} error={error} postId={postId} />
            : <AgentInstructions confirmUrl={confirmUrl} error={error} postId={postId} />}
        </div>

        <div className={classes.footer}>
          <button type="button" className={classNames(classes.claudeButton, classes.doneButton)} onClick={handleClose}>
            Done
          </button>
        </div>
      </div>
    </LWDialog>
  );
};

export default ClaudeOnboardingModal;
