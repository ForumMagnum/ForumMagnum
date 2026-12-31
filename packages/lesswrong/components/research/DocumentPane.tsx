"use client";

import React, { useCallback, useMemo, useState } from 'react';
import { gql } from '@/lib/generated/gql-codegen';
import { useQuery } from '@/lib/crud/useQuery';
import { useMutation, useApolloClient } from '@apollo/client/react';
import { pollForConversationTitle, ProjectSidebarQuery } from './projectSidebarQuery';
import { useStyles } from '../hooks/useStyles';
import { researchEditorNodes } from './lexical/researchEditorNodes';
import { ResearchEditorPlugins } from './lexical/ResearchEditorPlugins';
import {
  ResearchEditorProvider,
  ResearchNavigationProvider,
  PendingConversationsProvider,
  type FireQueryResult,
  type FireDocumentQueryArgs,
  type PendingConversation,
  type ResearchEditorEnvironment,
  type ResearchNavigationContextValue,
} from './lexical/ResearchEditorContext';
import Loading from '../vulcan-core/Loading';
import LexicalEditor from '../editor/LexicalEditor';
import { researchDocumentStyles } from '../common/ContentStylesValues';
import classNames from 'classnames';
import {
  ResearchCommentsMarginHostProvider,
  type ResearchCommentsMarginHost,
} from './lexical/researchCommentsMarginContext';

interface DocumentPaneProps {
  projectId: string;
  documentId: string | null;
  openConversation: (conversationId: string) => void;
  onSelectDocument: (documentId: string) => void;
}

const ResearchDocumentQuery = gql(`
  query ResearchDocumentQuery($documentId: String!) {
    researchDocument(selector: { _id: $documentId }) {
      result {
        _id
        title
        contents {
          html
          originalContents {
            type
            data
          }
        }
      }
    }
  }
`);

const FireDocumentConversationMutation = gql(`
  mutation FireDocumentConversation(
    $conversationId: String!
    $projectId: String!
    $activeDocumentId: String!
    $promptHtml: String!
    $baseEnvironmentId: String
    $runtime: String
  ) {
    fireResearchConversation(
      input: {
        conversationId: $conversationId
        projectId: $projectId
        kind: document
        activeDocumentId: $activeDocumentId
        promptHtml: $promptHtml
        baseEnvironmentId: $baseEnvironmentId
        runtime: $runtime
      }
    ) {
      conversationId
    }
  }
`);

const EMPTY_CLASSES = "flex flex-1 items-center justify-center text-[14px] text-dim";

function ResearchDocumentBody({ className, children }: { className: string, children: React.ReactNode }) {
  const classes = useStyles(researchDocumentStyles);
  return <div className={classNames(className, classes.researchDocumentBody, "content")}>{children}</div>;
}

const DocumentPane = ({ projectId, documentId, openConversation, onSelectDocument }: DocumentPaneProps) => {
  const apolloClient = useApolloClient();
  const [commentsMarginEl, setCommentsMarginEl] = useState<HTMLDivElement | null>(null);
  const [openThreadCount, setOpenThreadCount] = useState(0);
  const commentsMarginHost = useMemo<ResearchCommentsMarginHost>(() => ({
    portalContainer: commentsMarginEl,
    setOpenThreadCount,
  }), [commentsMarginEl]);
  const [fireConversation] = useMutation(FireDocumentConversationMutation, {
    refetchQueries: [ProjectSidebarQuery],
  });

  const { data, loading } = useQuery(ResearchDocumentQuery, {
    variables: { documentId: documentId ?? '' },
    skip: !documentId,
    fetchPolicy: 'cache-and-network',
  });

  const documentRecord = data?.researchDocument?.result;

  const [pendingConversations, setPendingConversations] = useState<ReadonlyMap<string, PendingConversation>>(new Map<string, PendingConversation>());

  const fireDocumentQuery = useCallback(
    async (args: FireDocumentQueryArgs): Promise<FireQueryResult> => {
      if (!documentId) {
        throw new Error('Cannot fire query: no document loaded');
      }
      setPendingConversations((prev) => {
        const next = new Map(prev);
        next.set(args.conversationId, { promptHtml: args.promptHtml });
        return next;
      });
      try {
        const result = await fireConversation({
          variables: {
            conversationId: args.conversationId,
            projectId,
            activeDocumentId: args.documentId,
            promptHtml: args.promptHtml,
            baseEnvironmentId: args.baseEnvironmentId,
            runtime: args.runtime,
          },
        });
        const conversationId = result.data?.fireResearchConversation?.conversationId;
        if (!conversationId) {
          throw new Error('fireResearchConversation returned no conversationId');
        }
        void pollForConversationTitle(apolloClient, projectId, conversationId);
        return { conversationId };
      } finally {
        setPendingConversations((prev) => {
          if (!prev.has(args.conversationId)) return prev;
          const next = new Map(prev);
          next.delete(args.conversationId);
          return next;
        });
      }
    },
    [projectId, documentId, fireConversation, apolloClient],
  );

  const researchEditorEnvironment = useMemo<ResearchEditorEnvironment | null>(() => {
    if (!documentId) return null;
    return { documentId, projectId, fireDocumentQuery };
  }, [documentId, projectId, fireDocumentQuery]);

  const researchNavigationContext = useMemo<ResearchNavigationContextValue | null>(() => {
    if (!documentId) return null;
    return {
      navigateToDocument: onSelectDocument,
      openConversation,
      host: { kind: 'document', documentId },
    };
  }, [documentId, onSelectDocument, openConversation]);

  if (!documentId) {
    return (
      <div className={EMPTY_CLASSES}>
        Select a document from the sidebar, or create a new one.
      </div>
    );
  }

  if (loading && !documentRecord) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loading />
      </div>
    );
  }

  if (!documentRecord || !researchEditorEnvironment || !researchNavigationContext) {
    return <div className={EMPTY_CLASSES}>Document not found.</div>;
  }

  return (
    <div className="flex h-full flex-col">
      <ResearchDocumentBody className={classNames(
        // Editor-content typography (sizing of paragraphs, headings, lists, etc.,
        // plus placeholder positioning) lives in `researchDocumentStyles` in
        // ContentStylesValues, scoped under `[data-lexical-editor]`
        // so it doesn't leak onto floating menus or popovers inside this wrap.
        "relative flex-1 overflow-auto",
        // The rootComment guard keeps this off the margin-card reply composers,
        // which portal inside this wrap and render exactly when threads are open;
        // :where() for the same specificity-tie reason as in ContentStylesValues.
        // Pin the left edge at the centered no-comments offset, where 824px is
        // RESEARCH_DOC_EDITOR_MAX_WIDTH. The right margin is the comment cards'
        // width and offset (w-[300px] and right-4, below) plus a gap of 24px.
        openThreadCount > 0 && "[&_[contenteditable='true']:not(.research-query-input-content):not(.research-chat-composer_*):not(:where(.LexicalContentEditable-rootComment))]:mr-[340px] [&_[contenteditable='true']:not(.research-query-input-content):not(.research-chat-composer_*):not(:where(.LexicalContentEditable-rootComment))]:ml-[max(0px,calc((100%_-_824px)_/_2))]",
      )}>
        <ResearchNavigationProvider value={researchNavigationContext}>
          <ResearchEditorProvider environment={researchEditorEnvironment}>
            <PendingConversationsProvider value={pendingConversations}>
              <ResearchCommentsMarginHostProvider value={commentsMarginHost}>
                <LexicalEditor
                  data={documentRecord.contents?.html ?? ''}
                  placeholder="Start writing..."
                  collectionName="ResearchDocuments"
                  documentId={documentId}
                  fieldName="contents"
                  accessLevel="edit"
                  extraNodes={researchEditorNodes}
                  disableMentions
                >
                  <ResearchEditorPlugins projectId={projectId} />
                </LexicalEditor>
              </ResearchCommentsMarginHostProvider>
            </PendingConversationsProvider>
          </ResearchEditorProvider>
        </ResearchNavigationProvider>
        <div ref={setCommentsMarginEl} className="pointer-events-none absolute top-11 right-4 z-2 h-0 w-[300px] overflow-visible" />
      </ResearchDocumentBody>
    </div>
  );
};

export default DocumentPane;
