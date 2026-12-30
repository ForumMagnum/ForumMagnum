import React from 'react';
import { makeSortableListComponent } from '../form-components/sortableList';
import SingleUsersItem from "../form-components/SingleUsersItem";
import ErrorBoundary from "../common/ErrorBoundary";
import UsersSearchAutoComplete from "../search/UsersSearchAutoComplete";

const SortableList = makeSortableListComponent({
  RenderItem: ({contents, removeItem}) => {
    return <li className="list-none font-sans">
      <SingleUsersItem userId={contents} removeItem={removeItem} />
    </li>
  }
});

/**
 * An editable list of users, with a straightforward getValue/setValue
 * and no form-system integration.
 */
export function EditableUsersList({value, setValue, label}: {
  value: string[],
  setValue: (newValue: string[]) => void,
  label: string
}) {
  return <span className="EditableUsersList-listEditor flex">
    <ErrorBoundary>
      <UsersSearchAutoComplete
        clickAction={(added: string) => {
          setValue([...value, added]);
        }}
        label={label}
      />
    </ErrorBoundary>
    <SortableList
      value={value}
      setValue={setValue}
      axis="xy"
      className="EditableUsersList-list flex flex-wrap"
    />
  </span>
}
