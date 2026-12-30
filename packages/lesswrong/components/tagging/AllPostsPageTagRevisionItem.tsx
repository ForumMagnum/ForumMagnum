import React from 'react';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import Loading from "../vulcan-core/Loading";
import TagRevisionItem from "./TagRevisionItem";
import LensRevisionItem from "./history/LensRevisionItem";

const RevisionHistoryEntryQuery = gql(`
  query AllPostsPageTagRevisionItem($documentId: String) {
    revision(input: { selector: { documentId: $documentId } }) {
      result {
        ...RevisionHistoryEntry
      }
    }
  }
`);

const ROOT_CLASSES = "mb-4 ml-2 rounded-l-[2px] rounded-r-none border-t border-r-0 border-b border-l border-[light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))] bg-panel-comment-node-even p-3";

const AllPostsPageTagRevisionItem = ({tag, revisionId, documentId}: {
  tag: TagHistoryFragment,
  revisionId: string,
  documentId: string,
}) => {
  const { loading, data } = useQuery(RevisionHistoryEntryQuery, {
    variables: { documentId: revisionId },
    fetchPolicy: 'cache-first',
  });
  const revision = data?.revision?.result;
  
  if (loading)
    return <Loading/>
  
  if (!revision) {return null;}

  if (revision.collectionName === 'Tags') {
    return <div className={ROOT_CLASSES}>
      <TagRevisionItem tag={tag} revision={revision} documentId={documentId} headingStyle="abridged" noContainer={true} />
    </div>
  } else {
    const lens = tag.lensesIncludingDeleted.find(l => l._id === revision.documentId);
    // This shouldn't ever actually happen
    if (!lens) {
      return null;
    } else {
      return <div className={ROOT_CLASSES}>
        <LensRevisionItem tag={tag} lens={lens} revision={revision} noContainer={true} />
      </div>
    }
  }
}

export default AllPostsPageTagRevisionItem


