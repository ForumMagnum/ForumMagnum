import React, { useState } from 'react';
import { CreateClaimDialogProps } from './claimsConfigType';
import Input from '@/lib/vendor/@material-ui/core/src/Input';
import LWDialog from "../../common/LWDialog";
import { Typography } from "../../common/Typography";
import { useMutation } from "@apollo/client/react";
import { gql } from "@/lib/generated/gql-codegen";

const ElicitQuestionFragmentMutation = gql(`
  mutation createElicitQuestionCreateClaimDialog($data: CreateElicitQuestionDataInput!) {
    createElicitQuestion(data: $data) {
      data {
        ...ElicitQuestionFragment
      }
    }
  }
`);

const CreateClaimDialog = ({initialTitle, onSubmit, onCancel, onClose}: CreateClaimDialogProps & {
  onClose: () => void,
}) => {
  const [title,setTitle] = useState(initialTitle);
  const [create] = useMutation(ElicitQuestionFragmentMutation);

  function submit() {
    void (async () => {
      const {data} = await create({
        variables: {
          data: {
            title,
            notes: "",
          }
        },
      });
      if (data) {
        const result = data.createElicitQuestion?.data;
        onSubmit(result);
      }
      onClose();
    })();
  }
  
  function onCloseAndCancel() {
    onClose();
    onCancel();
  }

  return <LWDialog open={true}>
    <div className="px-4 pb-4">
      <Typography variant="display1">Create Claim</Typography>
      
      <div className="mt-4 [&_input]:w-[250px]">
        <Input placeholder="Prediction or claim" value={title} onChange={ev => setTitle(ev.currentTarget.value)}/>
      </div>
      
      <div className="mt-2">
        <button
          disabled={!title.length}
          className="m-1 p-2"
          onClick={submit}
        >
          Submit
        </button>
        <button className="m-1 p-2" onClick={onCloseAndCancel}>Cancel</button>
      </div>
    </div>
  </LWDialog>
}

export default CreateClaimDialog;


