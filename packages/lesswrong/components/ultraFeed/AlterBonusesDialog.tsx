import React, { useState, useCallback, useMemo, useEffect } from 'react';
import LWDialog from '../common/LWDialog';
import { DialogContent } from '../widgets/DialogContent';
import { DialogActions } from '../widgets/DialogActions';
import { UnifiedScoringSettings } from './settingsComponents/UltraFeedSettingsComponents';
import { UnifiedScoringFormState, DEFAULT_SETTINGS } from './ultraFeedSettingsTypes';
import { ValidatedUnifiedScoring, unifiedScoringSchema } from './ultraFeedSettingsValidation';
import { ZodFormattedError } from 'zod';
import { useMessages } from '../common/withMessages';
import { useUltraFeedSettings } from '../hooks/useUltraFeedSettings';
import mergeWith from 'lodash/mergeWith';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import classNames from 'classnames';
import { parseNumericInputAsZeroOrNumber, customNullishCoalesceProperties, processNumericFieldInput } from './ultraFeedSettingsUtils';

const AlterBonusesDialog = ({ open, onClose, className }: { open: boolean; onClose: () => void; className?: string }) => {
  const { settings, updateSettings } = useUltraFeedSettings();
  const { flash } = useMessages();

  const defaultUnifiedScoring = DEFAULT_SETTINGS.resolverSettings.unifiedScoring;

  const initialFormState: UnifiedScoringFormState = useMemo(() => {
    return mergeWith(
      cloneDeep(defaultUnifiedScoring),
      settings?.resolverSettings?.unifiedScoring,
      customNullishCoalesceProperties
    );
  }, [settings, defaultUnifiedScoring]);

  const [formValues, setFormValues] = useState<UnifiedScoringFormState>(initialFormState);
  const [zodErrors, setZodErrors] = useState<ZodFormattedError<ValidatedUnifiedScoring, string> | null>(null);

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      setFormValues(initialFormState);
      setZodErrors(null);
    }
  }, [open, initialFormState]);

  const handleFieldChange = useCallback((
    field: keyof UnifiedScoringFormState,
    value: number | string
  ) => {
    const processedValue = processNumericFieldInput(value);
    setFormValues(prev => ({ ...prev, [field]: processedValue }));
    setZodErrors(null);
  }, []);

  const handleSave = useCallback(async () => {
    const parsedValues = {
      subscribedBonusSetting: parseNumericInputAsZeroOrNumber(formValues.subscribedBonusSetting, defaultUnifiedScoring.subscribedBonusSetting),
      quicktakeBonus: parseNumericInputAsZeroOrNumber(formValues.quicktakeBonus, defaultUnifiedScoring.quicktakeBonus),
      timeDecayHalfLifeHours: parseNumericInputAsZeroOrNumber(formValues.timeDecayHalfLifeHours, defaultUnifiedScoring.timeDecayHalfLifeHours),
      postsMultiplier: parseNumericInputAsZeroOrNumber(formValues.postsMultiplier, defaultUnifiedScoring.postsMultiplier),
      threadsMultiplier: parseNumericInputAsZeroOrNumber(formValues.threadsMultiplier, defaultUnifiedScoring.threadsMultiplier),
    };

    const validationResult = unifiedScoringSchema.safeParse(parsedValues);

    if (!validationResult.success) {
      setZodErrors(validationResult.error.format());
      return;
    }

    updateSettings({
      resolverSettings: {
        ...settings.resolverSettings,
        unifiedScoring: parsedValues,
      },
    });

    flash({ messageString: 'Scoring bonuses updated successfully' });
    onClose();
  }, [formValues, defaultUnifiedScoring, settings, updateSettings, flash, onClose]);

  const hasErrors = zodErrors !== null;

  const hasUnsavedChanges = useMemo(() => {
    return !isEqual(formValues, initialFormState);
  }, [formValues, initialFormState]);

  return (
    <LWDialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      className={className}
    >
      <DialogContent className="max-w-[700px] min-w-[500px] max-md:min-w-auto">
        <UnifiedScoringSettings
          formValues={formValues}
          errors={zodErrors}
          onFieldChange={handleFieldChange}
          defaultOpen={true}
          className="w-full rounded-[4px] bg-paper px-4 pt-4 pb-0"
        />
      </DialogContent>
      <DialogActions disableActionSpacing>
        <div className="flex w-full items-center justify-end gap-3 pr-4 pb-4">
          <div className="font-sans text-[16px] text-warning-main italic">
            {hasUnsavedChanges && 'you have unsaved changes'}
          </div>
          <div className="flex gap-2">
            <button
              className="cursor-pointer rounded-[4px] border-none bg-grey-300 px-4 py-2 font-sans text-[1.1rem] font-medium text-primary hover:bg-grey-400"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              className={classNames(
                "rounded-[4px] border-none bg-primary-main px-4 py-2 font-sans text-[1.1rem] font-medium text-grey-0 hover:bg-primary-dark",
                hasErrors ? "cursor-not-allowed opacity-50" : "cursor-pointer",
              )}
              onClick={handleSave}
              disabled={hasErrors}
            >
              Save
            </button>
          </div>
        </div>
      </DialogActions>
    </LWDialog>
  );
};

export default AlterBonusesDialog;

