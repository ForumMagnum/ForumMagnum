import React, { useState } from 'react';
import { DialogContent } from "@/components/widgets/DialogContent";
import { isFriendlyUI } from '@/themes/forumTheme';
import { Link } from '@/lib/reactRouterWrapper';
import { ACCOUNT_DELETION_COOLING_OFF_DAYS } from '@/lib/collections/users/helpers';
import { useMessages } from '@/components/common/withMessages';
import LWDialog from "../../common/LWDialog";
import EAButton from "../../ea-forum/EAButton";
import Loading from "../../vulcan-core/Loading";
import { Typography } from "../../common/Typography";

const TEXT_CLASSES = "text-[14px] leading-5 font-medium text-grey-800";

const DeleteAccountConfirmationModal = ({onClose, confirmAction}: {
  onClose: () => void,
  confirmAction: () => Promise<void>,
}) => {
  const [loading, setLoading] = useState(false);
  const { flash } = useMessages();

  return (
    <LWDialog
      open={true}
      onClose={onClose}
      fullWidth
      maxWidth={isFriendlyUI() ? "md" : "sm"}
      paperClassName="max-w-[500px]!"
    >
      <DialogContent>
        <Typography variant="display2" className="mt-0 text-[24px]">
          Confirm account deletion
        </Typography>
        <p className={TEXT_CLASSES}>
          Your account will be deactivated, and you will be unsubscribed from the Forum Digest. You will be able to log
          in and reverse this within <b>{ACCOUNT_DELETION_COOLING_OFF_DAYS} days</b>, after which your account and any
          associated data will be permanently deleted from our servers.
        </p>
        <p className={TEXT_CLASSES}>
          Note: By default your posts and comments will remain and be listed as '[Anonymous]', please{" "}
          <Link className="text-primary-main" to="/contact" target="_blank" rel="noopener noreferrer">
            contact us
          </Link>{" "}
          if you would like these to be removed.
        </p>
        <div className="float-right flex gap-2">
          <EAButton variant="outlined" onClick={onClose}>
            Cancel
          </EAButton>
          <EAButton
            onClick={async () => {
              setLoading(true);
              try {
                await confirmAction();
              } catch (e) {
                flash(e.message)
              } finally {
                setLoading(false);
                onClose();
              }
            }}
          >
            {loading ? <Loading /> : "Confirm"}
          </EAButton>
        </div>
      </DialogContent>
    </LWDialog>
  );
}

export default DeleteAccountConfirmationModal;


