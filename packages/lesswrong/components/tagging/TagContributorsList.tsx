import React, {useState} from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import withErrorBoundary from '../common/withErrorBoundary'
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import { filterWhereFieldsNotNull } from '@/lib/utils/typeGuardUtils';
import UsersNameDisplay from "../users/UsersNameDisplay";
import Loading from "../vulcan-core/Loading";
import LWTooltip from "../common/LWTooltip";

const TagFullContributorsListQuery = gql(`
  query TagContributorsList($documentId: String) {
    tag(input: { selector: { documentId: $documentId } }) {
      result {
        ...TagFullContributorsList
      }
    }
  }
`);

const TagContributorsList = ({tag, onHoverUser}: {
  tag: TagPageFragment|TagPageWithRevisionFragment,
  onHoverUser?: (userId: string|null) => void,
}) => {
  const [expandLoadMore,setExpandLoadMore] = useState(false);
  
  const { loading: loadingMore, data } = useQuery(TagFullContributorsListQuery, {
    variables: { documentId: tag._id },
    skip: !expandLoadMore,
  });
  const tagWithExpandedList = data?.tag?.result;
  const expandedList = tagWithExpandedList?.contributors?.contributors;
  const loadMore = () => setExpandLoadMore(true);
  
  const contributorsList = expandedList ?? tag.contributors?.contributors;
  
  // Filter out tag-contributor entries where the user is null (which happens
  // if the contribution is by a deleted account)
  const nonMissingContributors = filterWhereFieldsNotNull(contributorsList, 'user');
  
  const hasLoadMore = !expandLoadMore && tag.contributors.totalCount > tag.contributors.contributors.length;
  
  return <div className="font-sans text-[1.16rem]">
    <div className="pt-1 pb-3">
      Contributors
    </div>
    
    {tag.contributors && nonMissingContributors.map((contributor: {
      user: UsersMinimumInfo;
      contributionScore: number;
      numCommits: number;
      voteCount: number;
    }) => <div key={contributor.user._id} className="py-1.5 pl-2 text-[1.1rem] text-grey-600 hover:text-max-intensity hover:[&_a]:text-max-intensity" >
      <LWTooltip
        className="inline-block w-6 text-center"
        placement="left"
        title={<span>
          {contributor.contributionScore} total points from {contributor.voteCount} votes on {contributor.numCommits} edits
        </span>}
      >
        {contributor.contributionScore}
      </LWTooltip>
      <span
        onMouseEnter={ev => {
          onHoverUser?.(contributor.user._id);
        }}
        onMouseLeave={ev => {
          onHoverUser?.(null);
        }}
      >
        <UsersNameDisplay user={contributor.user}/>
      </span>
    </div>)}
    {expandLoadMore && loadingMore && <Loading/>}
    {hasLoadMore && <div className="pt-2 text-grey-600"><a onClick={loadMore}>
      Load More
    </a></div>}
  </div>
}

export default registerComponent("TagContributorsList", TagContributorsList, {
  hocs: [withErrorBoundary],
});


