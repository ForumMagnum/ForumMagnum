import React, { useEffect, useState } from 'react';

interface SettingsTextRowBaseProps {
  label: string;
  description?: string;
  placeholder?: string;
  disabled?: boolean;
}

type SettingsTextRowProps = SettingsTextRowBaseProps & (
  | {
      type?: 'text' | 'email';
      value: string | null | undefined;
      /** Called when the input loses focus (or Enter is pressed) with a changed value */
      onCommit: (value: string) => void;
    }
  | {
      type: 'number';
      value: number | null | undefined;
      onCommit: (value: number | null) => void;
    }
);

function SettingsTextRow(props: SettingsTextRowProps) {
  const { label, description, placeholder, disabled = false, value } = props;
  const [draft, setDraft] = useState(String(value ?? ''));
  const [focused, setFocused] = useState(false);

  // Reflect external changes (e.g. a failed save reverting) while not editing
  useEffect(() => {
    if (!focused) {
      setDraft(String(value ?? ''));
    }
  }, [value, focused]);

  const commitDraft = () => {
    if (props.type === 'number') {
      const parsed = draft === '' ? null : Number(draft);
      if (parsed !== null && isNaN(parsed)) {
        setDraft(String(props.value ?? ''));
        return;
      }
      if (parsed !== (props.value ?? null)) {
        props.onCommit(parsed);
      }
    } else {
      if (draft !== (props.value ?? '')) {
        props.onCommit(draft);
      }
    }
  };

  return (
    <div className="border-b border-grey-alpha/6 px-0 py-3 last:border-b-0">
      <div className="mb-0.5 text-[14px] leading-[1.4] font-medium text-grey-800">{label}</div>
      {description && <div className="mb-2 text-[12.5px] leading-[1.45] text-grey-500">{description}</div>}
      <input
        className="w-full max-w-[400px] rounded-[6px] border border-grey-alpha/15 bg-panel-default px-3 py-[9px] font-sans text-[14px] text-grey-900 transition-[border-color,box-shadow] duration-150 placeholder:text-grey-400 hover:border-grey-alpha/25 focus:border-primary-main focus:shadow-[0_0_0_3px_--alpha(var(--lw-color-primary-main)/13%)] focus:outline-none disabled:cursor-not-allowed disabled:bg-grey-alpha/4 disabled:text-grey-500"
        type={props.type ?? 'text'}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={(e) => {
          setFocused(false);
          // For number inputs, invalid partial input (e.g. a lone "-") reads
          // as '' — restore the saved value rather than committing null
          if (e.currentTarget.validity.badInput) {
            setDraft(String(value ?? ''));
            return;
          }
          commitDraft();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.currentTarget.blur();
          }
        }}
        placeholder={placeholder}
        disabled={disabled}
      />
    </div>
  );
}

export default SettingsTextRow;
