import React from 'react';
import { DialogContent } from "@/components/widgets/DialogContent";
import LWDialog from "../../common/LWDialog";

const ArbitalImportRevisionDetails = ({onClose, revision}: {
  onClose: () => void,
  revision: RevisionHistoryEntry
}) => {
  return <LWDialog open={true} onClose={onClose}>
    <DialogContent>
      <h1 className="mt-0">Imported from Arbital</h1>
      <div className="mb-4 italic">
        This revision was imported from Arbital, where it was originally written in Markdown, shown below.
      </div>
      <div className="whitespace-pre-line">
        {revision.legacyData?.arbitalMarkdown}
      </div>
    </DialogContent>
  </LWDialog>
}

export default ArbitalImportRevisionDetails;
