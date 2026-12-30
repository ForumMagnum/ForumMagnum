import React from 'react';
import LoadMore from "../common/LoadMore";
import TagsListItem from "./TagsListItem";
import FormatDate from "../common/FormatDate";
import MetaInfo from "../common/MetaInfo";
import UsersNameDisplay from "../users/UsersNameDisplay";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { gql } from "@/lib/generated/gql-codegen";

const SunshineTagFragmentMultiQuery = gql(`
  query multiTagNewTagsListQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {
    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...SunshineTagFragment
      }
      totalCount
    }
  }
`);

const NewTagsList = ({showHeaders = true}: {
  showHeaders?: boolean
}) => {
  const { data, loadMoreProps } = useQueryWithLoadMore(SunshineTagFragmentMultiQuery, {
    variables: {
      selector: { newTags: {} },
      limit: 4,
      enableTotal: true,
    },
    itemsPerPage: 20,
  });

  const results = data?.tags?.results;

  return <div className="mb-6 bg-panel-default px-3 pt-0.5 pb-3 type-content-numerals shadow-default">
    {showHeaders && <h2>New Wikitags</h2>}
    <table>
      <tbody>
        {results?.map(tag => <tr key={tag._id}>
          {tag.user && <td className="mr-3">
            <MetaInfo>
              <UsersNameDisplay user={tag.user}/>
            </MetaInfo>
          </td>}
          <td>
            <TagsListItem tag={tag}/>
          </td>
          <td>
            <MetaInfo>
              <FormatDate date={tag.createdAt}/>
            </MetaInfo>
          </td>
        </tr>)}
      </tbody>
    </table>
    <div className="mt-1.5 ml-0.5">
      <LoadMore {...loadMoreProps}/>
    </div>
  </div>
}

export default NewTagsList


