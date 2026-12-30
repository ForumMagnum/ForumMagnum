import React, { useState, useCallback, useEffect, useMemo } from 'react';
import moment from '@/lib/moment-timezone';
import { timeframeToTimeBlock, TimeframeType } from './timeframeUtils'
import { QueryLink } from '../../lib/reactRouterWrapper';
import ContentType, { ContentTypeString } from './PostsPage/ContentType';
import filter from 'lodash/filter';
import { useLocation } from '../../lib/routeUtil';
import { isFriendlyUI } from '../../themes/forumTheme';
import PostsItem from "./PostsItem";
import LoadMore from "../common/LoadMore";
import ShortformTimeBlock from "../shortform/ShortformTimeBlock";
import TagEditsTimeBlock from "../tagging/TagEditsTimeBlock";
import Divider from "../common/Divider";
import { Typography } from "../common/Typography";
import PostsTagsList from "../tagging/PostsTagsList";
import PostsLoading from "./PostsLoading";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { usePreloadNearViewport } from "@/components/hooks/usePreloadNearViewport";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const PostsListWithVotesMultiQuery = gql(`
  query multiPostPostsTimeBlockQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {
    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...PostsListWithVotesWithoutExcerpt
      }
      totalCount
    }
  }
`);

const PostExcerptQuery = gql(`
  query PostsTimeBlockItemExcerpt($documentId: String) {
    post(input: { selector: { documentId: $documentId } }) {
      result {
        _id
        contentsExcerpt {
          ...RevisionExcerptHighlight
        }
      }
    }
  }
`);

interface PostTypeOptions {
  name: ContentTypeString
  postIsType: (post: PostsBase) => boolean
  label: string
}

const postTypes: PostTypeOptions[] = [
  {name: 'frontpage', postIsType: (post: PostsBase) => !!post.frontpageDate, label: 'Frontpage Posts'},
  {name: 'personal', postIsType: (post: PostsBase) => !post.frontpageDate, label: 'Personal Blogposts'}
]

interface PostGroup {
  type: PostTypeOptions | null
  posts: PostsListWithVotesWithoutExcerpt[]
}

const getPostGroups = (posts: PostsListWithVotesWithoutExcerpt[], groupByPostType: boolean): PostGroup[] => groupByPostType
  ? postTypes.map(type => ({ type, posts: posts.filter(type.postIsType) }))
  : [{ type: null, posts }];

const PostsTimeBlockItem = ({post, showBottomBorder}: {
  post: PostsListWithVotesWithoutExcerpt,
  showBottomBorder: boolean,
}) => {
  const { ref, shouldPreload } = usePreloadNearViewport<HTMLDivElement>();
  const { data } = useQuery(PostExcerptQuery, {
    variables: { documentId: post._id },
    skip: !shouldPreload,
  });
  const contentsExcerpt = data?.post?.result?.contentsExcerpt ?? null;
  const postWithExcerpt = useMemo(() => ({ ...post, contentsExcerpt }), [post, contentsExcerpt]);

  return <div ref={ref}>
    <PostsItem
      post={postWithExcerpt}
      dense
      showBottomBorder={showBottomBorder}
      useCuratedDate={false}
    />
  </div>
}

export type PostsTimeBlockShortformOption = "all" | "none" | "frontpage";

const PostsTimeBlock = ({terms, timeBlockLoadComplete, dateForTitle, getTitle, before, after, hideIfEmpty, isMostRecent, timeframe, shortform = "all", includeTags=true, groupByPostType=true, showDivider=true, showTagFilter, linkTitle=true}: {
  terms: PostsViewTerms,
  timeBlockLoadComplete: () => void,
  dateForTitle: moment.Moment,
  getTitle: (size: 'xsDown'|'smUp'|null) => string,
  before: moment.Moment,
  after: moment.Moment,
  hideIfEmpty: boolean,
  isMostRecent: boolean,
  timeframe: TimeframeType,
  shortform?: PostsTimeBlockShortformOption,
  includeTags?: boolean,
  groupByPostType?: boolean,
  showDivider?: boolean,
  showTagFilter?: boolean,
  linkTitle?: boolean,
}) => {
  const [noShortform, setNoShortform] = useState(false);
  const [noTags, setNoTags] = useState(false);

  const [tagFilter, setTagFilter] = useState<string|null>(null)
  const {query} = useLocation()
  const displayPostsTagsList = showTagFilter ?? !!query.limit
  const timeBlock = timeframeToTimeBlock[timeframe];

  const { view, limit, sortedBy: selectedSorting, ...rest } = terms;
  // Age discounting is only useful within the most recent time block.
  const sortedBy = selectedSorting === "magic" && !isMostRecent ? "top" : selectedSorting;
  // Quick Takes don't have inflation-adjusted karma or tag relevance scores.
  const shortformSortBy = sortedBy === "topAdjusted" || sortedBy === "relevance" ? "top" : sortedBy;

  const { data, loading, loadMoreProps } = useQueryWithLoadMore(PostsListWithVotesMultiQuery, {
    variables: {
      selector: { [view]: { ...rest, sortedBy, before: before.toISOString(), after: after.toISOString() } },
      limit: limit ?? 10,
      enableTotal: true,
    },
    itemsPerPage: 50,
  });

  const posts = data?.posts?.results;
  const totalCount = data?.posts?.totalCount;

  const filteredPosts = tagFilter ? filter(posts, post => post.tags.map(tag=>tag._id).includes(tagFilter)) : posts

  const handleTagFilter = (tagId: string) => {
    if (tagFilter === tagId) { 
      setTagFilter(null)
    } else {
      setTagFilter(tagId)
    }
  }

  useEffect(() => {
    if (!loading && timeBlockLoadComplete) {
      timeBlockLoadComplete();
    }
  // No dependency list because we want this to be called even when it looks
  // like nothing has changed, to signal loading is complete
  });

  // Child component needs a way to tell us about the presence of shortforms
  const reportEmptyShortform = useCallback(() => {
    setNoShortform(true);
  }, []);
  const reportEmptyTags = useCallback(() => {
    setNoTags(true);
  }, []);
  const noPosts = !loading && (!filteredPosts || (filteredPosts.length === 0));
  // The most recent timeBlock is hidden if there are no posts or shortforms
  // on it, to avoid having an awkward empty partial timeBlock when it's close
  // to midnight.
  if (noPosts && noShortform && noTags && hideIfEmpty) {
    return null;
  }

  const postGroups = getPostGroups(filteredPosts ?? [], groupByPostType);

  const title = <Typography variant="headline" className="PostsTimeBlock-timeBlockTitle sticky z-1 py-1 type-post text-ellipsis whitespace-pre">
    {['yearly', 'monthly'].includes(timeframe) && <div>
      {getTitle(null)}
    </div>}
    {['weekly', 'daily'].includes(timeframe) && <div>
      <div className="max-sm:hidden">
        {getTitle('xsDown')}
      </div>
      <div className="sm:hidden">
        {getTitle('smUp')}
      </div>
    </div>}
  </Typography>;

  return (
    <div className="mb-8">
      {linkTitle
        ? <QueryLink merge rel="nofollow" query={{
            after: after.format("YYYY-MM-DD"),
            before: moment(before).add(1, 'd').format("YYYY-MM-DD"),
            limit: 100
          }}>
            {title}
          </QueryLink>
        : title
      }

      <div>
        { noPosts && <div className="ml-[23px] text-dim">
          No posts for {
          timeframe === 'daily'
            ? dateForTitle.format('MMMM Do YYYY')
              // Should be pretty rare. Basically people running off the end of
              // the Forum history on yearly
            : `this ${timeBlock}`
          }
        </div> }
        {displayPostsTagsList && <PostsTagsList posts={posts ?? null} currentFilter={tagFilter} handleFilter={handleTagFilter} expandedMinCount={0}/>}
        {postGroups.map(({type, posts: groupPosts}) => {
          if (groupPosts.length > 0 || (loading && isFriendlyUI())) {
            return <div key={type?.name ?? "ungrouped"}>
              {type && <div
                className={type.name === 'frontpage' ? "mb-1.5" : "my-1.5"}
              >
                <ContentType type={type.name} label={type.label} />
              </div>}
              <div className="mb-0 shadow-default">
                {!groupPosts.length && isFriendlyUI() && <PostsLoading placeholderCount={10} />}
                {groupPosts.map((post, i) =>
                  <PostsTimeBlockItem
                    key={post._id}
                    post={post}
                    showBottomBorder={i < groupPosts.length -1}
                  />
                )}
              </div>
            </div>
          }
        })}

        {(filteredPosts && filteredPosts.length < totalCount!) && <div className="mt-1.5">
          <LoadMore
            {...loadMoreProps}
          />
        </div>}

        {shortform !== "none" && <ShortformTimeBlock
          reportEmpty={reportEmptyShortform}
          before={before.toString()}
          after={after.toString()}
          terms={{
            view: "topShortform",
            sortBy: shortformSortBy,
            shortformFrontpage: shortform === "frontpage" ? true : undefined,
          }}
        />}

        {timeframe==="daily" && includeTags && <TagEditsTimeBlock
          before={before.toDate()}
          after={after.toDate()}
          reportEmpty={reportEmptyTags}
        />}
      </div>
      {showDivider && !loading && <div>
        <Divider wings={false} />
      </div>}
    </div>
  );
};

export default PostsTimeBlock;


