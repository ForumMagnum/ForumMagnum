import React, {useCallback} from 'react';
import { makeSortableListComponent } from './sortableList';
import type { FieldValueBinding } from '@/components/tanstack-form-components/BaseAppForm';
import SingleUsersItem from "./SingleUsersItem";
import ErrorBoundary from "../common/ErrorBoundary";
import UsersSearchAutoComplete from "../search/UsersSearchAutoComplete";

export const SortableList = makeSortableListComponent({
  RenderItem: ({contents, removeItem}) => {
    return <li className="list-none font-sans">
      <SingleUsersItem userId={contents} removeItem={removeItem} />
    </li>
  }
});

const UserMultiselect = ({value, setValue, label}: {
  value: string[],
  setValue: (newValue: string[]) => void
  label: string,
}) => {
  return (
    <div className="flex items-center">
      <ErrorBoundary>
        <UsersSearchAutoComplete
          clickAction={(userId: string) => {
            setValue([...value, userId]);
          }}
          label={label}
        />
      </ErrorBoundary>
      <SortableList
        axis="xy"
        value={value}
        setValue={setValue}
        className="flex flex-wrap"
      />
    </div>
  )
}

interface FormUserMultiselectProps {
  field: FieldValueBinding<string[] | null | undefined, string[]>;
  label: string;
}

export const FormUserMultiselect = ({ field, label }: FormUserMultiselectProps) => {
  const value = field.state.value ?? [];

  const setValue = useCallback((newValue: string[]) => {
    field.handleChange(newValue);
  }, [field]);

  return <UserMultiselect
    value={value}
    setValue={setValue}
    label={label}
  />
};

export default UserMultiselect;


