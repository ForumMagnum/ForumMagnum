'use client';

import React from 'react';
import classNames from 'classnames';
import { gql } from '@/lib/generated/gql-codegen';
import { useQuery } from '@/lib/crud/useQuery';
import { formatSuggestionSummary } from '../editor/lexicalPlugins/suggestedEdits/suggestionSummaryUtils';
import { type Thread } from '../lexical/commenting';
import { useProjectCommentThreads } from './useProjectCommentThreads';

const ProjectCommentsDocumentsQuery = gql(`
  query ProjectCommentsDocumentsQuery($projectId: String!) {
    researchDocuments(selector: { byProject: { projectId: $projectId } }, limit: 200) {
      results { _id title }
    }
  }
`);

function isOpenThread(thread: Thread): boolean {
  return (thread.status ?? 'open') === 'open';
}

/**
 * Deleting a comment replaces it with a `deleted: true` placeholder rather
 * than removing the thread, so a thread can be all-placeholders while still
 * "open" — nothing worth listing.
 */
function hasVisibleComments(thread: Thread): boolean {
  return thread.comments.some((comment) => !comment.deleted);
}

/** The thread's first visible comment, rendered as a one-line summary. */
function threadPreviewText(thread: Thread): string {
  const firstComment = thread.comments.find((comment) => !comment.deleted);
  if (!firstComment) return '';
  if (firstComment.commentKind === 'suggestionSummary') {
    return formatSuggestionSummary(firstComment.content);
  }
  return firstComment.content;
}

/**
 * Project-wide comment/suggestion overview for the research workspace's
 * Comments tab: live thread lists for every document in the project (the
 * active document is excluded — its threads render in the docked panel
 * above). Clicking a document's group navigates to it.
 */
const ProjectCommentsList = ({ projectId, activeDocumentId, onSelectDocument }: {
  projectId: string;
  activeDocumentId: string | null;
  onSelectDocument: (documentId: string) => void;
}) => {
  const { data, loading } = useQuery(ProjectCommentsDocumentsQuery, {
    variables: { projectId },
    fetchPolicy: 'cache-and-network',
  });
  const documents = data?.researchDocuments?.results ?? [];

  // The active document's threads render in the docked panel, which holds
  // its own live connection — no need to subscribe to it here too.
  const threadsByDocument = useProjectCommentThreads(
    documents.filter((doc) => doc._id !== activeDocumentId).map((doc) => doc._id),
  );

  const groups = documents
    .filter((doc) => doc._id !== activeDocumentId)
    .map((doc) => ({
      document: doc,
      openThreads: (threadsByDocument.get(doc._id) ?? [])
        .filter((thread) => isOpenThread(thread) && hasVisibleComments(thread)),
    }))
    .filter((group) => group.openThreads.length > 0);

  const rootClassName = classNames(
    "overflow-y-auto border-grey-alpha/8",
    // With no active document there's no panel above — this list is the whole
    // tab body.
    activeDocumentId ? "max-h-[45%] flex-none border-t" : "flex-1",
  );

  if (groups.length === 0) {
    if (activeDocumentId || (loading && !data)) {
      return null;
    }
    return <div className={rootClassName}>
      <div className="px-3.5 py-4 text-[13px] text-dim">No comments in this project yet.</div>
    </div>;
  }

  return (
    <div className={rootClassName}>
      <div className="px-3.5 pt-2.5 pb-1 text-[11px] font-semibold tracking-[0.07em] text-research-warm/50 uppercase">
        {activeDocumentId ? 'Other documents' : 'All documents'}
      </div>
      {groups.map(({ document, openThreads }) => (
        <div
          key={document._id}
          className="cursor-pointer px-0 py-1.5 hover:bg-research-warm/4 [&+&]:border-t [&+&]:border-grey-alpha/8"
          onClick={() => onSelectDocument(document._id)}
        >
          <div className="px-3.5 py-0.5 text-[13px] font-semibold text-primary">
            {document.title ?? 'Untitled document'}
          </div>
          {openThreads.map((thread) => {
            const replyCount = thread.comments.filter((comment) => !comment.deleted).length - 1;
            return (
              <div key={thread.id} className="px-3.5 py-1">
                {thread.quote && <div className="truncate border-l-2 border-grey-alpha/15 pl-2 text-[12px] text-research-warm/55">{thread.quote}</div>}
                <div className="line-clamp-2 text-[13px] text-primary">{threadPreviewText(thread)}</div>
                {replyCount > 0 && (
                  <div className="text-[11px] text-research-warm/50">
                    {replyCount} {replyCount === 1 ? 'reply' : 'replies'}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export default ProjectCommentsList;
