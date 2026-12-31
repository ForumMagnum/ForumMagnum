import React, { useState } from "react";
import LWDialog from "../common/LWDialog";
import { DatePicker } from "../form-components/FormComponentDateTime";
import EAButton from "../ea-forum/EAButton";

const DateRangeModal = ({
  onClose,
  startDate,
  endDate,
  updateDisplayDates,
}: {
  onClose?: () => void;
  startDate: Date | null;
  endDate: Date;
  updateDisplayDates: (startDate: Date | null, endDate: Date) => void;
}) => {
  const [startDateInternal, setStartDateInternal] = useState<Date | null>(startDate);
  const [endDateInternal, setEndDateInternal] = useState<Date>(endDate);

  const onConfirm = () => {
    updateDisplayDates(startDateInternal, endDateInternal);
    onClose?.();
  };

  return (
    <LWDialog
      open={true}
      onClose={onClose}
      paperClassName="overflow-visible!"
    >
      <div className="flex justify-between gap-2 px-6 pt-6 pb-4 max-sm:flex-col">
        <DatePicker label="Start date" value={startDateInternal ?? undefined} onChange={setStartDateInternal} />
        <DatePicker label="End date" value={endDateInternal} onChange={setEndDateInternal} />
      </div>
      <div className="flex justify-end gap-2 px-6 pt-2 pb-3">
        <EAButton
          id="date-range-modal-cancel-btn"
          style="grey"
          onClick={onClose}
        >
          Cancel
        </EAButton>
        <EAButton
          type="submit"
          id="date-range-modal-submit-btn"
          onClick={onConfirm}
        >
          Confirm
        </EAButton>
      </div>
    </LWDialog>
  );
};

export default DateRangeModal;
