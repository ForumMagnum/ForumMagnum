import React, { useState } from 'react';
import classNames from 'classnames';
import Checkbox from '@/lib/vendor/@material-ui/core/src/Checkbox';
import { JargonTermForm } from './JargonTermForm';
import JargonTooltip from "./JargonTooltip";
import { ContentItemBody } from "../contents/ContentItemBody";
import LWTooltip from "../common/LWTooltip";
import { useMutation } from "@apollo/client/react";
import { gql } from "@/lib/generated/gql-codegen";
import { useStyles } from '../hooks/useStyles';
import { defineStyles } from '../hooks/defineStyles';
import { getClassName } from '@/lib/jssStyles';
import { commentContentStyles, type CommentContentStylesDefinition } from '@/components/common/ContentStylesValues';

const JargonTermsUpdateMutation = gql(`
  mutation updateJargonTermJargonEditorRow($selector: SelectorInput!, $data: UpdateJargonTermDataInput!) {
    updateJargonTerm(selector: $selector, data: $data) {
      data {
        ...JargonTerms
      }
    }
  }
`);

export const jargonFormStyles = defineStyles("JargonForm", () => ({
  form: {
    '& .form-section-default > div': {
      display: "flex",
      flexWrap: "wrap",
    },
    [`& .${getClassName<CommentContentStylesDefinition>("ContentStylesComment", "commentBody")}`]: {
      fontSize: '1.1rem',
    },
    '& .form-component-EditorFormComponent': {
      marginBottom: 0,
      marginTop: 0,
      width: '100%',
    },
    '& .form-component-default, & .MuiTextField-textField': {
      marginBottom: 0,
      marginTop: 0,
      width: 150,
      marginRight: 20
    },
  },
}), { stylePriority: -1 });

// Jargon editor row
export const JargonEditorRow = ({jargonTerm, instancesOfJargonCount, setShowMoreTerms}: {
  jargonTerm: JargonTerms,
  instancesOfJargonCount?: number,
  setShowMoreTerms: (expanded: boolean) => void,
}) => {
  const commentClasses = useStyles(commentContentStyles);
  const jargonFormClasses = useStyles(jargonFormStyles);
  const [edit, setEdit] = useState(false);

  const [updateJargonTerm] = useMutation(JargonTermsUpdateMutation);

  const handleActiveChange = () => {
    const newDeleteStatus = !jargonTerm.approved ? false : jargonTerm.deleted;

    void updateJargonTerm({
      variables: {
        selector: { _id: jargonTerm._id },
        data: {
          approved: !jargonTerm.approved,
          deleted: newDeleteStatus,
        }
      },
      optimisticResponse: {
        updateJargonTerm: {
          __typename: "JargonTermOutput",
          data: {
            __typename: "JargonTerm",
            ...{
              ...jargonTerm,
              approved: !jargonTerm.approved,
              deleted: newDeleteStatus,
            }
          }
        }
      }
    })
  }

  const handleDelete = () => {
    void updateJargonTerm({
      variables: {
        selector: { _id: jargonTerm._id },
        data: {
          deleted: true
        }
      },
      optimisticResponse: {
        updateJargonTerm: {
          __typename: "JargonTermOutput",
          data: {
            __typename: "JargonTerm",
            ...{
              ...jargonTerm,
              deleted: true,
            }
          }
        }
      }
    })
  }
  const jargonDefinition = jargonTerm?.contents?.html ?? '';

  return <div className={classNames(
    commentClasses.commentBodyExceptPointerEvents,
    "group/jargon-editor-row mt-0 flex w-full items-center px-1.5 py-0",
  )}>
      <div onClick={handleActiveChange}>
        <Checkbox checked={jargonTerm.approved} className="size-6 pr-6 pl-3.5 [&_svg]:size-4" />
      </div>
      {edit ? <div className={classNames(jargonFormClasses.form, "my-3 w-full")}>
          <JargonTermForm
            initialData={jargonTerm}
            postId={jargonTerm.postId}
            onSuccess={() => setEdit(false)}
            onCancel={() => setEdit(false)}
          />
        </div>
      :  <JargonTooltip
          term={jargonTerm.term}
          definitionHTML={jargonDefinition}
          altTerms={jargonTerm.altTerms ?? []}
          humansAndOrAIEdited={jargonTerm.humansAndOrAIEdited}
          placement="bottom-end"
          approved={jargonTerm.approved}
          deleted={jargonTerm.deleted}
          forceTooltip={true}
        >
          <div className={classNames("cursor-text pb-0.5", !jargonTerm.approved && "opacity-50 hover:opacity-100")} onClick={() => {
            setShowMoreTerms(true);
            setEdit(true);
          }}>
            <ContentItemBody className="h-[1.8rem] min-w-[100px] overflow-hidden pr-2 leading-[1.6] text-grey-500 [&_b]:mr-2 [&_b]:text-grey-900 [&_strong]:mr-2 [&_strong]:text-grey-900" dangerouslySetInnerHTML={{ __html: jargonDefinition }} />
          </div>
        </JargonTooltip>}
      <LWTooltip title={<div>{jargonTerm.term} is used {instancesOfJargonCount} times in this post</div>} placement="right">
        <div className={classNames(
          "w-[30px] text-center whitespace-nowrap text-grey-600",
          !jargonTerm.approved && "opacity-50 hover:opacity-100",
        )}>
          {instancesOfJargonCount}
        </div>
      </LWTooltip>
      <LWTooltip title={<div><div>Remove from list</div><div><em>(You can unhide it later)</em></div></div>} placement="right">
        <span onClick={() => handleDelete()} className="cursor-pointer rounded-[4px] px-3 py-1.5 text-[1rem] opacity-10 group-hover/jargon-editor-row:opacity-50 hover:bg-grey-100">
          x
        </span>
      </LWTooltip>  
  </div>
}

export default JargonEditorRow;
