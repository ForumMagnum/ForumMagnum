import { useForumType } from '@/components/hooks/useForumType';
import React, { useState, useRef, useCallback } from 'react';
import LWDialog from '../../common/LWDialog';
import { DialogContent } from '../../widgets/DialogContent';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import ContentStyles from '../../common/ContentStyles';
import Loading from '../../vulcan-core/Loading';
import { focusLexicalEditorWhenReady } from '../../editor/focusLexicalEditor';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import LazyLexicalEditor from '@/components/editor/LazyLexicalEditor';
import { userGetDisplayName } from '@/lib/collections/users/helpers';
import { escapeHtml } from '@/lib/utils/sanitize';

const LLM_POLICY_VIOLATION_TEMPLATE_ID = "X2SzJuYxiF5GKBm3D";

const llmPolicyViolationTemplateQuery = gql(`
  query llmPolicyViolationTemplateQuery($selector: SelectorInput) {
    moderationTemplate(selector: $selector) {
      result {
        ...ModerationTemplateFragment
      }
    }
  }
`);

function buildAuthorMention(authorDisplayName: string, authorSlug: string): string {
  const profileUrl = `/users/${authorSlug}?mention=user`;
  return `<a href="${escapeHtml(profileUrl)}">@${escapeHtml(authorDisplayName)}</a>`;
}

function buildModComment(templateHtml: string, authorDisplayName: string, authorSlug: string): string {
  const authorMention = buildAuthorMention(authorDisplayName, authorSlug);
  return templateHtml.replace(/\{\{authorMention\}\}/g, () => authorMention);
}

const LlmPolicyViolationDialog = ({post, onClose, onSubmit}: {
  post: PostsList | SunshinePostsList,
  onClose: () => void,
  onSubmit: (modCommentHtml: string) => Promise<void>,
}) => {
  const { forumType } = useForumType();
  const editorContainerRef = useRef<HTMLDivElement>(null);

  const authorDisplayName = userGetDisplayName(post.user, forumType);
  const authorSlug = post.user?.slug ?? '';

  const { data: templateData, loading: templateLoading } = useQuery(llmPolicyViolationTemplateQuery, {
    variables: { selector: { _id: LLM_POLICY_VIOLATION_TEMPLATE_ID } },
    ssr: false,
  });

  const templateHtml = templateData?.moderationTemplate?.result?.contents?.html;
  const initialHtml = templateHtml ? buildModComment(templateHtml, authorDisplayName, authorSlug) : null;

  const [modCommentHtml, setModCommentHtml] = useState<string | null>(null);
  const effectiveHtml = modCommentHtml ?? initialHtml;

  const handleSubmit = useCallback(async () => {
    if (effectiveHtml) {
      await onSubmit(effectiveHtml);
      onClose();
    }
  }, [effectiveHtml, onSubmit, onClose]);

  return (
    <LWDialog open={true} onClose={onClose} maxWidth="md" fullWidth>
      <DialogContent>
        <div className="px-6 py-4">
          <div className="mb-3 text-[18px] font-semibold">LLM Policy Violation</div>
          <div className="mb-4 text-[14px] leading-[1.5] text-grey-700">
            This will unlist the post (accessible via link only), post a moderator comment,
            and unapprove the user so their future content requires review.
          </div>
          {(templateLoading || !initialHtml) ? (
            <div className="flex min-h-[200px] items-center justify-center">
              <Loading />
            </div>
          ) : (
            <div className="mb-4 min-h-[200px] rounded-[4px] border border-grey-300 p-2" ref={editorContainerRef}>
              <ContentStyles contentType='comment'>
                <LazyLexicalEditor
                  data={initialHtml}
                  placeholder="Enter mod comment..."
                  onChange={setModCommentHtml}
                  onReady={() => {
                    focusLexicalEditorWhenReady(editorContainerRef.current);
                  }}
                  commentEditor
                />
              </ContentStyles>
            </div>
          )}
          <div className="mt-3 flex justify-end gap-2">
            <Button onClick={onClose}>
              Cancel
            </Button>
            <Button
              className="bg-error-main text-always-white hover:bg-error-dark"
              onClick={handleSubmit}
              disabled={!effectiveHtml}
              variant="contained"
            >
              Unlist &amp; Comment
            </Button>
          </div>
        </div>
      </DialogContent>
    </LWDialog>
  );
};

export default LlmPolicyViolationDialog;
