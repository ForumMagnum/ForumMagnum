import React, { useState } from 'react';
import { useCurrentUser } from '../common/withUser';
import classNames from 'classnames';
import { Link } from '@/lib/reactRouterWrapper';
import SunshineListTitle from "./SunshineListTitle";
import SunshineCuratedSuggestionsItem from "./SunshineCuratedSuggestionsItem";
import MetaInfo from "../common/MetaInfo";
import FormatDate from "../common/FormatDate";
import LoadMore from "../common/LoadMore";
import LWTooltip from "../common/LWTooltip";
import ForumIcon from "../common/ForumIcon";
import { useQuery } from "@/lib/crud/useQuery";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { gql } from "@/lib/generated/gql-codegen";

const PostsListMultiQuery = gql(`
  query multiPostsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {
    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...PostsList
      }
      totalCount
    }
  }
`);

const SunshineCurationPostsListMultiQuery = gql(`
  query multiSunshineCurationPostsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {
    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...SunshineCurationPostsList
      }
      totalCount
    }
  }
`);

const shouldShow = (atBottom: boolean, timeForCuration: boolean, currentUser: UsersCurrent | null, hasCurationDrafts: boolean) => {
  return (atBottom === hasCurationDrafts) || timeForCuration;
}

const hasCurationDrafts = (results: SunshineCurationPostsList[] | undefined): boolean => {
  if (!results || results.length === 0) return false;
  
  return results.some(post => post.curationNotices && post.curationNotices.length > 0);
}

const SunshineCuratedSuggestionsList = ({limit = 7, atBottom, setCurationPost, setHasDrafts}: {
  limit?: number,
  atBottom?: boolean,
  setCurationPost?: (post: PostsList) => void,
  setHasDrafts?: (hasDrafts: boolean) => void,
}) => {
  const currentUser = useCurrentUser();

  const [audioOnly, setAudioOnly] = useState<boolean>(false)

  const { data, loadMoreProps } = useQueryWithLoadMore(SunshineCurationPostsListMultiQuery, {
    variables: {
      selector: { sunshineCuratedSuggestions: { audioOnly } },
      limit,
      enableTotal: true,
    },
    itemsPerPage: 60,
  });

  const results = data?.posts?.results.filter(post => !post.reviewForCuratedUserId);

  const showLoadMore = !loadMoreProps.hidden;

  const { data: dataPostsList } = useQuery(PostsListMultiQuery, {
    variables: {
      selector: { curated: {} },
      limit: 1,
      enableTotal: false,
    },
    notifyOnNetworkStatusChange: true,
  });

  const curatedResults = dataPostsList?.posts?.results;
  const curatedDate = curatedResults ? new Date(curatedResults[0]?.curatedDate ?? 0) : new Date();
  const twoAndAHalfDaysAgo = new Date(new Date().getTime()-(2.5*24*60*60*1000));
  const timeForCuration = curatedDate <= twoAndAHalfDaysAgo;

  const hasDrafts = hasCurationDrafts(results);
  
  if (setHasDrafts) {
    setHasDrafts(hasDrafts);
  }

  if (currentUser?.hideSunshineSidebar) {
    return null
  }

  if (!shouldShow(!!atBottom, timeForCuration, currentUser, hasDrafts)) {
    return null
  }

  let statusClass = '';
  const daysSinceCurated = Math.floor(
    (new Date().getTime() - curatedDate.getTime()) / (24 * 60 * 60 * 1000)
  );
  if (daysSinceCurated >= 6) {
    statusClass = "border-[10px] border-error-main bg-error-main/19";
  } else if (daysSinceCurated >= 4) {
    statusClass = "border-4 border-error-main bg-error-main/8";
  } else if (daysSinceCurated >= 3) {
    statusClass = "border-[3px] border-error-main bg-error-main/6";
  }

  const needsDraftsText = !timeForCuration && !hasDrafts ? " (No drafts!)" : "";
  return (
    <div className={statusClass}>
      <SunshineListTitle>
        <Link to={`/admin/curation`}>Suggestions for Curated{needsDraftsText}</Link>
        <MetaInfo>
          <FormatDate date={curatedDate}/>
        </MetaInfo>
        <LWTooltip title="Filter to only show audio">
          <ForumIcon
            icon="VolumeUp"
            className={classNames(
              "cursor-pointer [--icon-size:14px] hover:opacity-50",
              audioOnly ? "text-primary-main" : "text-grey-500",
            )}
            onClick={() => setAudioOnly(!audioOnly)}
          />
        </LWTooltip>
      </SunshineListTitle>
      {results?.map(post =>
        <div key={post._id} >
          <SunshineCuratedSuggestionsItem post={post} setCurationPost={setCurationPost}/>
        </div>
      )}
      {showLoadMore && <div className="pl-4">
        <LoadMore {...loadMoreProps}/>
      </div>}
    </div>
  )
}

export default SunshineCuratedSuggestionsList;


