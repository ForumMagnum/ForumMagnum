"use client";

import React, { useCallback, useState } from 'react';
import classNames from 'classnames';
import { gql } from '@/lib/generated/gql-codegen';
import { useQuery } from '@/lib/crud/useQuery';
import { useMutation } from '@apollo/client/react';
import moment from '@/lib/moment-timezone';
import { useCurrentUser } from '../common/withUser';
import { userIsAdmin } from '@/lib/vulcan-users/permissions';
import { useNavigate } from '@/lib/routeUtil';
import ErrorAccessDenied from '../common/ErrorAccessDenied';
import Loading from '../vulcan-core/Loading';
import { useMessages } from '../common/withMessages';
import { RESEARCH_SCROLLBARS_CLASSES, RESEARCH_EYEBROW_CLASSES, RESEARCH_TEXT_INPUT_CLASSES, RESEARCH_PRIMARY_BUTTON_CLASSES } from '@/components/research/researchSharedStyles';

interface ResearchProjectSummary {
  _id: string;
  title: string | null;
  description: string | null;
  createdAt: string;
}

const ResearchProjectsListQuery = gql(`
  query ResearchProjectListQuery {
    researchProjects(selector: { default: {} }, limit: 100) {
      results {
        _id
        title
        description
        createdAt
      }
    }
  }
`);

const ResearchClaudeTokenStatusQuery = gql(`
  query ResearchClaudeTokenStatusQuery($userId: String!) {
    user(selector: { _id: $userId }) {
      result {
        _id
        hasClaudeCodeOAuthToken
      }
    }
  }
`);

const CreateResearchProjectMutation = gql(`
  mutation CreateResearchProject($title: String!, $description: String) {
    createResearchProject(data: { title: $title, description: $description }) {
      data {
        _id
        title
        description
        createdAt
      }
    }
  }
`);

const SetClaudeCodeOAuthTokenMutation = gql(`
  mutation ResearchSetClaudeCodeOAuthToken($token: String!) {
    setClaudeCodeOAuthToken(token: $token) {
      success
    }
  }
`);

const TOKEN_HINT = 'Run `claude setup-token` locally and paste the result.';

function getTokenSaveErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  return 'Failed to save Claude Code token.';
}

const ResearchProjectList = () => {
  const currentUser = useCurrentUser();
  const navigate = useNavigate();
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [creating, setCreating] = useState(false);
  const [replacingToken, setReplacingToken] = useState(false);
  const [tokenSavedThisSession, setTokenSavedThisSession] = useState(false);
  const [tokenSaveMessage, setTokenSaveMessage] = useState<string | null>(null);

  const { data, loading, refetch } = useQuery(ResearchProjectsListQuery, {
    fetchPolicy: 'cache-and-network',
  });
  const { data: tokenStatusData, refetch: refetchTokenStatus } = useQuery(
    ResearchClaudeTokenStatusQuery,
    {
      variables: { userId: currentUser?._id ?? '' },
      skip: !currentUser,
      fetchPolicy: 'cache-and-network',
    },
  );

  const [createProject] = useMutation(CreateResearchProjectMutation);

  const tokenIsSet = tokenSavedThisSession ||
    !!tokenStatusData?.user?.result?.hasClaudeCodeOAuthToken;

  const handleTokenSaved = useCallback(async () => {
    setTokenSavedThisSession(true);
    setTokenSaveMessage('Claude Code token saved.');
    setReplacingToken(false);
    try {
      await refetchTokenStatus();
    } catch {
      // The token was saved; leave the optimistic chip visible even if the status refresh fails.
    }
  }, [refetchTokenStatus]);

  if (!userIsAdmin(currentUser)) {
    return <ErrorAccessDenied />;
  }

  const projects = data?.researchProjects?.results ?? [];

  const handleCreate = async () => {
    if (!newTitle.trim() || creating) return;
    setCreating(true);
    try {
      const result = await createProject({
        variables: {
          title: newTitle.trim(),
          description: newDescription.trim() || null,
        },
      });
      const created = result.data?.createResearchProject?.data;
      if (created) {
        setNewTitle('');
        setNewDescription('');
        navigate(`/research/projects/${created._id}`);
      } else {
        await refetch();
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-research-canvas font-research-sans">
      <a className="fixed top-3.5 left-[18px] rounded-[6px] px-2 py-1 font-research-mono text-[11px] text-dim no-underline hover:bg-research-warm/5 hover:text-primary" href="/">← LessWrong</a>
      <div className={classNames(RESEARCH_SCROLLBARS_CLASSES, "min-h-0 flex-1 overflow-y-auto")}>
        <div className="mx-auto my-0 flex max-w-[640px] flex-col gap-7 px-6 pt-[11vh] pb-24">
          <div className="flex flex-col gap-1.5">
            <span className={RESEARCH_EYEBROW_CLASSES}>Research workspace</span>
            <h1 className="m-0 font-header text-[32px] font-normal text-primary">Projects</h1>
          </div>

          {(!tokenIsSet || replacingToken) && (
            <ClaudeCodeTokenSetup
              tokenIsSet={tokenIsSet}
              onCancel={() => setReplacingToken(false)}
              onSaved={handleTokenSaved}
            />
          )}

          <div className="flex items-start gap-2">
            <input
              className={classNames(RESEARCH_TEXT_INPUT_CLASSES, "flex-2")}
              name="research-project-title"
              placeholder="Project title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              disabled={creating}
              autoComplete="off"
            />
            <input
              className={classNames(RESEARCH_TEXT_INPUT_CLASSES, "flex-3")}
              name="research-project-description"
              placeholder="Description (optional)"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              disabled={creating}
              autoComplete="off"
            />
            <button
              type="button"
              className={RESEARCH_PRIMARY_BUTTON_CLASSES}
              onClick={handleCreate}
              disabled={creating || !newTitle.trim()}
            >
              {creating ? 'Creating…' : 'New project'}
            </button>
          </div>

          {loading && projects.length === 0 ? <Loading /> : null}
          {!loading && projects.length === 0 ? (
            <div className="px-2 py-5 text-[13px] text-dim italic">
              No research projects yet — create one above to get started.
            </div>
          ) : (
            <ul className="m-0 list-none border-t border-research-warm/7 p-0">
              {projects.map((project) => (
                <ProjectListItem
                  key={project._id}
                  project={project}
                  onOpen={() => navigate(`/research/projects/${project._id}`)}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
      {tokenIsSet && !replacingToken && (
        <ClaudeCodeTokenChip
          saveMessage={tokenSaveMessage}
          onReplaceClick={() => {
            setTokenSaveMessage(null);
            setReplacingToken(true);
          }}
        />
      )}
    </div>
  );
};

function ClaudeCodeTokenChip({
  saveMessage,
  onReplaceClick,
}: {
  saveMessage: string | null;
  onReplaceClick: () => void;
}) {
  return (
    <div className="fixed right-[18px] bottom-3.5 flex flex-col items-end gap-1.5">
      {saveMessage && <span className="font-research-mono text-[10.5px] text-primary-main">{saveMessage}</span>}
      <span className="inline-flex items-center gap-2 rounded-full border border-research-warm/10 bg-research-canvas px-2.5 py-1 font-research-mono text-[10.5px] text-dim">
        <span>claude token ✓</span>
        <button
          type="button"
          className="cursor-pointer border-none bg-transparent p-0 [font-family:inherit] text-[10.5px] text-research-warm/40 underline hover:text-primary"
          onClick={onReplaceClick}
        >replace</button>
      </span>
    </div>
  );
}

function ClaudeCodeTokenSetup({
  tokenIsSet,
  onCancel,
  onSaved,
}: {
  tokenIsSet: boolean;
  onCancel: () => void;
  onSaved: () => Promise<void>;
}) {
  const { flash } = useMessages();
  const [tokenDraft, setTokenDraft] = useState('');
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [setClaudeCodeOAuthToken] = useMutation(SetClaudeCodeOAuthTokenMutation);

  const handleSave = async () => {
    const value = tokenDraft.trim();
    if (!value || saving) return;
    if (/\s/.test(tokenDraft.trim())) {
      setTokenError('Token contains whitespace; copy without spaces or newlines.');
      return;
    }
    setTokenError(null);
    setSaving(true);
    let saved = false;
    try {
      await setClaudeCodeOAuthToken({ variables: { token: value } });
      flash({ messageString: 'Claude Code token saved.', type: 'success' });
      setTokenDraft('');
      saved = true;
    } catch (error) {
      setTokenError(getTokenSaveErrorMessage(error));
    } finally {
      setSaving(false);
    }
    if (saved) {
      await onSaved();
    }
  };

  return (
    <div className="flex flex-col gap-1 rounded-[12px] border border-research-warm/8 bg-research-canvas p-[18px] shadow-[0_1px_2px_light-dark(rgba(68,52,36,0.04),rgba(246,238,226,0.04))] [corner-shape:squircle]">
      <div className="mb-0.5 text-[14px] font-semibold text-primary">
        {tokenIsSet ? 'Replace Claude Code token' : 'Set up your Claude Code token'}
      </div>
      <div className="mb-3 text-[12.5px] leading-[1.45] text-dim">{TOKEN_HINT}</div>
      <div className="flex items-start gap-2">
        <input
          className={RESEARCH_TEXT_INPUT_CLASSES}
          type="password"
          name="research-claude-token"
          placeholder="Paste OAuth token"
          value={tokenDraft}
          onChange={(e) => {
            setTokenDraft(e.target.value);
            if (tokenError) setTokenError(null);
          }}
          disabled={saving}
          autoComplete="new-password"
          spellCheck={false}
        />
        {tokenIsSet && (
          <button
            type="button"
            className="inline-flex cursor-pointer appearance-none items-center justify-center gap-1.5 rounded-[10px] border border-research-warm/14 bg-research-canvas px-3.5 py-[7px] font-research-sans text-[13px] leading-[1.2] font-medium whitespace-nowrap text-primary transition-[border-color,background-color] duration-120 ease-standard [corner-shape:squircle] hover:border-research-warm/24 hover:bg-research-warm/3 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => { onCancel(); setTokenDraft(''); setTokenError(null); }}
            disabled={saving}
          >
            Cancel
          </button>
        )}
        <button
          type="button"
          className={RESEARCH_PRIMARY_BUTTON_CLASSES}
          onClick={handleSave}
          disabled={saving || !tokenDraft.trim()}
        >
          {saving ? 'Saving…' : 'Save token'}
        </button>
      </div>
      {tokenError && <div className="mt-1 text-[12px] text-error-main">{tokenError}</div>}
    </div>
  );
}

function ProjectListItem({
  project,
  onOpen,
}: {
  project: ResearchProjectSummary;
  onOpen: () => void;
}) {
  return (
    <li className="flex cursor-pointer items-baseline gap-3 rounded-[6px] border-b border-research-warm/7 px-2 py-[11px] hover:bg-research-warm/3" onClick={onOpen}>
      <span className="max-w-[55%] flex-none truncate font-serif text-[17px] font-semibold text-primary">{project.title}</span>
      <span className="min-w-0 flex-1 truncate text-[12.5px] text-dim">{project.description ?? ''}</span>
      <span className="flex-none font-research-mono text-[10.5px] text-research-warm/35">{moment(project.createdAt).format('MMM D')}</span>
    </li>
  );
}

export default ResearchProjectList;
