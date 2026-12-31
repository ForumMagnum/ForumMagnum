import React from 'react';
import Input from '@/lib/vendor/@material-ui/core/src/Input';
import type { TypedFieldApi } from '@/components/tanstack-form-components/BaseAppForm';

export const EditCommentTitle = ({ field, placeholder }: {
  field: TypedFieldApi<string | null | undefined>;
  placeholder: string;
}) => {
  return <Input
    className="type-display3! mt-0! w-full resize-none border-b border-grey-alpha/20 text-left font-header! text-[2rem]! [&_textarea]:overflow-y-hidden"
    placeholder={placeholder}
    value={field.state.value ?? undefined}
    onChange={(event) => field.handleChange(event.target.value)}
    disableUnderline={true}
    multiline
  />
};
