"use client";

import React, { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { gql } from "@/lib/generated/gql-codegen";
import { useQuery } from "@/lib/crud/useQuery";
import moment from "moment";
import classNames from "classnames";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
  MouseSensor,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import PopperCard from "@/components/common/PopperCard";
import type { Placement as PopperPlacementType } from "popper.js";

const UserTopPostsQuery = gql(`
  query UserTopPostsForManager($selector: PostSelector, $limit: Int) {
    posts(selector: $selector, limit: $limit) {
      results {
        ...PostsList
      }
    }
  }
`);

interface PostItem {
  _id: string;
  title: string;
  baseScore: number;
  postedAt: string;
}

const SwapIcon = () => {
  return (
    <svg className="size-4 text-primary-main" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M21 7.5L8 7.5M21 7.5L16.6667 3M21 7.5L16.6667 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M4 16.5L17 16.5M4 16.5L8.33333 21M4 16.5L8.33333 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
};

const DragDots = () => {
  return (
    <div className="flex h-7 flex-col justify-between py-px [&>span]:size-[3px] [&>span]:rounded-full [&>span]:bg-grey-alpha/25">
      <span />
      <span />
      <span />
      <span />
      <span />
    </div>
  );
};

function computePlacement(anchorEl: HTMLElement): PopperPlacementType {
  const rect = anchorEl.getBoundingClientRect();
  const viewportHeight = window.innerHeight;
  // If the anchor is in the lower 40% of the viewport, show above
  if (rect.bottom > viewportHeight * 0.6) {
    return "top-start";
  }
  return "bottom-start";
}

function handleDocumentMouseDown(
  event: MouseEvent,
  searchRef: React.RefObject<HTMLDivElement | null>,
  anchorEl: HTMLElement | null,
  closeSearch: () => void
) {
  const target = event.target as Node;
  // Don't close if clicking inside the search dialog or on the anchor (swap button)
  if (searchRef.current?.contains(target)) return;
  if (anchorEl?.contains(target)) return;
  closeSearch();
}

function handleDocumentKeyDown(event: KeyboardEvent, closeSearch: () => void) {
  if (event.key === "Escape") {
    closeSearch();
  }
}

function SortablePostRow({
  post,
  index,
  showSwapButtons,
  isSwapActive,
  activeDragId,
  onSwapClick,
}: {
  post: PostItem;
  index: number;
  showSwapButtons: boolean;
  isSwapActive: boolean;
  activeDragId: string | null;
  onSwapClick: (index: number, anchorEl: HTMLElement) => void;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: post._id });

  const setSortableAndCardRef = useCallback((node: HTMLDivElement | null) => {
    setNodeRef(node);
    cardRef.current = node;
  }, [setNodeRef]);

  const handleContentClick = useCallback(() => {
    if (!showSwapButtons || !cardRef.current) return;
    onSwapClick(index, cardRef.current);
  }, [showSwapButtons, onSwapClick, index]);

  const cardStyle: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
    position: "relative" as const,
    flex: 1,
  };

  const isPlaceholder = activeDragId === post._id;

  return (
    <div className="flex items-center gap-3">
      <div className="min-w-4 shrink-0 text-center text-[0.875rem] font-semibold text-grey-500">{index + 1}</div>
      <div
        ref={setSortableAndCardRef}
        style={cardStyle}
        className="flex flex-1 items-center rounded-[6px] border border-grey-400 bg-page-active-area-background px-3 py-2"
      >
        <div
          className={classNames(
            "-ml-1 flex touch-none items-center self-stretch py-0 pr-3 pl-1 hover:[&_span]:bg-grey-alpha/55",
            isDragging ? "cursor-grabbing [&_span]:bg-grey-alpha/55" : "cursor-grab",
          )}
          {...attributes}
          {...listeners}
        >
          <DragDots />
        </div>
        <div className="min-w-0 flex-1 cursor-pointer hover:[&+button]:bg-primary-main/8" onClick={handleContentClick}>
          <span className="mt-[15px] text-[1.0625rem] font-medium text-normal">
            {post.title}
          </span>
          <div className="mt-[3px] text-[0.8125rem] text-dim">
            {post.baseScore} · {moment(new Date(post.postedAt)).fromNow()}
          </div>
        </div>
        {showSwapButtons && (
          <button
            className={classNames(
              "ml-3 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border border-primary-main transition-[background-color] duration-150 hover:bg-primary-main/8",
              isSwapActive ? "bg-primary-main/8" : "bg-transparent",
            )}
            onClick={(e) => onSwapClick(index, e.currentTarget)}
            type="button"
          >
            <SwapIcon />
          </button>
        )}
      </div>
    </div>
  );
}

export const TopPostsManager = ({
  userId,
  pinnedPostIds,
  hideTopPosts,
  updatePinnedPosts,
}: {
  userId: string;
  pinnedPostIds: string[] | null | undefined;
  hideTopPosts: boolean | null | undefined;
  updatePinnedPosts: (fields: { pinnedPostIds?: string[]; hideProfileTopPosts?: boolean }) => void;
}) => {
  const orderedPostIds = useMemo(() => pinnedPostIds ?? [], [pinnedPostIds]);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [swapSlotIndex, setSwapSlotIndex] = useState<number | null>(null);
  const [swapAnchorEl, setSwapAnchorEl] = useState<HTMLElement | null>(null);
  const [swapPlacement, setSwapPlacement] = useState<PopperPlacementType>("bottom-start");
  const [swapDialogWidth, setSwapDialogWidth] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const searchRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const mouse = useSensor(MouseSensor, { activationConstraint: { distance: 5 } });
  const pointer = useSensor(PointerSensor, { activationConstraint: { distance: 5 } });
  const keyboard = useSensor(KeyboardSensor);
  const sensors = useSensors(mouse, pointer, keyboard);

  const { data, loading } = useQuery(UserTopPostsQuery, {
    variables: { 
      selector: userId ? { 
        userPosts: { userId, sortedBy: "top" }
      } : undefined,
      limit: 50,
    },
    skip: !userId,
    fetchPolicy: "network-only",
  });

  const allPosts = useMemo(() => data?.posts?.results ?? [], [data?.posts?.results]);
  const postCount = allPosts.length;

  // For 2-4 posts, show all posts (no swap buttons)
  // For 5+ posts, show top 4 with swap buttons
  const defaultPosts = postCount <= 4 ? allPosts.slice(0, postCount) : allPosts.slice(0, 4);
  const defaultPostIds = defaultPosts.map((post) => post._id);
  const showSwapButtons = postCount >= 5;
  const topPostsHidden = hideTopPosts ?? false;
  const hasCustomization = orderedPostIds.length > 0 && orderedPostIds.join(",") !== defaultPostIds.join(",");

  // Use custom order if set, otherwise default
  const postsToShow = !topPostsHidden
    ? (
      orderedPostIds.length > 0
        ? orderedPostIds.map(id => allPosts.find(p => p._id === id)).filter((p): p is NonNullable<typeof p> => !!p)
        : defaultPosts
    )
    : defaultPosts;

  const postIds = postsToShow.map(p => p._id);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    if (topPostsHidden) return;
    setActiveDragId(event.active.id as string);
  }, [topPostsHidden]);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    if (topPostsHidden) return;
    setActiveDragId(null);
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const currentIds = orderedPostIds.length > 0 ? orderedPostIds : postIds;
      const oldIndex = currentIds.indexOf(active.id as string);
      const newIndex = currentIds.indexOf(over.id as string);
      if (oldIndex !== -1 && newIndex !== -1) {
        updatePinnedPosts({ pinnedPostIds: arrayMove(currentIds, oldIndex, newIndex) });
      }
    }
  }, [orderedPostIds, postIds, updatePinnedPosts, topPostsHidden]);

  const handleDragCancel = useCallback(() => {
    setActiveDragId(null);
  }, []);

  const handleRestoreDefaults = useCallback(() => {
    updatePinnedPosts({ hideProfileTopPosts: false, pinnedPostIds: defaultPostIds });
  }, [updatePinnedPosts, defaultPostIds]);

  const handleHideTopPosts = useCallback(() => {
    updatePinnedPosts({ hideProfileTopPosts: true });
    setSwapSlotIndex(null);
    setSwapAnchorEl(null);
    setSearch("");
  }, [updatePinnedPosts]);

  const handleShowTopPosts = useCallback(() => {
    updatePinnedPosts({ hideProfileTopPosts: false });
  }, [updatePinnedPosts]);

  const handleSwapClick = useCallback((index: number, anchorEl: HTMLElement) => {
    if (topPostsHidden) return;
    setSwapSlotIndex(prevIndex => {
      if (prevIndex === index) {
        setSwapAnchorEl(null);
        return null;
      }
      // anchorEl may be the card itself (content click) or the swap button;
      // if it's a button, walk up to the parent card
      const cardEl = anchorEl.tagName === "BUTTON"
        ? (anchorEl.parentElement as HTMLElement | null) ?? anchorEl
        : anchorEl;
      setSwapAnchorEl(cardEl);
      setSwapPlacement(computePlacement(cardEl));
      setSwapDialogWidth(cardEl.offsetWidth);
      return index;
    });
    setSearch("");
  }, [topPostsHidden]);

  const handleCloseSearch = useCallback(() => {
    setSwapSlotIndex(null);
    setSwapAnchorEl(null);
    setSearch("");
  }, []);

  const handleSwapSelect = useCallback((postId: string) => {
    if (topPostsHidden) return;
    if (swapSlotIndex === null) return;
    if (postIds.includes(postId)) return;
    const currentIds = orderedPostIds.length > 0 ? orderedPostIds : postIds;
    const newIds = [...currentIds];
    newIds[swapSlotIndex] = postId;
    updatePinnedPosts({ hideProfileTopPosts: false, pinnedPostIds: newIds });
    setSwapSlotIndex(null);
    setSwapAnchorEl(null);
    setSearch("");
  }, [swapSlotIndex, orderedPostIds, postIds, updatePinnedPosts, topPostsHidden]);

  const filteredPosts = useMemo(() => {
    if (!search.trim()) return allPosts;
    const term = search.toLowerCase();
    return allPosts.filter(p => p.title.toLowerCase().includes(term));
  }, [allPosts, search]);

  useEffect(() => {
    if (swapSlotIndex === null) return;
    const onMouseDown = (e: MouseEvent) => handleDocumentMouseDown(e, searchRef, swapAnchorEl, handleCloseSearch);
    const onKeyDown = (e: KeyboardEvent) => handleDocumentKeyDown(e, handleCloseSearch);
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [swapSlotIndex, swapAnchorEl, handleCloseSearch]);

  // Focus the search input after the popper has positioned, using
  // preventScroll to avoid the browser jumping the page.
  useEffect(() => {
    if (swapSlotIndex === null) return;
    const frameId = requestAnimationFrame(() => {
      searchInputRef.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frameId);
  }, [swapSlotIndex]);

  // Don't show if loading or user has fewer than 4 posts
  if (loading || postCount < 4) {
    return null;
  }

  return (
    <div className="relative mb-6">
      <PopperCard
        open={swapSlotIndex !== null}
        anchorEl={swapAnchorEl}
        placement={swapPlacement}
        className="-my-px rounded-[6px] border border-grey-400 p-3 shadow-none"
        style={swapDialogWidth ? { width: swapDialogWidth } : undefined}
      >
        <div ref={searchRef}>
          <input
            ref={searchInputRef}
            className="mb-2 w-full rounded-[6px] border border-grey-400 bg-paper px-3 py-2.5 font-sans text-[0.9375rem] outline-none placeholder:text-dim40 placeholder:opacity-100 focus:border focus:border-grey-400 focus:placeholder:text-dim40"
            placeholder="Search your posts"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <ul className="m-0 max-h-[120px] scrollbar-thin [scrollbar-color:--alpha(var(--lw-color-grey-alpha)/10%)_transparent] [scrollbar-gutter:auto] list-none overflow-auto p-0 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-[5px] [&::-webkit-scrollbar-thumb]:border [&::-webkit-scrollbar-thumb]:border-transparent [&::-webkit-scrollbar-thumb]:bg-grey-alpha/10 [&::-webkit-scrollbar-thumb]:bg-clip-padding [&::-webkit-scrollbar-track]:bg-transparent">
            {filteredPosts.length === 0 && (
              <li className="p-3 text-[0.875rem] text-grey-500">No posts found</li>
            )}
            {filteredPosts.map((post) => {
              const isAlreadySelected = postIds.includes(post._id);
              return (
                <li
                  key={post._id}
                  className={classNames(
                    "rounded-[4px] px-3 py-1.5 text-[0.9375rem] text-normal transition-[background-color] duration-100",
                    isAlreadySelected ? "cursor-default opacity-40 hover:bg-transparent" : "cursor-pointer hover:bg-grey-100",
                  )}
                  onClick={() => handleSwapSelect(post._id)}
                >
                  {isAlreadySelected && <span className="mr-2 text-[0.8125rem] text-grey-400">&#10003;</span>}
                  {post.title}
                </li>
              );
            })}
          </ul>
        </div>
      </PopperCard>
      <div className="mb-4 flex items-center justify-between">
        <div className="text-[1rem] font-semibold text-grey-800">Swap top posts</div>
        <div className="flex items-center gap-2">
          <button
            className={classNames(
              "relative top-[5px] cursor-pointer rounded-[4px] border px-4 py-1.5 font-sans text-[0.8125rem] font-medium tracking-[0.02857em] uppercase hover:bg-primary-main/8",
              topPostsHidden ? "border-grey-500 bg-grey-100 text-grey-700" : "border-primary-main bg-transparent text-primary-main",
            )}
            onClick={topPostsHidden ? handleShowTopPosts : handleHideTopPosts}
            type="button"
          >
            {topPostsHidden ? "Show top posts" : "Hide top posts"}
          </button>
          <button
            className="relative top-[5px] cursor-not-allowed rounded-[4px] border border-grey-300 bg-paper px-4 py-1.5 font-sans text-[0.8125rem] font-medium tracking-[0.02857em] text-grey-600 uppercase opacity-50 enabled:cursor-pointer enabled:border-grey-500 enabled:opacity-100 enabled:hover:bg-grey-50"
            disabled={!hasCustomization || topPostsHidden}
            onClick={handleRestoreDefaults}
            type="button"
          >
            Restore defaults
          </button>
        </div>
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <SortableContext items={postIds} strategy={verticalListSortingStrategy}>
          <div className={classNames(
            "flex flex-col gap-2",
            topPostsHidden && "pointer-events-none opacity-45 filter-[grayscale(0.2)]",
          )}>
            {postsToShow.map((post, index) => (
              <SortablePostRow
                key={post._id}
                post={post}
                index={index}
                showSwapButtons={showSwapButtons}
                isSwapActive={swapSlotIndex === index}
                activeDragId={activeDragId}
                onSwapClick={handleSwapClick}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
};
