import React, { useState } from 'react';
import SettingsSaveButton from './SettingsSaveButton';
import type { UserSettingsSaveResult } from './useAutoSavedUserSettings';

/**
 * A text setting with a deliberate save step, for fields where committing is
 * sensitive (display name is rate-limited, email changes affect account
 * recovery/verification). Server-side rejections are shown inline.
 */
const ExplicitSaveTextSetting = ({
  label,
  description,
  type = 'text',
  placeholder,
  value,
  confirmMessage,
  savedNote,
  onSave,
  renderDraftActions,
}: {
  label: string;
  description?: React.ReactNode;
  type?: 'text' | 'email';
  placeholder?: string;
  value: string | null | undefined;
  /** If provided, ask for confirmation with this message before saving */
  confirmMessage?: (newValue: string) => string;
  /** Shown after a successful save */
  savedNote?: string;
  onSave: (value: string) => Promise<UserSettingsSaveResult>;
  /** Controls beside the input that act on what's been typed, whether or not it's been saved */
  renderDraftActions?: (draft: string) => React.ReactNode;
}) => {
  const [draft, setDraft] = useState(value ?? '');
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const isChanged = draft !== (value ?? '');

  const handleSave = async () => {
    if (confirmMessage && !window.confirm(confirmMessage(draft))) {
      return;
    }
    setSaving(true);
    setError(null);
    setNote(null);
    const result = await onSave(draft);
    setSaving(false);
    if (result.success) {
      setNote(savedNote ?? null);
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="border-b border-grey-alpha/6 px-0 py-3 last:border-b-0">
      <div className="mb-0.5 text-[14px] leading-[1.4] font-medium text-grey-800">{label}</div>
      {description && <div className="mb-2 text-[12.5px] leading-[1.45] text-grey-500 [&_a]:text-primary-main">{description}</div>}
      <div className="flex items-center gap-2">
        <input
          className="w-full max-w-[400px] rounded-[6px] border border-grey-alpha/15 bg-panel-default px-3 py-[9px] font-sans text-[14px] text-grey-900 transition-[border-color,box-shadow] duration-150 placeholder:text-grey-400 hover:border-grey-alpha/25 focus:border-primary-main focus:shadow-[0_0_0_3px_--alpha(var(--lw-color-primary-main)/13%)] focus:outline-none"
          type={type}
          value={draft}
          placeholder={placeholder}
          onChange={(e) => {
            setDraft(e.target.value);
            setNote(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && isChanged && !saving) {
              void handleSave();
            }
          }}
        />
        {renderDraftActions?.(draft)}
        {isChanged && <SettingsSaveButton saving={saving} onClick={() => void handleSave()} />}
      </div>
      {error && <div className="mt-1.5 text-[12.5px] text-error-main">{error}</div>}
      {note && <div className="mt-1.5 text-[12.5px] text-grey-600">{note}</div>}
    </div>
  );
};

export default ExplicitSaveTextSetting;
