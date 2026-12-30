import React from 'react';
import TagRevisionItem from "../tagging/TagRevisionItem";

/**
 * This component's only job is to filter out tag edits that shouldn't be shown.
 * Otherwise it's just a wrapper around TagRevisionItem.
 */
function RecentDiscussionTagRevisionItem({
  tag,
  collapsed=false,
  headingStyle,
  revision,
  documentId,
}: {
  tag: TagBasicInfo,
  collapsed?: boolean,
  headingStyle: "full"|"abridged",
  revision: RevisionHistoryEntry,
  documentId: string,
}) {
  if (tag.adminOnly) {
    return null
  }

  return <div className="relative mb-8 rounded-sm bg-panel-recent-discussion-thread px-4 pt-[18px] pb-3 shadow-default max-sm:px-3.5 max-sm:pt-4">
    <TagRevisionItem
      noContainer
      tag={tag}
      collapsed={collapsed}
      headingStyle={headingStyle}
      revision={revision}
      documentId={documentId}
    />
  </div>
}

export default RecentDiscussionTagRevisionItem;
