import { getDefaultEditorPlaceholder } from '@/lib/editor/defaultEditorPlaceholder';
import { useForm } from "@tanstack/react-form";
import classNames from "classnames";
import React from "react";
import { useEditorFormCallbacks, EditorFormComponent } from "../editor/EditorFormComponent";
import { MuiTextField } from "@/components/form-components/MuiTextField";
import { FORM_BUTTONS_CANCEL_BUTTON_CLASSES, FORM_BUTTONS_SUBMIT_BUTTON_CLASSES } from "@/components/tanstack-form-components/TanStackSubmit";
import Button from "@/lib/vendor/@material-ui/core/src/Button";
import { PostsListEditor } from "@/components/form-components/PostsListEditor";
import { SequencesListEditor } from "@/components/form-components/SequencesListEditor";
import { getUpdatedFieldValues } from "@/components/tanstack-form-components/helpers";
import { useFormErrors } from "@/components/tanstack-form-components/BaseAppForm";
import Error404 from "../common/Error404";
import FormComponentCheckbox from "../form-components/FormComponentCheckbox";
import { useMutation } from "@apollo/client/react";
import { gql } from "@/lib/generated/gql-codegen";

const BookPageFragmentUpdateMutation = gql(`
  mutation updateBookBooksForm($selector: SelectorInput!, $data: UpdateBookDataInput!) {
    updateBook(selector: $selector, data: $data) {
      data {
        ...BookPageFragment
      }
    }
  }
`);

const BookPageFragmentMutation = gql(`
  mutation createBookBooksForm($data: CreateBookDataInput!) {
    createBook(data: $data) {
      data {
        ...BookPageFragment
      }
    }
  }
`);

export const BooksForm = ({
  initialData,
  collectionId,
  onSuccess,
  onCancel,
}: {
  initialData?: UpdateBookDataInput & { _id: string };
  collectionId: string;
  onSuccess: (doc: BookPageFragment) => void;
  onCancel: () => void;
}) => {
  const formType = initialData ? 'edit' : 'new';

  const {
    onSubmitCallback,
    onSuccessCallback,
    addOnSubmitCallback,
    addOnSuccessCallback
  } = useEditorFormCallbacks<BookPageFragment>();

  const [create] = useMutation(BookPageFragmentMutation);

  const [mutate] = useMutation(BookPageFragmentUpdateMutation);

  const { setCaughtError, displayedErrorComponent } = useFormErrors();

  const form = useForm({
    defaultValues: {
      ...initialData,
      collectionId: initialData?.collectionId ?? collectionId,
    },
    onSubmit: async ({ formApi }) => {
      await onSubmitCallback.current?.();

      try {
        let result: BookPageFragment;

        if (formType === 'new') {
          const { data } = await create({ variables: { data: formApi.state.values } });
          if (!data?.createBook?.data) {
            throw new Error('Failed to create book');
          }
          result = data.createBook.data;
        } else {
          const updatedFields = getUpdatedFieldValues(formApi, ['contents']);
          const { data } = await mutate({
            variables: {
              selector: { _id: initialData?._id },
              data: updatedFields
            }
          });
          if (!data?.updateBook?.data) {
            throw new Error('Failed to update book');
          }
          result = data.updateBook.data;
        }

        onSuccessCallback.current?.(result);

        onSuccess?.(result);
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
      <div className="form-component-EditorFormComponent my-4">
        <form.Field name="contents">
          {(field) => (
            <EditorFormComponent
              field={field}
              name="contents"
              formType={formType}
              document={form.state.values}
              addOnSubmitCallback={addOnSubmitCallback}
              addOnSuccessCallback={addOnSuccessCallback}
              getLocalStorageId={(book, name) => {
                if (book._id) {
                  return {
                    id: `${book._id}_${name}`,
                    verify: true,
                  };
                }
                return {
                  id: `collection: ${book.collectionId}_${name}`,
                  verify: false,
                };
              }}
              hintText={getDefaultEditorPlaceholder()}
              fieldName="contents"
              collectionName="Books"
              commentEditor={false}
              commentStyles={false}
              hideControls={false}
              />
            )}
        </form.Field>
      </div>

      <div className="my-4">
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
        <form.Field name="subtitle">
          {(field) => (
            <MuiTextField
              field={field}
              label="Subtitle"
            />
          )}
        </form.Field>
      </div>

      <div className="my-4">
        <form.Field name="tocTitle">
          {(field) => (
            <MuiTextField
              field={field}
              label="Toc title"
            />
          )}
        </form.Field>
      </div>

      <div className="my-4">
        <form.Field name="collectionId">
          {(field) => (
            <MuiTextField
              field={field}
              label="Collection ID"
            />
          )}
        </form.Field>
      </div>

      <div className="my-4">
        <form.Field name="number">
          {(field) => (
            <MuiTextField
              field={field}
              type="number"
              label="Number"
            />
          )}
        </form.Field>
      </div>

      <div className="my-4">
        <form.Field name="postIds">
          {(field) => (
            <PostsListEditor
              field={field}
            />
          )}
        </form.Field>
      </div>

      <div className="my-4">
        <form.Field name="sequenceIds">
          {(field) => (
            <SequencesListEditor
              field={field}
            />
          )}
        </form.Field>
      </div>

      <div className="my-4">
        <form.Field name="displaySequencesAsGrid">
          {(field) => (
            <FormComponentCheckbox
              field={field}
              label="Display sequences as grid"
            />
          )}
        </form.Field>
      </div>

      <div className="my-4">
        <form.Field name="hideProgressBar">
          {(field) => (
            <FormComponentCheckbox
              field={field}
              label="Hide progress bar"
            />
          )}
        </form.Field>
      </div>

      <div className="my-4">
        <form.Field name="showChapters">
          {(field) => (
            <FormComponentCheckbox
              field={field}
              label="Show chapters"
            />
          )}
        </form.Field>
      </div>

      <div className="form-submit">
        <Button
          className={classNames(FORM_BUTTONS_CANCEL_BUTTON_CLASSES, "form-cancel")}
          onClick={(e) => {
            e.preventDefault();
            onCancel?.();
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
  );
};
