import React from 'react';
import { userCanDo } from '../../lib/vulcan-users/permissions';
import { useCurrentUser } from '../common/withUser';
import SunshineListCount from "./SunshineListCount";
import SunshineListTitle from "./SunshineListTitle";
import SunshineNewPostsItem from "./SunshineNewPostsItem";
import LoadMore from "../common/LoadMore";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { gql } from "@/lib/generated/gql-codegen";
import { safeForDarkMode } from '@/components/hooks/defineStyles';

const SunshinePostsListMultiQuery = gql(`
  query multiPostSunshineNewPostsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {
    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...SunshinePostsList
      }
      totalCount
    }
  }
`);

const SunshineNewPostsList = () => {
  const { data, refetch, loadMoreProps } = useQueryWithLoadMore(SunshinePostsListMultiQuery, {
    variables: {
      selector: { sunshineNewPosts: {} },
      limit: 10,
      enableTotal: true,
    },
  });

  const results = data?.posts?.results.filter(post => !post.reviewedByUserId);

  const totalCount = data?.posts?.totalCount ?? 0;
  const showLoadMore = !loadMoreProps.hidden;

  const currentUser = useCurrentUser();
  if (results && results.length && userCanDo(currentUser, "posts.moderate.all")) {
    return (
      <div className={safeForDarkMode("bg-[rgba(0,80,0,0.08)]")}>
        <SunshineListTitle>
          Unreviewed Posts <SunshineListCount count={totalCount}/>
        </SunshineListTitle>
        {results.map(post =>
          <div key={post._id} >
            <SunshineNewPostsItem post={post} refetch={refetch}/>
          </div>
        )}
      
      {showLoadMore && <div className="pl-4">
        <LoadMore {...loadMoreProps}/>
      </div>}
      </div>
    )
  } else {
    return null
  }
}

export default SunshineNewPostsList;


