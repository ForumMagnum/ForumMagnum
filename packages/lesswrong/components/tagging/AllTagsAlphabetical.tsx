import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import AddBoxIcon from '@/lib/vendor/@material-ui/icons/src/AddBox';
import _sortBy from 'lodash/sortBy';
import { useCurrentUser } from '../common/withUser';
import { getTagCreateUrl, tagUserHasSufficientKarma } from '../../lib/collections/tags/helpers';
import TagsListItem from "./TagsListItem";
import SectionTitle from "../common/SectionTitle";
import SectionButton from "../common/SectionButton";
import Loading from "../vulcan-core/Loading";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const TagPreviewFragmentMultiQuery = gql(`
  query multiTagAllTagsAlphabeticalQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {
    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...TagPreviewFragment
      }
      totalCount
    }
  }
`);

const AllTagsAlphabetical = () => {
  const { forumType } = useForumType();
  const { data, loading } = useQuery(TagPreviewFragmentMultiQuery, {
    variables: {
      selector: { allTagsHierarchical: {} },
      limit: 750,
      enableTotal: false,
    },
    notifyOnNetworkStatusChange: true,
  });

  const results = data?.tags?.results;
  const currentUser = useCurrentUser()

  const alphabetical = _sortBy(results, tag=>tag.name)

  return (
    <div className="m-auto max-w-[1000px]">
      <SectionTitle
        title={`All Wikitags (${loading ? "loading" : results?.length})`}
        anchor={`all-wikitags`}
      >
        {tagUserHasSufficientKarma(currentUser, "new", forumType) &&
          <SectionButton>
            <AddBoxIcon/>
            <Link to={getTagCreateUrl()}>
              New Wikitag
            </Link>
          </SectionButton>
        }
      </SectionTitle>
      {loading && <Loading/>}
      <div className="mb-6 columns-5 gap-x-0 bg-panel-default p-5 [column-width:225px]">
        {alphabetical.map(tag => <TagsListItem key={tag._id} tag={tag} postCount={6}/>)}
      </div>
    </div>
  );
}

export default AllTagsAlphabetical


