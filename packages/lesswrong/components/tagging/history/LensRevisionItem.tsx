import React, { useState } from 'react';
import { registerComponent } from '@/lib/vulcan-lib/components';
import { TagLens } from '@/lib/arbital/useTagLenses';
import withErrorBoundary from '@/components/common/withErrorBoundary';
import { tagGetRevisionLink } from '@/lib/collections/tags/helpers';
import SingleLineFeedEvent from "../../common/SingleLineFeedEvent";
import CompareRevisions from "../../revisions/CompareRevisions";
import TagRevisionItemShortMetadata from "../TagRevisionItemShortMetadata";
import ForumIcon from "../../common/ForumIcon";
import ContentStyles from "../../common/ContentStyles";
import { HISTORY_ICON_CLASSES } from "./historyIconClasses";

const LensRevisionItem = ({tag, collapsed, lens, revision, noContainer = false, showIcon = false}: {
  tag: TagBasicInfo,
  collapsed?: boolean,
  lens: Pick<TagLens, '_id' | 'slug' | 'tabTitle' | 'tabSubtitle'>,
  revision: RevisionHistoryEntry,
  noContainer?: boolean,
  showIcon?: boolean
}) => {
  const documentId = lens._id;

  const [expanded, setExpanded] = useState(false);
  if (!documentId || !revision) return null

  const revUrl = tagGetRevisionLink(tag, revision.version, lens);
  const lensShortDescription = <div>
    Lens: {`${lens.tabTitle}${lens.tabSubtitle ? ` (${lens.tabSubtitle})` : ""}`}
  </div>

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

  const contents = (collapsed && !expanded)
    ? <TagRevisionItemShortMetadata tag={tag} itemDescription={lensShortDescription} url={revUrl} revision={revision} />
    : <>
        <div><TagRevisionItemShortMetadata tag={tag} itemDescription={lensShortDescription} url={revUrl} revision={revision} /></div>
        {diffBody}
      </>

  return (noContainer
    ? contents
    : <SingleLineFeedEvent
        icon={showIcon ? <ForumIcon className={HISTORY_ICON_CLASSES} icon="Edit"/> : undefined}
        frame expands expanded={expanded || !collapsed} setExpanded={setExpanded}
        tooltip={!(expanded || !collapsed) && diffBody}
      >
        {contents}
      </SingleLineFeedEvent>
  );
}

export default registerComponent('LensRevisionItem', LensRevisionItem, {
  hocs: [withErrorBoundary]
});


