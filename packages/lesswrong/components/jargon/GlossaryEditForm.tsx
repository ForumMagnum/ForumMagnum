import React, { useState } from 'react';
import { useMutation } from "@apollo/client/react";
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import classNames from 'classnames';
import TextField from '@/lib/vendor/@material-ui/core/src/TextField';
import JargonEditorRow, { jargonFormStyles } from './JargonEditorRow';
import { useJargonCounts } from '@/components/hooks/useJargonCounts';
import Checkbox from '@/lib/vendor/@material-ui/core/src/Checkbox';
import { useLocalStorageState } from '../hooks/useLocalStorageState';
import { JargonTermForm } from './JargonTermForm';
import { EditablePost } from '@/lib/collections/posts/helpers';
import LoadMore from "../common/LoadMore";
import Loading from "../vulcan-core/Loading";
import LWTooltip from "../common/LWTooltip";
import Row from "../common/Row";
import MetaInfo from "../common/MetaInfo";
import EditUserJargonSettings from "./EditUserJargonSettings";
import ForumIcon from "../common/ForumIcon";
import { gql } from "@/lib/generated/gql-codegen";
import { useQueryWithLoadMore } from '@/components/hooks/useQueryWithLoadMore';
import { defaultExampleAltTerm, defaultExampleDefinition, defaultExamplePost, defaultExampleTerm, defaultGlossaryPrompt, JARGON_LLM_MODEL } from '@/lib/collections/jargonTerms/constants';
import { useStyles } from '../hooks/useStyles';

const JargonTermsMultiQuery = gql(`
  query multiJargonTermGlossaryEditFormQuery($selector: JargonTermSelector, $limit: Int, $enableTotal: Boolean) {
    jargonTerms(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...JargonTerms
      }
      totalCount
    }
  }
`);

const JargonTermsUpdateMutation = gql(`
  mutation updateJargonTermGlossaryEditForm1($selector: SelectorInput!, $data: UpdateJargonTermDataInput!) {
    updateJargonTerm(selector: $selector, data: $data) {
      data {
        ...JargonTerms
      }
    }
  }
`);

const PostsEditUpdateMutation = gql(`
  mutation updatePostGlossaryEditForm($selector: SelectorInput!, $data: UpdatePostDataInput!) {
    updatePost(selector: $selector, data: $data) {
      data {
        ...PostsEdit
      }
    }
  }
`);

export const JARGON_LLM_MODEL_TITLE = JARGON_LLM_MODEL.toUpperCase()

export const defaultExampleLateX = `Now for the question: under what conditions on agent 1's latent(s) (Lambda^1) can we *guarantee* that (Lambda^1) is expressible in terms of (Lambda^2), no matter what generative model agent 2 uses (so long as the agents agree on the predictive distribution (P[X]))? In particular, let's require that (Lambda^1) be a function of (Lambda^2). (Note that we'll weaken this later.) So, when is (Lambda^1) *guaranteed* to be a function of (Lambda^2), for *any* generative model (M_2) which agrees on the predictive distribution (P[X])? Or, worded in terms of latents: when is (Lambda^1) *guaranteed* to be a function of (Lambda^2), for *any* latent(s) (Lambda^2) which account for all interactions between features in the predictive distribution (P[X])?`;

export interface ExampleJargonGlossaryEntry {
  term: string;
  altTerms: string[];
  htmlContent: string;
}

export const defaultExampleGlossary: { glossaryItems: ExampleJargonGlossaryEntry[] } = {
  glossaryItems: [
    {
      "term": defaultExampleTerm,
      "altTerms": [defaultExampleAltTerm],
      "htmlContent": defaultExampleDefinition
    },
  ]
};

const HEADER_BUTTON_CLASSES = "gap-2 p-3 text-[1.1rem] hover:opacity-65";
const DISABLED_CLASSES = "cursor-not-allowed text-grey-500 opacity-30";

/*
  Returns the number of rows that are effectively visible in the glossary, to determine whether to show the "Expand" button.
*/
const getRowCount = (showDeletedTerms: boolean, nonDeletedTerms: JargonTerms[], deletedTerms: JargonTerms[]) => {
  let rowCount = nonDeletedTerms.length // all non-deleted terms straightforwardly take up one row
  if (showDeletedTerms) {
    rowCount += deletedTerms.length + 1 // +1 for the "Show hidden terms" button row, and the deleted terms themselves
  } else {
    rowCount += deletedTerms.length > 0 ? 1 : 0 // +1 for the "Show hidden terms" button row
  }
  return rowCount;
}

export const GlossaryEditForm = ({ document, showTitle = true }: {
  document: Pick<EditablePost, '_id' | 'generateDraftJargon' | 'contents' | 'userId' | 'draft'>,
  showTitle?: boolean,
}) => {
  const jargonFormClasses = useStyles(jargonFormStyles);
  const [updatePost] = useMutation(PostsEditUpdateMutation);

  const updatePostAutoGenerate = (autoGenerate: boolean) => {
    void updatePost({
      variables: {
        selector: { _id: document._id },
        data: { generateDraftJargon: autoGenerate }
      }
    });
  }

  const [formCollapsed, setFormCollapsed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showDeletedTerms, setShowDeletedTerms] = useState(false);
  const [generatedOnce, setGeneratedOnce] = useState(false);
  const [showNewJargonTermForm, setShowNewJargonTermForm] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState(false);

  const { userId } = document;

  const getPromptExampleStorageKey = (key: string) => `${userId}_${key}`;

  const { glossaryPrompt, setGlossaryPrompt } = useLocalStorageState("glossaryPrompt", getPromptExampleStorageKey, defaultGlossaryPrompt);
  const { examplePost, setExamplePost } = useLocalStorageState("examplePost", getPromptExampleStorageKey, defaultExamplePost);
  const { exampleTerm, setExampleTerm } = useLocalStorageState("exampleTerm", getPromptExampleStorageKey, defaultExampleTerm);
  const { exampleAltTerm, setExampleAltTerm } = useLocalStorageState("exampleAltTerm", getPromptExampleStorageKey, defaultExampleAltTerm);
  const { exampleDefinition, setExampleDefinition } = useLocalStorageState("exampleDefinition", getPromptExampleStorageKey, defaultExampleDefinition);

  const { data, refetch, loadMoreProps } = useQueryWithLoadMore(JargonTermsMultiQuery, {
    variables: {
      selector: { postEditorJargonTerms: { postId: document._id } },
      limit: 500,
      enableTotal: false,
    },
  });

  const glossary = data?.jargonTerms?.results ?? [];

  const { sortedTerms, getCount } = useJargonCounts(document.contents?.html, glossary);

  const deletedTerms = sortedTerms.filter((item) => item.deleted);
  const nonDeletedTerms = sortedTerms.filter((item) => !item.deleted);
  const sortedApprovedTerms = nonDeletedTerms.filter((item) => item.approved);
  const sortedUnapprovedTerms = nonDeletedTerms.filter((item) => !item.approved);

  const [getNewJargonTerms, { loading: mutationLoading, error }] = useMutation(gql(`
    mutation getNewJargonTerms($postId: String!, $glossaryPrompt: String, $examplePost: String, $exampleTerm: String, $exampleAltTerm: String, $exampleDefinition: String) {
      getNewJargonTerms(postId: $postId, glossaryPrompt: $glossaryPrompt, examplePost: $examplePost, exampleTerm: $exampleTerm, exampleAltTerm: $exampleAltTerm, exampleDefinition: $exampleDefinition) {
        ...JargonTerms
      }
    }
  `));

  const autogenerateJargonTerms = async () => {
    if (!glossaryPrompt) return;
    if (mutationLoading) return;

    void updatePostAutoGenerate(true);
    setGeneratedOnce(true);

    try {
      await getNewJargonTerms({ 
        variables: { postId: document._id, glossaryPrompt, examplePost, exampleTerm, exampleAltTerm, exampleDefinition }
      });
      void refetch();
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(err);
    }
  };

  const [updateJargonTerm] = useMutation(JargonTermsUpdateMutation);

  const handleSetApproveAll = (approve: boolean) => {
    const termsToUpdate = approve ? sortedUnapprovedTerms : sortedApprovedTerms;
    for (const jargonTerm of termsToUpdate) {
      void updateJargonTerm({
        variables: {
          selector: { _id: jargonTerm._id },
          data: {
            approved: approve
          }
        },
        optimisticResponse: {
          updateJargonTerm: {
            __typename: "JargonTermOutput",
            data: {
              __typename: "JargonTerm",
              ...{
                ...jargonTerm,
                approved: approve,
              }
            }
          }
        }
      });
    }
  }

  const handleDeleteUnused = () => {
    const termsToUpdate = sortedUnapprovedTerms;
    for (const jargonTerm of termsToUpdate) {
      void updateJargonTerm({
        variables: {
          selector: { _id: jargonTerm._id },
          data: {
            approved: false,
            deleted: true,
          }
        },
        optimisticResponse: {
          updateJargonTerm: {
            __typename: "JargonTermOutput",
            data: {
              __typename: "JargonTerm",
              ...{
                ...jargonTerm,
                approved: false,
                deleted: true,
              }
            }
          }
        }
      });
    }
  }

  const handleUnhideAll = () => {
    for (const jargonTerm of deletedTerms) {
      void updateJargonTerm({
        variables: {
          selector: { _id: jargonTerm._id },
          data: { deleted: false }
        },
        optimisticResponse: {
          updateJargonTerm: {
            __typename: "JargonTermOutput",
            data: {
              __typename: "JargonTerm",
              ...{
                ...jargonTerm,
                deleted: false,
              }
            }
          }
        }
      });
    }
  }

  const handleShowDeletedTerms = () => {
    setShowDeletedTerms(!showDeletedTerms);
    setExpanded(true);
  }
  
  const promptEditor = <div>
    <h3 className="mt-4 text-error-main">WARNING! Prompt edits are only saved in your browser's localStorage.  If you clear your browser's localStorage or switch devices, your prompt edits will be lost.</h3>
    <TextField
      label="Prompt"
      value={glossaryPrompt}
      onChange={(e) => setGlossaryPrompt(e.target.value)}
      multiline
      fullWidth
      variant="outlined"
      className="my-3"
      InputProps={{
        style: { minHeight: '120px', resize: 'vertical' }
      }}
    />
    <TextField
      label="Example Post"
      value={examplePost}
      onChange={(e) => setExamplePost(e.target.value)}
      multiline
      fullWidth
      variant="outlined"
      className="my-3"
      InputProps={{
        style: { minHeight: '100px', resize: 'vertical' }
      }}
    />
    <TextField
      label="Example Term"
      value={exampleTerm}
      onChange={(e) => setExampleTerm(e.target.value)}
      fullWidth
      className="my-3"
      variant="outlined"
    />
    <TextField
      label="Example Alt Term"
      value={exampleAltTerm}
      onChange={(e) => setExampleAltTerm(e.target.value)}
      fullWidth
      className="my-3"
      variant="outlined"
    />
    <TextField
      label="Example Definition"
      value={exampleDefinition}
      className="my-3"
      onChange={(e) => setExampleDefinition(e.target.value)}
      multiline
      fullWidth
      variant="outlined"
    />
  </div>

  const generateJargonFlagsRow = <div className="mt-2 flex items-center max-sm:flex-col max-sm:items-start">
    <LWTooltip title={<div>
        {document.draft && <Row><ForumIcon icon={"Warning"} className="mr-2.5 opacity-85 [--icon-size:20px]" /> <div>Send this draft to {JARGON_LLM_MODEL_TITLE}, automatically generating glossary terms every 5 min. Review them before publishing.</div></Row>}
      </div>}>
      <div className="flex cursor-pointer items-center">
        <Checkbox
          className="mr-0.5 p-2"
          checked={document?.generateDraftJargon ?? undefined}
          onChange={(e) => updatePostAutoGenerate(e.target.checked)}
        />
        <MetaInfo>Autogenerate</MetaInfo>
      </div>
    </LWTooltip>
    <EditUserJargonSettings />
  </div>

  const header = (sortedTerms.length > 0) ? <div className={classNames(
    "mb-2.5 items-center justify-between border-b border-grey-alpha/10",
    formCollapsed ? "hidden" : "flex",
  )}>
    <LWTooltip title="Enable all glossary hoverovers for readers of this post">
      <div className={classNames(
        HEADER_BUTTON_CLASSES,
        sortedUnapprovedTerms.length === 0 ? DISABLED_CLASSES : "cursor-pointer text-primary-main",
      )}
        onClick={() => handleSetApproveAll(true)}>
        ENABLE ALL{ sortedUnapprovedTerms.length > 0 ? ` (${sortedUnapprovedTerms.length})` : '' }
      </div>
    </LWTooltip>
    <LWTooltip title="Disable all glossary hoverovers for readers of this post">
      <div className={classNames(
        HEADER_BUTTON_CLASSES,
        sortedApprovedTerms.length === 0 ? DISABLED_CLASSES : "cursor-pointer text-primary-main",
      )}
        onClick={() => handleSetApproveAll(false)}>
        DISABLE ALL{ sortedApprovedTerms.length > 0 ?  ` (${sortedApprovedTerms.length})` : '' }
      </div>
    </LWTooltip>
    <LWTooltip title={<div><p>Hide all terms that aren't currently enabled</p><p>(you can unhide them later)</p></div>}>
      <div className={classNames(
        HEADER_BUTTON_CLASSES,
        sortedUnapprovedTerms.length === 0 ? DISABLED_CLASSES : "cursor-pointer text-primary-main",
      )} onClick={handleDeleteUnused}>HIDE DISABLED TERMS</div>
    </LWTooltip>
    <LWTooltip title="Unhide all hidden terms">
      <div className={classNames(
        HEADER_BUTTON_CLASSES,
        deletedTerms.length === 0 ? DISABLED_CLASSES : "cursor-pointer text-primary-main",
      )} onClick={handleUnhideAll}>
        UNHIDE ALL{ deletedTerms.length > 0 ? ` (${deletedTerms.length})` : '' }
      </div>
    </LWTooltip>
  </div> : null;

  const footer = <div className={classNames("items-center justify-between pt-2", formCollapsed ? "hidden" : "flex")}>
    <div className="flex items-center">
    <LWTooltip title={showNewJargonTermForm ? "Cancel adding a new term" : "Manually add a new term to the glossary"}>
      <div className={classNames(
        "cursor-pointer rounded-[4px] px-3 pt-0 pb-px text-[25px]",
        showNewJargonTermForm ? "mr-4 rotate-45 bg-transparent font-semibold text-grey-500" : "mr-2.5 bg-panel-darken05 font-[900]",
      )} onClick={() => setShowNewJargonTermForm(!showNewJargonTermForm)}>
        +
      </div>
      </LWTooltip>
      <LWTooltip title={<div>Send post to {JARGON_LLM_MODEL_TITLE},<br/>to generate new glossary terms/explanations</div>}>
        <Button onClick={autogenerateJargonTerms} className={classNames(
          "bg-panel-darken05 font-sans text-[14px] font-medium",
          (mutationLoading || !glossaryPrompt) && DISABLED_CLASSES,
        )}>Autogenerate Glossary</Button>
      </LWTooltip>
      <LWTooltip title="Edit the jargon generator LLM prompt">
        <div className="cursor-pointer gap-2 p-3 text-[1.1rem] text-primary-main hover:opacity-65" onClick={() => setEditingPrompt(!editingPrompt)}>{editingPrompt ? "SAVE PROMPT" : <ForumIcon icon="Settings" className="mt-px ml-[5px] text-grey-500 [--icon-size:20px]" />}</div>
      </LWTooltip>
    </div>
    {mutationLoading && <Loading/>}
    {mutationLoading && <div>(Loading... warning, this will take 30-60 seconds.)</div>}
  </div>

  const rowCount = getRowCount(showDeletedTerms, nonDeletedTerms, deletedTerms);

  return <div className="relative -mt-2 -mb-4">
    {header}
    <div className={classNames(
      "justify-between overflow-y-scroll [--jargon-dot-display:none]",
      expanded ? "max-h-none" : "max-h-40",
      formCollapsed ? "hidden" : "flex",
    )}>
      <div>
        {nonDeletedTerms.map((item) => {
          return <JargonEditorRow 
            key={item._id} 
            jargonTerm={item} 
            instancesOfJargonCount={getCount(item)}
            setShowMoreTerms={setExpanded}
          />;
        })}
        {deletedTerms.length > 0 && <div className="flex cursor-pointer items-center gap-2 p-2.5 text-[1.1rem] opacity-60 hover:opacity-80" onClick={handleShowDeletedTerms}>
          <LWTooltip title="Hidden terms are hidden from readers unless they explicitly opt into 'Show me hidden AI slop the author doesn't necessarily endorse'">
            {showDeletedTerms ? 
              <span>Hide hidden terms</span>
            : 
              <span>Show hidden terms ({deletedTerms.length})</span>
            }
          </LWTooltip>
        </div>}
        {deletedTerms.length > 0 && showDeletedTerms && deletedTerms.map((item) => {
          return <JargonEditorRow key={item._id} jargonTerm={item} instancesOfJargonCount={getCount(item)} setShowMoreTerms={setExpanded}/>
        })}

      </div>
      <LoadMore {...loadMoreProps} />
    </div>
    {showNewJargonTermForm && <div className={classNames(
      jargonFormClasses.form,
      "mt-4 rounded-[4px] border border-grey-alpha/10 px-6 pt-4 pb-2.5",
    )}>
      <JargonTermForm
        postId={document._id}
        onSuccess={() => setShowNewJargonTermForm(false)}
        onCancel={() => setShowNewJargonTermForm(false)}
      />
    </div>}
    {footer}
    {(generatedOnce || editingPrompt || sortedTerms.length > 0) && generateJargonFlagsRow}
    {editingPrompt && promptEditor}
    {/* if there are more than 5 terms, they overflow the default max-height, so show the expand button */}
    {rowCount > 5 ? <div className="absolute right-0 bottom-1 flex cursor-pointer items-center gap-2 p-2.5 text-[1.1rem] opacity-60 hover:opacity-80" onClick={() => setExpanded(!expanded)}>
      {expanded 
        ? <>COLLAPSE</>
        : <>EXPAND</>
      }
    </div> : null}
  </div>;
}

export default GlossaryEditForm;
