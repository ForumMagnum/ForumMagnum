import React, { useCallback } from 'react';
import { useGlobalKeydown } from '@/components/common/withGlobalKeydown';
import LWDialog from "@/components/common/LWDialog";
import Button from '@/lib/vendor/@material-ui/core/src/Button';

const SNOOZE_CHOICES = [
  { amount: 1, key: 'a' },
  { amount: 3, key: 's' },
  { amount: 5, key: 'd' },
  { amount: 10, key: 'f' },
];
const SNOOZE_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

function getSnoozeAmountForKey(key: string): number | undefined {
  if (SNOOZE_DIGITS.includes(key)) {
    return Number(key);
  }
  return SNOOZE_CHOICES.find(choice => choice.key === key.toLowerCase())?.amount;
}

const SnoozeChoiceModal = ({ onConfirm, onClose }: {
  onConfirm: (amount: number) => void;
  onClose: () => void;
}) => {
  useGlobalKeydown(useCallback((event: KeyboardEvent) => {
    // Holding down the S that opened the picker would otherwise pick "s" too
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    const amount = getSnoozeAmountForKey(event.key);
    if (amount !== undefined) {
      event.preventDefault();
      onConfirm(amount);
    }
  }, [onConfirm]));

  return (
    <LWDialog
      open
      onClose={onClose}
      backdrop="none"
      // Important in order to override LWDialog's own styles
      paperClassName="fixed! top-[67vh] left-1/2 m-0! -translate-1/2 bg-grey-100! shadow-[0_1px_4px_--alpha(var(--lw-color-grey-alpha)/12%)]!"
    >
      <div className="min-w-[300px] px-5 pt-4 pb-5">
        <div className="mb-3.5 flex items-baseline justify-between gap-4">
          <span className="text-[15px] font-semibold">Snooze User</span>
          <span className="text-[12px] text-grey-500">cmd-z to undo</span>
        </div>
        <div className="flex gap-2.5">
          {SNOOZE_CHOICES.map(({ amount, key }) => (
            <Button
              key={amount}
              className="min-h-14 flex-1 bg-paper! text-[18px] leading-[1.1]"
              variant="outlined"
              onClick={() => onConfirm(amount)}
            >
              <span className="flex flex-col items-center">
                <span>{amount}</span>
                <span className="mt-[3px] text-[13px] text-grey-500 normal-case">{key}</span>
              </span>
            </Button>
          ))}
        </div>
        <div className="mt-2.5 text-center text-[12px] text-grey-500">or press any number 1–9 to snooze by that amount</div>
      </div>
    </LWDialog>
  );
};

export default SnoozeChoiceModal;
