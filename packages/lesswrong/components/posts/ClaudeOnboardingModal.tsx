"use client";
import React, { useEffect, useState } from "react";
import { useMutation } from "@apollo/client/react";
import classNames from "classnames";
import LWDialog from "../common/LWDialog";
import { ClaudeSparkIcon } from "../icons/claudeSparkIcon";
import CloudinaryImage2 from "../common/CloudinaryImage2";
import ForumIcon from "../common/ForumIcon";
import { gql } from "@/lib/generated/gql-codegen";
import { useTracking } from "@/lib/analyticsEvents";
import { useRefetchCurrentUser } from "../common/withUser";

const getClaudeAccessLinkMutation = gql(`
  mutation getClaudeAccessLink {
    getClaudeAccessLink
  }
`);

function getClaudeConfirmMessage(confirmUrl: string) {
  return `Please confirm that you can access the LessWrong API by running:\n\ncurl -X POST ${confirmUrl}`;
}

const ClaudeOnboardingModal = ({
  onClose,
  postId,
}: {
  onClose: () => void;
  postId: string;
}) => {
  const { captureEvent } = useTracking();
  const refetchCurrentUser = useRefetchCurrentUser();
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

  const claudeConfirmLink = confirmUrl
    ? `https://www.claude.ai/new?q=${encodeURIComponent(getClaudeConfirmMessage(confirmUrl))}`
    : null;

  return (
    <LWDialog maxWidth="md" open={true} onClose={handleClose}>
      <div className="w-[760px] px-[25px] py-6">
        <div className="mb-4 flex items-center gap-2 text-[16px] font-semibold">
          <ClaudeSparkIcon className="size-5" />
          Connect Claude to LessWrong
        </div>

        <div className="text-[15px] leading-[1.6] text-normal [&_a]:text-primary-main [&_code]:rounded-sm [&_code]:bg-grey-alpha/7 [&_code]:px-[5px] [&_code]:py-0.5 [&_code]:text-[13px] [&_li]:mb-3 [&_ol]:mx-0 [&_ol]:mt-0 [&_ol]:mb-4 [&_ol]:pl-5">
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
                className="mt-3 mr-auto mb-1 -ml-5 block rounded-[6px]"
              />
            </li>
            <li>
              {error ? (
                <span className="px-0 py-2 text-[14px] text-error-main">{error}</span>
              ) : (
                <>
                  After that, click the following button and send the message to
                  finalize the connection: <button
                    type="button"
                    className={classNames(
                      "mt-2.5 flex w-fit items-center gap-1.5 rounded-[8px] border-none bg-share-with-claude px-4 py-2 type-comment text-[13px] font-semibold text-always-white transition-all duration-150 hover:bg-share-with-claude-hover",
                      claudeConfirmLink ? "cursor-pointer" : "cursor-default opacity-50",
                    )}
                    disabled={!claudeConfirmLink}
                    onClick={() => {
                      if (!claudeConfirmLink) return;
                      captureEvent("claudeOnboardingConfirmClicked", { postId });
                      window.open(claudeConfirmLink, "_blank", "noopener,noreferrer");
                    }}
                  >
                    <ForumIcon icon="OpenInNew" className="[--icon-size:15px]" />
                    Confirm in Claude
                  </button>
                </>
              )}
            </li>
          </ol>
        </div>

        <div className="flex justify-end border-t border-grey-alpha/10 pt-4">
          <button type="button" className="flex h-9 cursor-pointer items-center gap-1.5 rounded-[8px] border-none bg-share-with-claude px-4 py-2 type-comment text-[13px] font-semibold text-always-white transition-all duration-150 hover:bg-share-with-claude-hover" onClick={handleClose}>
            Done
          </button>
        </div>
      </div>
    </LWDialog>
  );
};

export default ClaudeOnboardingModal;
