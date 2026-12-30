import React from "react";
import classNames from "classnames";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import ForumIcon from "../common/ForumIcon";
import PostsTitle from "../posts/PostsTitle";
import type { DragHandleProps } from "../form-components/sortableList";
import SequenceEditMenu, { type SequenceEditMenuItem } from "./SequenceEditMenu";

const SequenceEditPostRowQuery = gql(`
  query SequenceEditPostRow($documentId: String) {
    post(input: { selector: { documentId: $documentId } }, allowNull: true) {
      result {
        ...PostsList
      }
    }
  }
`);

function useRowPost(postId: string, loadedPost: PostsList | undefined) {
  const { data, loading } = useQuery(SequenceEditPostRowQuery, {
    variables: { documentId: postId },
    skip: !!loadedPost,
    ssr: false,
  });
  return { post: loadedPost ?? data?.post?.result ?? undefined, loading: !loadedPost && loading };
}

/**
 * A post in the sequence editor: drag handle, karma, title, author, a menu of
 * moves (for when dragging is awkward), and a remove button. `loadedPost` is
 * the post if the chapter query already loaded it; otherwise it's fetched.
 */
const SequenceEditPostRow = ({ postId, loadedPost, dragHandleProps, isDragging, menuItems, onRemove }: {
  postId: string,
  loadedPost?: PostsList,
  dragHandleProps?: DragHandleProps,
  isDragging?: boolean,
  menuItems: SequenceEditMenuItem[],
  onRemove: () => void,
}) => {
  const { post, loading } = useRowPost(postId, loadedPost);

  return <div className={classNames(
    // The same height as post rows in reading mode (48px)
    "flex min-h-12 items-center gap-2 border-b-2 border-grey-alpha/5 bg-panel-default px-1 py-0 type-body2 dark:border-b dark:border-grey-alpha/20",
    isDragging && "opacity-60 shadow-[0_2px_8px_--alpha(var(--lw-color-grey-alpha)/15%)]",
  )}>
    <button
      className="flex cursor-grab touch-none border-none bg-transparent p-0.5 text-grey-alpha/35 hover:text-grey-alpha/70"
      ref={dragHandleProps?.ref}
      {...dragHandleProps?.attributes}
      {...dragHandleProps?.listeners}
      aria-label="Drag to reorder"
    >
      <ForumIcon icon="DragIndicator" className="[--icon-size:18px]" />
    </button>
    <span className="min-w-8 text-right text-[13px] text-grey-alpha/50">{post?.baseScore ?? ""}</span>
    <span className={classNames("min-w-0 grow overflow-hidden", !post && !loading && "text-grey-alpha/50 italic")}>
      {post ? <PostsTitle post={post} isLink={false} showIcons={false} /> : (loading ? "Loading…" : "Unavailable post")}
    </span>
    {post?.user && <span className="text-[13px] whitespace-nowrap text-grey-alpha/55 max-sm:hidden">{post.user.displayName}</span>}
    <SequenceEditMenu items={menuItems} label="Move post" />
    <button className="flex cursor-pointer rounded-[4px] border-none bg-transparent p-0.5 text-grey-alpha/40 hover:bg-grey-alpha/5 hover:text-grey-alpha/85" onClick={onRemove} aria-label="Remove from sequence" title="Remove from sequence">
      <ForumIcon icon="Close" className="[--icon-size:16px]" />
    </button>
  </div>;
};

export default SequenceEditPostRow;
