import React, {useCallback, useState} from 'react';
import Input from '@/lib/vendor/@material-ui/core/src/Input';
import {useMessages} from "../common/withMessages";
import type { EditablePost, PostCategory } from '../../lib/collections/posts/helpers';
import { isE2E } from '../../lib/executionEnvironment';
import { TypedFieldApi } from '@/components/tanstack-form-components/BaseAppForm';
import { useMutation } from "@apollo/client/react";
import { gql } from "@/lib/generated/gql-codegen";

const PostsMinimumInfoUpdateMutation = gql(`
  mutation updatePostEditTitle($selector: SelectorInput!, $data: UpdatePostDataInput!) {
    updatePost(selector: $selector, data: $data) {
      data {
        ...PostsMinimumInfo
      }
    }
  }
`);

const placeholders: Record<PostCategory|"event", string> = {
  "post": "Post title",
  "event": "Event name",
  "question": "Question title",
  "linkpost": "Linkpost title"
}

interface EditTitleProps {
  field: TypedFieldApi<string | null | undefined>;
  document: EditablePost;
}

export const EditTitle = ({ field, document }: EditTitleProps) => {
  const { flash } = useMessages()
  const [lastSavedTitle, setLastSavedTitle] = useState<string|undefined>(document.title ?? undefined)

  const value = field.state.value ?? undefined;

  const [updatePost] = useMutation(PostsMinimumInfoUpdateMutation);

  const { isEvent, question, postCategory } = document;

  const effectiveCategory = isEvent ? "event" : question ? "question" as const : postCategory as PostCategory;
  const displayPlaceholder = placeholders[effectiveCategory];

  const handleChangeTitle = useCallback((event: React.FocusEvent<HTMLInputElement>) => {
    if (event.target.value !== lastSavedTitle && !!document._id) {
      setLastSavedTitle(event.target.value)
      void updatePost({
        variables: {
          selector: { _id: document._id },
          data: { title: event.target.value }
        }
      }).then(() => flash({messageString: "Title has been changed."}));
    }
  }, [document, updatePost, lastSavedTitle, flash])

  return <Input
    className="EditTitle-root type-display3 mt-[110px] mb-24 w-full resize-none text-left font-header! text-[3.75rem] leading-[1.1] text-balance text-grey-800 [&_textarea]:overflow-y-hidden"
    placeholder={displayPlaceholder}
    value={value}
    onChange={(event) => field.handleChange(event.target.value)}
    onBlur={handleChangeTitle}
    disableUnderline
    multiline={
      // For reasons we haven't been able to figure out, in a Playwright context
      // in the multi-post-submit test, this input (if it's multiline) winds up
      // zero-height, which causes `getByPlaceholder` to treat it as hidden,
      // which makes the test fail. Investigations suggest this is a bug inside
      // MaterialUI, rather than an issue with our code.
      !isE2E
    }
  />
};
