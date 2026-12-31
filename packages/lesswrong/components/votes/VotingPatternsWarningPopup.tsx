import React from 'react';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import { DialogContent } from "@/components/widgets/DialogContent";
import { DialogTitle } from "@/components/widgets/DialogTitle";
import LWDialog from "../common/LWDialog";

const VotingPatternsWarningPopup = ({onClose}: {
  onClose?: () => void,
}) => {
  return <LWDialog open={true}>
    <DialogTitle>
      Hang on there
    </DialogTitle>
    <DialogContent>
      <p>You're voting pretty fast. Please only vote on things you've actually read. Mass-voting directed towards a user or topic is against site rules.</p>
      
      <Button onClick={onClose}>
        Acknowledge
      </Button>
    </DialogContent>
  </LWDialog>
}

export default VotingPatternsWarningPopup;


