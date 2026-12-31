import { useForm } from "@tanstack/react-form";
import React, { useState } from "react";
import { useEditorFormCallbacks, EditorFormComponent } from "../editor/EditorFormComponent";
import { MuiTextField } from "@/components/form-components/MuiTextField";
import Button from "@/lib/vendor/@material-ui/core/src/Button";
import { getUpdatedFieldValues } from "@/components/tanstack-form-components/helpers";
import { useFormErrors } from "@/components/tanstack-form-components/BaseAppForm";
import Loading from "../vulcan-core/Loading";
import LWTooltip from "../common/LWTooltip";
import Error404 from "../common/Error404";
import { useMutation } from "@apollo/client/react";
import { gql } from "@/lib/generated/gql-codegen";

const JargonTermsUpdateMutation = gql(`
  mutation updateJargonTermJargonTermForm($selector: SelectorInput!, $data: UpdateJargonTermDataInput!) {
    updateJargonTerm(selector: $selector, data: $data) {
      data {
        ...JargonTerms
      }
    }
  }
`);

const JargonTermsMutation = gql(`
  mutation createJargonTermJargonTermForm($data: CreateJargonTermDataInput!) {
    createJargonTerm(data: $data) {
      data {
        ...JargonTerms
      }
    }
  }
`);

const JargonSubmitButton = ({ submitForm, cancelCallback }: {
  submitForm: (e: React.MouseEvent<HTMLButtonElement>) => Promise<void>;
  cancelCallback: () => void;
}) => {
  const [loading, setLoading] = useState(false);

  const wrappedSubmitForm = async (e: React.MouseEvent<HTMLButtonElement>) => {
    setLoading(true);
    await submitForm(e);
    setLoading(false);
  }

  return <div className="mt-1 -mb-1.5 flex h-9 flex-wrap justify-end">
    {!loading && <Button onClick={cancelCallback}>Cancel</Button>}
    {!loading && <Button onClick={wrappedSubmitForm} className="text-secondary-main">Submit</Button>}
    {loading && <Loading />}
  </div>
};

export const JargonTermForm = ({
  initialData,
  postId,
  onSuccess,
  onCancel,
}: {
  initialData?: UpdateJargonTermDataInput & { _id: string; postId?: string | null };
  postId: string;
  onSuccess: (doc: JargonTerms) => void;
  onCancel: () => void;
}) => {
  const formType = initialData ? 'edit' : 'new';

  const {
    onSubmitCallback,
    onSuccessCallback,
    addOnSubmitCallback,
    addOnSuccessCallback
  } = useEditorFormCallbacks<JargonTerms>();

  const [create] = useMutation(JargonTermsMutation);

  const [mutate] = useMutation(JargonTermsUpdateMutation);

  const { setCaughtError, displayedErrorComponent } = useFormErrors();

  const form = useForm({
    defaultValues: {
      ...initialData,
      postId: initialData?.postId ?? postId,
      term: initialData?.term ?? '',
      altTerms: initialData?.altTerms ?? [],
    },
    onSubmit: async ({ formApi }) => {
      await onSubmitCallback.current?.();

      try {
        let result: JargonTerms;

        if (formType === 'new') {
          const { data } = await create({ variables: { data: formApi.state.values } });
          if (!data?.createJargonTerm?.data) {
            throw new Error('Failed to create jargon term');
          }
          result = data.createJargonTerm.data;
        } else {
          const updatedFields = getUpdatedFieldValues(formApi, ['contents']);
          const { data } = await mutate({
            variables: {
              selector: { _id: initialData?._id },
              data: updatedFields
            }
          });
          if (!data?.updateJargonTerm?.data) {
            throw new Error('Failed to update jargon term');
          }
          result = data.updateJargonTerm.data;
        }

        onSuccessCallback.current?.(result);

        onSuccess(result);
        setCaughtError(undefined);
      } catch (error) {
        setCaughtError(error);
      }
    },
  });

  if (formType === 'edit' && !initialData) {
    return <Error404 />;
  }

  return (
    <form className="vulcan-form" onSubmit={(e) => {
      e.preventDefault();
      e.stopPropagation();
      void form.handleSubmit();
    }}>
      {displayedErrorComponent}
      <div className="flex flex-wrap">
        <div className="form-component-EditorFormComponent my-0 w-full">
          <form.Field name="contents">
            {(field) => (
              <EditorFormComponent
                field={field}
                fieldName="contents"
                name="contents"
                collectionName="JargonTerms"
                formType={formType}
                document={form.state.values}
                hintText="If you want to add a custom term, use this form.  The description goes here.  The term, as well as any alt terms, must appear in your post."
                commentEditor={true}
                commentStyles={true}
                hideControls={true}
                addOnSubmitCallback={addOnSubmitCallback}
                addOnSuccessCallback={addOnSuccessCallback}
              />
            )}
          </form.Field>
        </div>

        <form.Field name="term">
          {(field) => (
            <MuiTextField
              field={field}
              label="Term"
              overrideClassName="my-0 mr-5 w-[150px]"
            />
          )}
        </form.Field>

        <form.Field name="altTerms">
          {(field) => (
            <LWTooltip title="Comma-separated, no spaces" placement="left-start" inlineBlock={false}>
              <MuiTextField
                field={field}
                label="Alternative Terms"
                overrideClassName="my-0 mr-5 w-[150px]"
              />
            </LWTooltip>
          )}
        </form.Field>
      </div>

      <div className="form-submit">
        <JargonSubmitButton submitForm={form.handleSubmit} cancelCallback={onCancel} />
      </div>
    </form>
  );
};
