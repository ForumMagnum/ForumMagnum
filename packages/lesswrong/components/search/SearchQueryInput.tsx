import React, { startTransition } from 'react';
import { useStateResetOn } from '../hooks/useStateResetOn';

interface SearchQueryInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> {
  ref?: React.Ref<HTMLInputElement>;
  value: string;
  onChange: (query: string) => void;
}

export default function SearchQueryInput({value, onChange, ...props}: SearchQueryInputProps) {
  const [draft, setDraft] = useStateResetOn(value, value);

  return <input {...props} value={draft} onChange={event => {
    const query = event.currentTarget.value;
    setDraft(query);
    startTransition(() => onChange(query));
  }} />;
}
