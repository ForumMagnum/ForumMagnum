import React from "react";
import { UltraFeedCommentItem, UltraFeedCompressedCommentsItem } from "./UltraFeedCommentItem";
import { FeedCommentMetaInfo, FeedItemDisplayStatus } from "./ultraFeedTypes";
import { UltraFeedSettingsType } from "./ultraFeedSettingsTypes";
import classNames from "classnames";

const COMMENT_ITEM_CLASSES = "relative border-b-2 border-b-grey-alpha/5 last:border-b-0 dark:border-b dark:border-b-grey-alpha/20";
const READ_ITEM_CLASSES = "max-md:border-r-2 max-md:border-l-2 max-md:border-r-grey-200 max-md:border-l-grey-200";
const FIRST_ITEM_READ_CLASSES = "max-md:first:border-t-2 max-md:first:border-t-grey-200";

type CompressedItem = UltraFeedComment | { placeholder: true; hiddenComments: UltraFeedComment[] };

interface NavigationProps {
  showNav: boolean;
  forkParentId: string | null;
  currentBranch: 'new' | 'original';
}

interface UltraFeedThreadCommentsListProps {
  compressedItems: CompressedItem[];
  commentMetaInfos: Record<string, FeedCommentMetaInfo> | undefined;
  commentDisplayStatuses: Record<string, FeedItemDisplayStatus>;
  highlightStatuses: Record<string, boolean>;
  commentAuthorsMap: Record<string, string | null>;
  animatingCommentIds: Set<string>;
  visibleComments: UltraFeedComment[];
  newReplies: Record<string, UltraFeedComment>;
  replyingToCommentId: string | null;
  postInitiallyExpanded: boolean;
  settings: UltraFeedSettingsType;
  threadIndex: number;
  focusedCommentId?: string;
  onSetDisplayStatus: (commentId: string, newStatus: FeedItemDisplayStatus) => void;
  onPostExpansion: () => void;
  onParentHighlight: (commentId: string) => void;
  onReplyClick: (commentId: string) => void;
  onReplySubmit: (parentCommentId: string, newComment: UltraFeedComment) => void;
  onReplyCancel: () => void;
  getNavigationProps: (commentId: string, displayComments: UltraFeedComment[]) => NavigationProps;
  onBranchToggle: (parentCommentId: string) => void;
  onNewReplyEdit: (editedComment: CommentsListWithFeedExcerpt) => void;
}

const UltraFeedThreadCommentsList = ({
  compressedItems,
  commentMetaInfos,
  commentDisplayStatuses,
  highlightStatuses,
  commentAuthorsMap,
  animatingCommentIds,
  visibleComments,
  newReplies,
  replyingToCommentId,
  postInitiallyExpanded,
  settings,
  threadIndex,
  focusedCommentId,
  onSetDisplayStatus,
  onPostExpansion,
  onParentHighlight,
  onReplyClick,
  onReplySubmit,
  onReplyCancel,
  getNavigationProps,
  onBranchToggle,
  onNewReplyEdit,
}: UltraFeedThreadCommentsListProps) => {
  const isCommentRead = (commentId: string) => {
    const metaInfo = commentMetaInfos?.[commentId];
    return !!metaInfo?.lastViewed || !!metaInfo?.lastInteracted;
  };

  return (
    <>
      {compressedItems.map((item, commentIndex) => {
        if ("placeholder" in item) {
          const hiddenCount = item.hiddenComments.length;
          const anyHighlighted = item.hiddenComments.some(h => highlightStatuses[h._id]);
          const allRead = item.hiddenComments.every(h => isCommentRead(h._id));
          
          return (
            <div 
              className={classNames(
                COMMENT_ITEM_CLASSES,
                allRead && READ_ITEM_CLASSES,
                commentIndex === 0 && allRead && FIRST_ITEM_READ_CLASSES,
              )}
              key={`placeholder-${commentIndex}`}
            >
              <UltraFeedCompressedCommentsItem
                numComments={hiddenCount}
                setExpanded={() => {
                  // Always expand max 5 comments at a time, from the bottom
                  item.hiddenComments.slice(-5).forEach(h => {
                    onSetDisplayStatus(h._id, "expandedToMaxInPlace");
                  });
                }}
                isFirstComment={commentIndex === 0}
                isLastComment={commentIndex === compressedItems.length - 1}
                isHighlighted={anyHighlighted}
                isRead={allRead}
              />
            </div>
          );
        } else {
          const cId = item._id;
          const isFirstItem = commentIndex === 0;
          const isLastItem = commentIndex === compressedItems.length - 1;
          const parentAuthorName = item.parentCommentId ? commentAuthorsMap[item.parentCommentId] : null;
          const isAnimating = animatingCommentIds.has(cId);
          const navigationProps = getNavigationProps(cId, visibleComments);
          const isNewReply = Object.values(newReplies).some(reply => reply._id === cId);
          const isRead = isCommentRead(cId);
          
          const shouldShowPostTitle = focusedCommentId 
            ? cId === focusedCommentId 
            : (isFirstItem && !postInitiallyExpanded);
          
          return (
            <div 
              key={cId} 
              className={classNames(
                COMMENT_ITEM_CLASSES,
                isRead && READ_ITEM_CLASSES,
                commentIndex === 0 && isRead && FIRST_ITEM_READ_CLASSES,
              )}
            >
              <UltraFeedCommentItem
                comment={item}
                metaInfo={{
                  sources: [],
                  descendentCount: 0,
                  directDescendentCount: 0,
                  lastViewed: undefined,
                  lastInteracted: undefined,
                  servedEventId: '',
                  highlight: false,
                  ...commentMetaInfos?.[cId],
                  displayStatus: commentDisplayStatuses[cId] ?? commentMetaInfos?.[cId]?.displayStatus ?? "collapsed"
                }}
                onPostTitleClick={onPostExpansion}
                onChangeDisplayStatus={(newStatus) => onSetDisplayStatus(cId, newStatus)}
                showPostTitle={shouldShowPostTitle}
                postInitiallyExpanded={postInitiallyExpanded}
                highlight={highlightStatuses[cId] || false}
                isFirstComment={isFirstItem}
                isLastComment={isLastItem}
                settings={settings}
                parentAuthorName={parentAuthorName}
                onReplyIconClick={() => onParentHighlight(cId)}
                isHighlightAnimating={isAnimating}
                replyConfig={{
                  isReplying: replyingToCommentId === cId,
                  onReplyClick: () => onReplyClick(cId),
                  onReplySubmit: (newComment) => onReplySubmit(cId, newComment),
                  onReplyCancel: onReplyCancel,
                }}
                hasFork={navigationProps.showNav}
                currentBranch={navigationProps.currentBranch}
                threadIndex={threadIndex}
                commentIndex={commentIndex}
                onBranchToggle={() => navigationProps.forkParentId && onBranchToggle(navigationProps.forkParentId)}
                onEditSuccess={isNewReply ? onNewReplyEdit : () => {}}
              />
            </div>
          );
        }
      })}
    </>
  );
};

export default UltraFeedThreadCommentsList;
