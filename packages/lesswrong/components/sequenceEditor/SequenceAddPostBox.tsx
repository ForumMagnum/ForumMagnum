import React from "react";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import { getSearchIndexName } from "@/lib/search/searchUtil";
import { useCurrentUser } from "../common/withUser";
import { useMessages } from "../common/withMessages";
import ForumIcon from "../common/ForumIcon";
import Loading from "../vulcan-core/Loading";
import SearchAutoComplete from "../search/SearchAutoComplete";
import PostsListEditorSearchHit from "../search/PostsListEditorSearchHit";
import PostsTitle from "../posts/PostsTitle";

/**
 * The current user's five most recently edited drafts (with drafts shared
 * with them, as in their drafts list) and ten most recent published posts,
 * listed before they start searching.
 */
const SequenceAddPostRecentPostsQuery = gql(`
  query SequenceAddPostRecentPosts($draftsSelector: PostSelector, $publishedSelector: PostSelector) {
    drafts: posts(selector: $draftsSelector, limit: 5, enableTotal: false) {
      results {
        ...PostsList
      }
    }
    published: posts(selector: $publishedSelector, limit: 10, enableTotal: false) {
      results {
        ...PostsList
      }
    }
  }
`);

const SECTION_LABEL_CLASSES = "px-3 pt-2.5 pb-1 text-[12px] font-semibold tracking-[0.04em] text-grey-alpha/45 uppercase";

/**
 * One of the author's recent posts in the add-post box. A post already in the
 * sequence (`chapterName` set) is shown disabled, with the chapter it's in
 * instead of its author.
 */
const RecentPostRow = ({ post, chapterName, onAdd }: {
  post: PostsList,
  chapterName: string | null,
  onAdd: (postId: string) => void,
}) => {
  return <button
    className="flex w-full cursor-pointer items-baseline gap-2 border-none bg-transparent px-3 py-[7px] text-left type-body2 hover:enabled:bg-grey-alpha/4 disabled:cursor-default disabled:opacity-50"
    disabled={chapterName !== null}
    onClick={() => onAdd(post._id)}
  >
    <span className="min-w-0 grow overflow-hidden">
      <PostsTitle post={post} isLink={false} showIcons={false} />
    </span>
    <span className="text-[12px] whitespace-nowrap text-grey-alpha/50">
      {chapterName !== null
        ? `Already in ${chapterName}`
        : `${post.user?.displayName ?? ""} · ${post.baseScore ?? 0} karma`}
    </span>
  </button>;
};

function renderSearchHit(hit: SearchPost) {
  return <PostsListEditorSearchHit hit={hit} />;
}

/**
 * An inline box for adding posts to a chapter: the site's standard post
 * search (which doesn't include drafts), above the author's recent drafts
 * and posts. `getChapterNameForPost` names the chapter a post is already in,
 * or returns null for posts not in the sequence; picking one of those from
 * search says where it is instead of adding it again.
 */
const SequenceAddPostBox = ({ onAdd, onClose, getChapterNameForPost }: {
  onAdd: (postId: string) => void,
  onClose: () => void,
  getChapterNameForPost: (postId: string) => string | null,
}) => {
  const currentUser = useCurrentUser();
  const { flash } = useMessages();

  const { data: recentData, loading: recentLoading } = useQuery(SequenceAddPostRecentPostsQuery, {
    variables: {
      draftsSelector: { drafts: {
        userId: currentUser?._id,
        sortDraftsBy: "lastModified",
        includeShared: currentUser?.draftsListShowShared !== false,
      } },
      publishedSelector: { userPosts: { userId: currentUser?._id } },
    },
    skip: !currentUser,
    ssr: false,
  });

  const recentDrafts = recentData?.drafts?.results ?? [];
  const recentPublished = recentData?.published?.results ?? [];

  const addFromSearch = (postId: string) => {
    const chapterName = getChapterNameForPost(postId);
    if (chapterName !== null) {
      flash(`That post is already in ${chapterName}.`);
      return;
    }
    onAdd(postId);
  };

  const recentRows = (posts: PostsList[]) => posts.map((post) => <RecentPostRow
    key={post._id}
    post={post}
    chapterName={getChapterNameForPost(post._id)}
    onAdd={onAdd}
  />);

  const renderRecentPosts = () => {
    if (recentLoading) {
      return <Loading />;
    }
    if (!recentDrafts.length && !recentPublished.length) {
      return <div className="p-3 text-[14px] text-grey-alpha/50">Search for a post to add</div>;
    }
    return <>
      {recentDrafts.length > 0 && <div className={SECTION_LABEL_CLASSES}>Your drafts</div>}
      {recentRows(recentDrafts)}
      {recentPublished.length > 0 && <div className={SECTION_LABEL_CLASSES}>Your recent posts</div>}
      {recentRows(recentPublished)}
    </>;
  };

  return <div className="mx-0 my-2 rounded-[8px] border border-grey-alpha/14 bg-panel-default">
    <div className="flex items-start gap-2 border-b border-grey-alpha/10 px-3 py-2">
      <div className="min-w-0 grow">
        <SearchAutoComplete
          indexName={getSearchIndexName("Posts")}
          resultType="Posts"
          clickAction={addFromSearch}
          renderSuggestion={renderSearchHit}
          placeholder="Search for a post to add"
          noSearchPlaceholder="Post ID"
        />
      </div>
      <button className="flex cursor-pointer border-none bg-transparent p-0.5 text-grey-alpha/50 hover:text-grey-alpha/90" onClick={onClose} title="Close">
        <ForumIcon icon="Close" className="[--icon-size:16px]" />
      </button>
    </div>
    <div className="max-h-80 overflow-y-auto">
      {renderRecentPosts()}
    </div>
  </div>;
};

export default SequenceAddPostBox;
