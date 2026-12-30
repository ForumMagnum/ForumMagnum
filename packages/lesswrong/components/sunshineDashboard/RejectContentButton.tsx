import React, {useState} from 'react';
import RejectedIcon from "@/lib/vendor/@material-ui/icons/src/NotInterested";
import { useHover } from "../common/withHover";
import { useRejectContent, RejectContentParams } from "../hooks/useRejectContent";
import ReplayIcon from '@/lib/vendor/@material-ui/icons/src/Replay';
import LWPopper from "../common/LWPopper";
import LWClickAwayListener from "../common/LWClickAwayListener";
import RejectContentDialog from "./RejectContentDialog";
import LWTooltip from "../common/LWTooltip";
import MetaInfo from "../common/MetaInfo";
import { useDialog } from '../common/withDialog';

export const RejectContentButton = ({contentWrapper, onReject}: {
  contentWrapper: RejectContentParams,
  /** Overrides the rejection dialog, for callers with their own rejection UI. */
  onReject?: () => void,
}) => {
  const { eventHandlers, anchorEl } = useHover();
  const { rejectContent, unrejectContent, rejectionTemplates } = useRejectContent();
  const { openDialog } = useDialog();
  const [showRejectionDialog, setShowRejectionDialog] = useState(false);
  const { document } = contentWrapper;

  const handleRejectContent = async (reason: string) => {
    const succeeded = await rejectContent({ reason, ...contentWrapper });
    if (succeeded) setShowRejectionDialog(false);
    return succeeded;
  };

  const openRejectionDialog = () => {
    openDialog({
      name: 'RejectContentDialog',
      contents: ({ onClose }) => (
        <RejectContentDialog
          rejectionTemplates={rejectionTemplates}
          rejectContent={handleRejectContent}
          displayName={document.user?.displayName}
          onClose={onClose}
        />
      ),
    });
  };

  return <span {...eventHandlers}>
    {document.rejected && <span>
      <LWTooltip title="Undo rejection">
        <ReplayIcon className="mr-1.5 size-[18px]" onClick={() => unrejectContent({ ...contentWrapper })}/>
      </LWTooltip>
    </span>}
    {!document.rejected && document.authorIsUnreviewed && <span className="flex cursor-pointer items-center text-grey-500 hover:opacity-50" onClick={onReject ?? openRejectionDialog}>
      <RejectedIcon className="mr-1.5 size-[18px]"/> <MetaInfo>Reject</MetaInfo>
    </span>}
    <LWPopper
      open={showRejectionDialog}
      anchorEl={anchorEl}
      clickable={true}
      allowOverflow={true}
      placement={"right-start"}
    >
      <LWClickAwayListener onClickAway={() => setShowRejectionDialog(false)}>
        <RejectContentDialog rejectionTemplates={rejectionTemplates} rejectContent={handleRejectContent} displayName={document.user?.displayName}/>
      </LWClickAwayListener>
    </LWPopper>
  </span>
}

export default RejectContentButton
