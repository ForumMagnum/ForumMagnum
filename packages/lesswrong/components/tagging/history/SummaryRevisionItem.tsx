import React, { useState } from 'react';
import SingleLineFeedEvent from "../../common/SingleLineFeedEvent";
import CompareRevisions from "../../revisions/CompareRevisions";
import ContentStyles from "../../common/ContentStyles";
import ForumIcon from "../../common/ForumIcon";
import TagRevisionItemShortMetadata from "../TagRevisionItemShortMetadata";
import { HISTORY_ICON_CLASSES } from "./historyIconClasses";

const SummaryRevisionItem = ({tag, collapsed, revision}: {
  tag: TagBasicInfo,
  collapsed: boolean,
  revision: RevisionHistorySummaryEdit,
}) => {
  const [expanded, setExpanded] = useState(false);
  const documentId = revision.documentId ?? '';

  const summary = revision.summary;
  
  function getShortDescription() {
    if (summary?.parentLens) {
      return <div>Summary of lens {summary.parentLens.tabTitle}: {`${summary.tabTitle}${summary.tabSubtitle ? ` (${summary.tabSubtitle})` : ""}`}</div>
    } else if (summary?.parentTag) {
      return <div>Summary: {`${summary.tabTitle}${summary.tabSubtitle ? ` (${summary.tabSubtitle})` : ""}`}</div>
    } else {
      return <div>(Deleted summary)</div>
    }
  }
  const shortDescription = getShortDescription();

  // TODO: There isn't a valid permalink-URL for revisions to summaries, currently.
  const url = '';

  const diffBody = <ContentStyles contentType="comment">
    <CompareRevisions
      trim={true}
      collectionName="MultiDocuments" fieldName="contents"
      documentId={documentId}
      versionBefore={null}
      versionAfter={revision.version}
      revisionAfter={revision}
    />
  </ContentStyles>

  return <SingleLineFeedEvent
    icon={<ForumIcon className={HISTORY_ICON_CLASSES} icon="Edit"/>}
    frame expands expanded={expanded || !collapsed} setExpanded={setExpanded}
    tooltip={(collapsed && !expanded) && diffBody}
  >
    {(collapsed && !expanded) && <TagRevisionItemShortMetadata tag={tag} itemDescription={shortDescription} url={url} revision={revision} />}
    {!(collapsed && !expanded) && <>
      <div><TagRevisionItemShortMetadata tag={tag} itemDescription={shortDescription} url={url} revision={revision} /></div>
      {diffBody}
    </>}
  </SingleLineFeedEvent>
}

export default SummaryRevisionItem;
