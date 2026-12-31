import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import classNames from 'classnames';
import { tagGetDiscussionUrl } from '../../lib/collections/tags/helpers';
import CommentPool from "../comments/CommentPool/CommentPool";
import { standardInitialStates } from "../comments/CommentPool/standardInitialStates";
import Loading from "../vulcan-core/Loading";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const CommentsListMultiQuery = gql(`
  query multiCommentTagDiscussionQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {
    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...CommentsList
      }
      totalCount
    }
  }
`);

const ROOT_CLASSES = "max-h-[600px] w-[400px] overflow-y-auto";

const TagDiscussion = ({tag}: {
  tag: TagFragment | TagBasicInfo | TagCreationHistoryFragment
}) => {
  const { data, loading } = useQuery(CommentsListMultiQuery, {
    variables: {
      selector: { tagDiscussionComments: { tagId: tag?._id } },
      limit: 7,
      enableTotal: true,
    },
    skip: !tag?._id,
    fetchPolicy: 'cache-and-network',
    notifyOnNetworkStatusChange: true,
  });

  const results = data?.comments?.results;
  const totalCount = data?.comments?.totalCount ?? 0;

  if (!tag) return null
  if (loading) return <div  className={classNames(ROOT_CLASSES, "h-[100px] p-5")} ><Loading /></div>
  if (results?.length === 0) return null
  
  return <div className={classNames(ROOT_CLASSES, "p-1.5")}>
    {results && <CommentPool
      treeOptions={{
        tag: tag,
        postPage: true,
        showCollapseButtons: true
      }}
      getInitialStates={standardInitialStates({ topLevelStartsOpen: true })}
      totalComments={totalCount}
      comments={results}
      expandAllOnSearch
    />}
    <Link
      to={tagGetDiscussionUrl(tag)}
      className="ml-1.5 type-body2 text-primary-main type-content-numerals"
    >
      See all
    </Link>
  </div>
}

export default TagDiscussion;


