import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import type { ToCDisplayOptions } from '../posts/TableOfContents/TableOfContentsList';
import TableOfContents from "../posts/TableOfContents/TableOfContents";
import TableOfContentsRow from "../posts/TableOfContents/TableOfContentsRow";
import TagContributorsList from "./TagContributorsList";

const TagTableOfContents = ({tag, expandAll, showContributors, onHoverContributor, displayOptions}: {
  tag: TagPageFragment|AllTagsPageFragment
  expandAll?: () => void,
  showContributors: boolean,
  onHoverContributor?: (contributorId: string) => void,
  displayOptions?: ToCDisplayOptions,
}) => {
  if (!tag.tableOfContents) {
    return null;
  }
  return (
    <span className="relative top-3">
      <TableOfContents
        sectionData={tag.tableOfContents}
        title={tag.name}
        onClickSection={expandAll}
        displayOptions={displayOptions}
      />
      <Link to={`/w/random`} className="my-2 inline-block type-comment text-[1.16rem] text-grey-600">
        Random Wikitag
      </Link>
      {"contributors" in tag && (
        <>
          <TableOfContentsRow href="#" divider={true} />
          <TagContributorsList onHoverUser={onHoverContributor} tag={tag} />
        </>
      )}
    </span>
  );
}

export default TagTableOfContents;


