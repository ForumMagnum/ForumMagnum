"use client";

import React, { useState, useEffect, useMemo } from "react";
import { AnalyticsContext } from "../../lib/analyticsEvents";
import { useCurrentUser } from "../common/withUser";
import Checkbox from "@/lib/vendor/@material-ui/core/src/Checkbox";
import Button from "@/lib/vendor/@material-ui/core/src/Button";
import IconButton from "@/lib/vendor/@material-ui/core/src/IconButton";
import LinearProgress from "@/lib/vendor/@material-ui/core/src/LinearProgress";
import debounce from "lodash/debounce";
import PostsItem from "../posts/PostsItem";
import CommentPool from "../comments/CommentPool/CommentPool";
import { singleLineInitialStates } from "../comments/CommentPool/standardInitialStates";
import ForumIcon from "../common/ForumIcon";
import SingleColumnSection from "../common/SingleColumnSection";
import LoadMore from "../common/LoadMore";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import DeferRender from "../common/DeferRender";

const CommentsListMultiQuery = gql(`
  query multiCommentAutocompleteModelSettingsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {
    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...CommentsList
      }
      totalCount
    }
  }
`);

const PostsListWithVotesMultiQuery = gql(`
  query multiPostAutocompleteModelSettingsQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {
    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...PostsListWithVotes
      }
      totalCount
    }
  }
`);

const MAX_TOKENS = 180000;
const TOKENS_PER_WORD = 1.3;
const MAX_AUTHOR_TOKENS = 50000;

const featuredAuthors = [
  { name: "Eliezer Yudkowsky", userId: "nmk3nLpQE89dMRzzN" },
  { name: "Scott Alexander", userId: "XgYW5s8njaYrtyP7q" },
  { name: "Gwern", userId: "BtbwfsEyeT4P2eqXu" },
];

type Author = {
  name: string;
  userId: string;
};

type SelectableListProps<T> = {
  items: T[];
  selectedItems: Record<string, boolean>;
  onToggle: (newSelectedItems: Record<string, boolean>) => void;
  onSelectAll: (items: T[], currentIndex: number) => void;
  ItemComponent: React.ComponentType<{ item: T }>;
};

const SelectableList = ({
  items,
  selectedItems,
  onToggle,
  onSelectAll,
  ItemComponent,
}: SelectableListProps<PostsList | CommentsList>) => {
  return (
    <div className="list-none p-0">
      {items.map((item, i) => (
        <div key={item._id} className="group/list-item-wrapper">
          <div className="relative flex items-start">
            <IconButton className="absolute top-1/2 -left-10 -translate-y-1/2 opacity-0 transition-opacity duration-200 ease-[ease] group-hover/list-item-wrapper:opacity-70" onClick={() => onSelectAll(items, i)}>
              <ForumIcon icon="PlaylistAdd" /> 
            </IconButton>
            <Checkbox
              checked={!!selectedItems[item._id]}
              onChange={() =>
                onToggle({
                  ...selectedItems,
                  [item._id]: !selectedItems[item._id],
                })
              }
              className="self-center p-2"
            />
            <div className="ml-4 w-[400px] flex-1">
              <ItemComponent item={item} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

type AuthorSectionProps = {
  author: Author;
  authorContent: Record<string, { posts?: any[]; comments?: any[] }>;
  selectedItems: Record<string, boolean>;
  onToggle: (newSelectedItems: Record<string, boolean>) => void;
  onSelectAll: (items: any[], currentIndex: number) => void;
};

const getItemTokens = (item: PostsListWithVotes | CommentsList) => {
  const contents = "contentsExcerpt" in item ? item.contentsExcerpt : item.contents;
  return (contents?.wordCount ?? 0) * TOKENS_PER_WORD;
};

const calculateTokens = (
  items: (PostsListWithVotes | CommentsList)[],
  selectedItems: Record<string, boolean>,
) => {
  return items.reduce((total: number, item) => {
    if (selectedItems[item._id]) {
      return total + getItemTokens(item);
    }
    return total;
  }, 0);
};

function useGetAuthorContent(authorId: string): {posts: PostsListWithVotes[], comments: CommentsList[]} {
  const { data } = useQuery(PostsListWithVotesMultiQuery, {
    variables: {
      selector: { userPosts: { userId: authorId, sortedBy: "top" } },
      limit: 100,
      enableTotal: true,
    },
    notifyOnNetworkStatusChange: true,
  });

  const posts = data?.posts?.results;

  const { data: dataCommentsList } = useQuery(CommentsListMultiQuery, {
    variables: {
      selector: { profileComments: { userId: authorId, sortBy: "top" } },
      limit: 200,
      enableTotal: true,
    },
    notifyOnNetworkStatusChange: true,
  });

  const comments = dataCommentsList?.comments?.results;

  const results = useMemo(() => ({posts: posts ?? [], comments: comments ?? []}), [posts, comments]);
  return results;
}

function useGetFeaturedAuthorsContent() {
  const author1Content = useGetAuthorContent(featuredAuthors[0].userId);
  const author2Content = useGetAuthorContent(featuredAuthors[1].userId);
  const author3Content = useGetAuthorContent(featuredAuthors[2].userId);

  const results = useMemo(() => ({
    [featuredAuthors[0].userId]: author1Content,
    [featuredAuthors[1].userId]: author2Content,
    [featuredAuthors[2].userId]: author3Content,
  }), [author1Content, author2Content, author3Content]);

  return results;
}

const AuthorSection = ({
  author,
  authorContent,
  selectedItems,
  onToggle,
  onSelectAll,
}: AuthorSectionProps) => {
  const [expanded, setExpanded] = useState(false);

  const postsTokens = useMemo(
    () => calculateTokens(authorContent[author.userId]?.posts ?? [], selectedItems),
    [authorContent, author.userId, selectedItems],
  );
  const commentsTokens = useMemo(
    () => calculateTokens(authorContent[author.userId]?.comments ?? [], selectedItems),
    [authorContent, author.userId, selectedItems],
  );

  const handleTokenChange = (contentType: "posts" | "comments", newValue: number) => {
    const items = authorContent[author.userId]?.[contentType] ?? [];
    let tokenCount = 0;
    const newSelectedItems = { ...selectedItems };

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const itemTokens = getItemTokens(item);
      if (tokenCount + itemTokens > newValue) {
        newSelectedItems[item._id] = false;
      } else {
        newSelectedItems[item._id] = true;
        tokenCount += itemTokens;
      }
    }

    onToggle(newSelectedItems);
  };

  return (
    <div className="mb-4 rounded-[4px] border border-grey-300">
      <div className="flex cursor-pointer items-center justify-between bg-grey-100 p-2">
        <div onClick={() => setExpanded(!expanded)}>
          {expanded ? <ForumIcon icon="ExpandLess" /> : <ForumIcon icon="ExpandMore" />}
          <h4>{author.name}</h4>
        </div>
        <div className="mb-4">
          <div className="mb-2 flex justify-between">
            <span>Posts Tokens:</span>
            <span>{Math.round(postsTokens)}</span>
          </div>
          <input
            type="range"
            min="0"
            max={MAX_AUTHOR_TOKENS}
            value={postsTokens}
            onChange={(e) => handleTokenChange("posts", Number(e.target.value))}
          />
        </div>
        <div className="mb-4">
          <div className="mb-2 flex justify-between">
            <span>Comments Tokens:</span>
            <span>{Math.round(commentsTokens)}</span>
          </div>
          <input
            type="range"
            min="0"
            max={MAX_AUTHOR_TOKENS}
            value={commentsTokens}
            onChange={(e) => handleTokenChange("comments", Number(e.target.value))}
          />
        </div>
      </div>
      {expanded && (
        <div className="p-4">
          <SelectableList
            items={authorContent[author.userId]?.posts ?? []}
            selectedItems={selectedItems}
            onToggle={onToggle}
            onSelectAll={onSelectAll}
            ItemComponent={({ item }) => <PostsItem post={item as PostsListWithVotes} />}
          />
          <SelectableList
            items={authorContent[author.userId]?.comments ?? []}
            selectedItems={selectedItems}
            onToggle={onToggle}
            onSelectAll={onSelectAll}
            ItemComponent={({ item }) => (
              <CommentPool
                treeOptions={{}}
                getInitialStates={singleLineInitialStates}
                comments={[item as CommentsList]}
              />
            )}
          />
        </div>
      )}
    </div>
  );
};

const debouncedSaveSelection = debounce((selectedItems: Record<string, boolean>, posts: PostsListWithVotes[], comments: CommentsList[], authorContent: {[x: string]: {posts: PostsListWithVotes[], comments: CommentsList[]}}) => {
  const selectedIds = Object.entries(selectedItems)
    .filter(([, isSelected]) => isSelected)
    .map(([id]) => id);

  const selectedPosts = selectedIds.filter(
    (id) =>
      posts?.some((post: PostsListWithVotes) => post._id === id) ||
      featuredAuthors.some((author) =>
        authorContent[author.userId]?.posts?.some((post: PostsListWithVotes) => post._id === id),
      ),
  );
  const selectedComments = selectedIds.filter(
    (id) =>
      comments?.some((comment: CommentsList) => comment._id === id) ||
      featuredAuthors.some((author) =>
        authorContent[author.userId]?.comments?.some((comment: CommentsList) => comment._id === id),
      ),
  );

  localStorage.setItem("selectedTrainingPosts", JSON.stringify(selectedPosts));
  localStorage.setItem("selectedTrainingComments", JSON.stringify(selectedComments));
}, 200);

const AutocompleteModelSettingsInner = () => {
  const currentUser = useCurrentUser();
  const [selectedItems, setSelectedItems] = useState<Record<string, boolean>>(() => {
    const savedPosts = JSON.parse(localStorage.getItem("selectedTrainingPosts") ?? "[]");
    const savedComments = JSON.parse(localStorage.getItem("selectedTrainingComments") ?? "[]");
    const initialSelectedItems: Record<string, boolean> = {};
    [...savedPosts, ...savedComments].forEach((id) => {
      initialSelectedItems[id] = true;
    });
    return initialSelectedItems;
  });
  const [tokenCount, setTokenCount] = useState(0);

  const { data: dataPostsListWithVotes, error: postsError, loadMoreProps: postsLoadMoreProps } = useQueryWithLoadMore(PostsListWithVotesMultiQuery, {
    variables: {
      selector: { userPosts: { userId: currentUser?._id, sortedBy: "top" } },
      limit: 20,
      enableTotal: true,
    },
  });

  const posts = dataPostsListWithVotes?.posts?.results;

  const { data: dataCommentsList, error: commentsError, loadMoreProps: commentsLoadMoreProps } = useQueryWithLoadMore(CommentsListMultiQuery, {
    variables: {
      selector: { profileComments: { userId: currentUser?._id, sortBy: "top" } },
      limit: 30,
      enableTotal: true,
    },
  });

  const comments = dataCommentsList?.comments?.results;

  const authorContent = useGetFeaturedAuthorsContent()

  useEffect(() => {
    const allItems = [
      ...(posts ?? []),
      ...(comments ?? []),
      ...featuredAuthors.flatMap((author) => [
        ...(authorContent[author.userId]?.posts ?? []),
        ...(authorContent[author.userId]?.comments ?? []),
      ]),
    ];
    setTokenCount(calculateTokens(allItems, selectedItems));

    debouncedSaveSelection(selectedItems, posts ?? [], comments ?? [], authorContent);
  }, [selectedItems, posts, comments, authorContent]);

  const handleSelectAll = (items: Array<{ _id: string }>, currentIndex: number) => {
    const newSelectedItems = { ...selectedItems };
    items.slice(0, currentIndex + 1).forEach((item) => {
      newSelectedItems[item._id] = true;
    });
    setSelectedItems(newSelectedItems);
  };

  const handleSubmit = () => {};

  if (postsError || commentsError) return null;

  const sortedPosts = [...(posts ?? [])].sort((a, b) => (b.baseScore ?? 0) - (a.baseScore ?? 0));
  const sortedComments = [...(comments ?? [])].sort((a, b) => (b.baseScore ?? 0) - (a.baseScore ?? 0));

  return (
    <AnalyticsContext pageContext="AutocompleteModelSettingsPage">
      <SingleColumnSection>
        <div>
          <h2>Select items for autocomplete model training</h2>

          <div className="sticky top-0 z-5 mask-[linear-gradient(var(--lw-color-always-black)_75%,transparent)] p-2 backdrop-blur-[5px]">
            <div className="mt-4 mb-2">
              <LinearProgress variant="determinate" value={(tokenCount / MAX_TOKENS) * 100} />
            </div>
            <div className="mt-2 text-center">
              {Math.round(tokenCount)} / {MAX_TOKENS} tokens used
            </div>
          </div>

          <div className="mb-8">
            <h3>Featured Authors</h3>
            {featuredAuthors.map((author) => (
              <AuthorSection
                key={author.userId}
                author={author}
                authorContent={authorContent}
                selectedItems={selectedItems}
                onToggle={setSelectedItems}
                onSelectAll={handleSelectAll}
              />
            ))}
          </div>

          <div className="mb-8">
            <h3>Posts</h3>
            <SelectableList
              items={sortedPosts}
              selectedItems={selectedItems}
              onToggle={setSelectedItems}
              onSelectAll={handleSelectAll}
              ItemComponent={({ item }) => <PostsItem post={item as PostsListWithVotes} />}
            />
            <LoadMore {...postsLoadMoreProps} />
          </div>

          <div className="mb-8">
            <h3>Comments</h3>
            <SelectableList
              items={sortedComments}
              selectedItems={selectedItems}
              onToggle={setSelectedItems}
              onSelectAll={handleSelectAll}
              ItemComponent={({ item }) => (
                <CommentPool
                  treeOptions={{}}
                  getInitialStates={singleLineInitialStates}
                  comments={[item as CommentsList]}
                />
              )}
            />
            <LoadMore {...commentsLoadMoreProps} />
          </div>

          <Button
            variant="contained"
            color="primary"
            onClick={handleSubmit}
            className="mt-4"
            disabled={Object.values(selectedItems).filter(Boolean).length === 0 || tokenCount > MAX_TOKENS}
          >
            Use Selected for Training
          </Button>
        </div>
      </SingleColumnSection>
    </AnalyticsContext>
  );
};

const AutocompleteModelSettings= () => {
  return <DeferRender ssr={false}>
    <AutocompleteModelSettingsInner/>
  </DeferRender>
}

export default AutocompleteModelSettings;

