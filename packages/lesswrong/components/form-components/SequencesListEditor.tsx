import React from 'react';
import { makeSortableListComponent } from '../form-components/sortableList';
import type { TypedFieldApi } from '@/components/tanstack-form-components/BaseAppForm';
import SequencesListEditorItem from "./SequencesListEditorItem";
import SequencesSearchAutoComplete from "../search/SequencesSearchAutoComplete";

const SortableList = makeSortableListComponent({
  RenderItem: ({contents, removeItem}) => {
    return <li className="relative list-none p-[5px]">
      <SequencesListEditorItem documentId={contents} removeItem={removeItem} />
    </li>
  }
});

export const SequencesListEditor = ({ field }: {
  field: TypedFieldApi<string[] | null | undefined>;
}) => {
  const value = field.state.value ?? [];

  return <div>
    <SortableList
      value={value}
      setValue={(newValue: string[]) => {
        field.handleChange(newValue);
      }}
    />
    <SequencesSearchAutoComplete
      clickAction={(sequenceId: string) => {
        field.handleChange([...value, sequenceId]);
      }}
    />
  </div>
};
