import React from 'react';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import { Chip } from '@/components/widgets/Chip';
import type { TypedFieldApi } from '@/components/tanstack-form-components/BaseAppForm';
import ErrorBoundary from "../common/ErrorBoundary";
import TagsSearchAutoComplete from "../search/TagsSearchAutoComplete";

const TagBasicInfoQuery = gql(`
  query TagSelect($documentId: String) {
    tag(input: { selector: { documentId: $documentId } }) {
      result {
        ...TagBasicInfo
      }
    }
  }
`);

interface TagSelectProps {
  field: TypedFieldApi<string | null | undefined>;
  label: string;
}

export const TagSelect = ({ field, label }: TagSelectProps) => {
  const value = field.state.value;

  const { loading, data } = useQuery(TagBasicInfoQuery, {
    variables: { documentId: value },
    skip: !value,
  });
  
  const selectedTag = data?.tag?.result;

  return (
    <div className="flex">
      <ErrorBoundary>
        <TagsSearchAutoComplete
          clickAction={(id) => field.handleChange(id)}
          placeholder={label}
        />
      </ErrorBoundary>
      {(!loading && selectedTag?.name) ?
        <Chip
          onDelete={() => field.handleChange(null)}
          className="mx-1 mb-1 bg-grey-alpha/5!"
          label={selectedTag?.name}
        />: <></>}
    </div>
  );
}
