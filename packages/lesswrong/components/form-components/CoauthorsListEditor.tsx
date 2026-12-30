import React, { useCallback } from 'react';
import { makeSortableListComponent } from './sortableList';
import type { EditablePost } from '../../lib/collections/posts/helpers';
import type { TypedFieldApi } from '@/components/tanstack-form-components/BaseAppForm';
import SingleUsersItem from "./SingleUsersItem";
import ErrorBoundary from "../common/ErrorBoundary";
import UsersSearchAutoComplete from "../search/UsersSearchAutoComplete";
import { AnalyticsContext } from '@/lib/analyticsEvents';
import uniq from 'lodash/uniq';

const SortableList = makeSortableListComponent({
  RenderItem: ({contents, removeItem}) => {
    return <li className="list-none font-sans">
      <SingleUsersItem userId={contents} removeItem={removeItem} />
    </li>
  }
});

interface CoauthorsListEditorProps {
  field: TypedFieldApi<string[] | null | undefined>;
  post: EditablePost;
  label: string;
}

export const CoauthorsListEditor = ({ field, post, label }: CoauthorsListEditorProps) => {
  const value = field.state.value ?? [];

  const addUserId = useCallback((userId: string) => {
    const newValue = uniq([...(field.state.value ?? []), userId]);
    field.handleChange(newValue);
  }, [field]);

  const setValue = useCallback((newValue: string[]) => {
    field.handleChange(newValue);
  }, [field]);

  return (
    <>
      <div className="CoauthorsListEditor-root flex">
        <ErrorBoundary>
          <AnalyticsContext pageElementContext="coauthorsEditor">
            <UsersSearchAutoComplete
              clickAction={addUserId}
              label={post.collabEditorDialogue ? "Add participant" : label}
              />
          </AnalyticsContext>
        </ErrorBoundary>
        <SortableList
          axis="xy"
          value={field.state.value ?? []}
          setValue={setValue}
          className="CoauthorsListEditor-list flex flex-wrap"
        />
      </div>
    </>
  );
}
