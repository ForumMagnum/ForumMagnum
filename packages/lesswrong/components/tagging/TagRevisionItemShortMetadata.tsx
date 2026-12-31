import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { useDialog } from '../common/withDialog';
import { ArbitalLogo } from '../icons/ArbitalLogo';
import ArbitalImportRevisionDetails from "./history/ArbitalImportRevisionDetails";
import FormatDate from "../common/FormatDate";
import UsersNameDisplay from "../users/UsersNameDisplay";
import MetaInfo from "../common/MetaInfo";
import LWTooltip from "../common/LWTooltip";
import ChangeMetricsDisplay from "./ChangeMetricsDisplay";
import SmallSideVote from "../votes/SmallSideVote";
import ForumIcon from "../common/ForumIcon";

const TagRevisionItemShortMetadata = ({tag, url, itemDescription, revision}: {
  tag: TagBasicInfo,
  url: string,
  itemDescription?: React.ReactNode,
  revision: RevisionHistoryEntry,
}) => {
  const { openDialog } = useDialog();
  
  function showArbitalImportDetails() {
    openDialog({
      name: "ArbitalImportRevisionDetails",
      contents: ({onClose}) => <ArbitalImportRevisionDetails
        onClose={onClose}
        revision={revision}
      />
    });
  }
  
  return <>
    {itemDescription}
    <span className="mr-3 text-[1.16rem] font-semibold text-normal type-content-numerals">
      <UsersNameDisplay user={revision.user}/>
    </span>
    {" "}
    <Link to={url} rel="nofollow">
      <LWTooltip title="View Selected Revision"><>
        <MetaInfo>
          v{revision.version}
        </MetaInfo>
        <MetaInfo>
          <FormatDate tooltip={false} format={"MMM Do YYYY z"} date={revision.editedAt}/>{" "}
        </MetaInfo>
      </></LWTooltip>
    </Link>
    {" "}
    {revision.skipAttributions && <>
      <LWTooltip title="Excluded from author-attribution.">
        <span className="mr-4 cursor-pointer align-middle [--icon-size:20px]">
          <ForumIcon icon="Clear"/>
        </span>
      </LWTooltip>
    </>}
    {revision.legacyData?.arbitalPageId && <>
      <LWTooltip title="Imported from Arbital. Click to view original Markdown.">
        <span onClick={showArbitalImportDetails}>
          <ArbitalLogo className="mr-4 size-3 cursor-pointer fill-grey-600 align-baseline" strokeWidth={0.7}/>
        </span>
      </LWTooltip>
    </>}
    <MetaInfo>
      <Link to={url} rel="nofollow">
        <ChangeMetricsDisplay changeMetrics={revision.changeMetrics}/>
        {" "}
        {revision.commitMessage}
      </Link>
    </MetaInfo>
    {" "}
    <MetaInfo><SmallSideVote
      document={revision}
      collectionName="Revisions"
    /></MetaInfo>
  </>;
}

export default TagRevisionItemShortMetadata


