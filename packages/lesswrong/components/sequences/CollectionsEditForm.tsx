import { getDefaultEditorPlaceholder } from '@/lib/editor/defaultEditorPlaceholder';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import { useForm } from '@tanstack/react-form';
import classNames from 'classnames';
import React from 'react';
import { EditorFormComponent, useEditorFormCallbacks } from '../editor/EditorFormComponent';
import { MuiTextField } from '@/components/form-components/MuiTextField';
import { FORM_BUTTONS_CANCEL_BUTTON_CLASSES, FORM_BUTTONS_SUBMIT_BUTTON_CLASSES } from '@/components/tanstack-form-components/TanStackSubmit';
import { getUpdatedFieldValues } from '@/components/tanstack-form-components/helpers';
import { useFormErrors } from '@/components/tanstack-form-components/BaseAppForm';
import FormComponentCheckbox from "../form-components/FormComponentCheckbox";
import { useMutation } from "@apollo/client/react";
import { gql } from "@/lib/generated/gql-codegen";

const CollectionsPageFragmentUpdateMutation = gql(`
  mutation updateCollectionCollectionsEditForm($selector: SelectorInput!, $data: UpdateCollectionDataInput!) {
    updateCollection(selector: $selector, data: $data) {
      data {
        ...CollectionsPageFragment
      }
    }
  }
`);

const CollectionsEditForm = ({ initialData, successCallback, cancelCallback }: {
  initialData: UpdateCollectionDataInput & { _id: string },
  successCallback: (doc: CollectionsPageFragment) => void,
  cancelCallback: () => void,
}) => {
  const {
    onSubmitCallback,
    onSuccessCallback,
    addOnSubmitCallback,
    addOnSuccessCallback
  } = useEditorFormCallbacks<CollectionsPageFragment>();

  const [mutate] = useMutation(CollectionsPageFragmentUpdateMutation);

  const { setCaughtError, displayedErrorComponent } = useFormErrors();

  const form = useForm({
    defaultValues: {
      ...initialData,
    },
    onSubmit: async ({ value, formApi }) => {
      await onSubmitCallback.current?.();

      try {
        let result: CollectionsPageFragment;

        const updatedFields = getUpdatedFieldValues(formApi, ['contents']);
        const { data } = await mutate({
          variables: {
            selector: { _id: initialData?._id },
            data: updatedFields
          }
        });
        if (!data?.updateCollection?.data) {
          throw new Error('Failed to update collection');
        }
        result = data.updateCollection.data;

        onSuccessCallback.current?.(result);

        successCallback(result);
      } catch (error) {
        setCaughtError(error);
      }
    },
  });

  return (
    <div className="mr-[75px] mb-[2em] ml-auto w-[700px] max-w-[695px] rounded-[2px] p-[15px] [&_.form-submit]:float-right [&_.input-title_input]:text-[2em] [&_form]:clear-both [&_form]:overflow-auto [&_h3]:mb-[1em] [&_h3]:text-[2em]">
      <form className="vulcan-form" onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}>
        {displayedErrorComponent}
        <div className="form-component-EditorFormComponent my-4">
          <form.Field name="contents">
            {(field) => (
              <EditorFormComponent
                field={field}
                name="contents"
                formType='edit'
                document={form.state.values}
                addOnSubmitCallback={addOnSubmitCallback}
                addOnSuccessCallback={addOnSuccessCallback}
                hintText={getDefaultEditorPlaceholder()}
                fieldName="contents"
                collectionName="Collections"
                commentEditor={false}
                commentStyles={false}
                hideControls={false}
              />
            )}
          </form.Field>
        </div>

        <div className="input-title my-4">
          <form.Field name="title">
            {(field) => (
              <MuiTextField
                field={field}
                label="Title"
              />
            )}
          </form.Field>
        </div>

        <div className="my-4">
          <form.Field name="slug">
            {(field) => (
              <MuiTextField
                field={field}
                label="Slug"
              />
            )}
          </form.Field>
        </div>

        <div className="my-4">
          <form.Field name="gridImageId">
            {(field) => (
              <MuiTextField
                field={field}
                label="Grid image ID"
              />
            )}
          </form.Field>
        </div>

        <div className="my-4">
          <form.Field name="firstPageLink">
            {(field) => (
              <MuiTextField
                field={field}
                label="First page link"
              />
            )}
          </form.Field>
        </div>

        <div className="my-4">
          <form.Field name="hideStartReadingButton">
            {(field) => (
              <FormComponentCheckbox
                field={field}
                label="Hide start reading button"
              />
            )}
          </form.Field>
        </div>

        <div className="my-4">
          <form.Field name="noindex">
            {(field) => (
              <FormComponentCheckbox
                field={field}
                label="Noindex"
              />
            )}
          </form.Field>
        </div>

        <div className="form-submit">
          <Button
            className={classNames(FORM_BUTTONS_CANCEL_BUTTON_CLASSES, "form-cancel")}
            onClick={(e) => {
              e.preventDefault();
              cancelCallback()
            }}
          >
            Cancel
          </Button>

          <form.Subscribe selector={(s) => [s.canSubmit, s.isSubmitting]}>
            {([canSubmit, isSubmitting]) => (
              <Button
                type="submit"
                disabled={!canSubmit || isSubmitting}
                className={classNames(FORM_BUTTONS_SUBMIT_BUTTON_CLASSES, "primary-form-submit-button")}
              >
                Submit
              </Button>
            )}
          </form.Subscribe>
        </div>
      </form>
    </div>
  )
}

export default CollectionsEditForm;


