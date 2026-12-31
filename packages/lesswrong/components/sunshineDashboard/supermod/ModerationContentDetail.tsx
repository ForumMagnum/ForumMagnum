import React, { useCallback, useRef } from 'react';
import CommentPool from '@/components/comments/CommentPool/CommentPool';
import { standardInitialStates } from '@/components/comments/CommentPool/standardInitialStates';
import { isMapPin, isPost, type ModerationContentItem } from './helpers';
import ForumIcon from '@/components/common/ForumIcon';
import { Link } from '@/lib/reactRouterWrapper';
import { postGetPageUrl } from '@/lib/collections/posts/helpers';
import PostBodyPrefix from '@/components/posts/PostsPage/PostBodyPrefix';
import ContentStyles from '@/components/common/ContentStyles';
import { ContentItemBody } from '@/components/contents/ContentItemBody';
import PostActionsButton from '@/components/dropdowns/posts/PostActionsButton';
import { ModerationMapPinDetail } from './ModerationMapPin';
import UsersName from '@/components/users/UsersName';
import ModerationCommentPostContext from './ModerationCommentPostContext';
import { EMPTY_PANEL_CLASSES } from './supermodClasses';

const ROOT_CLASSES = "relative flex min-h-0 min-w-0 flex-1 flex-col bg-paper";
const ModerationContentDetail = ({
  item,
  inboxPane = false,
}: {
  item: ModerationContentItem | null;
  /**
   * The Inbox tab's rejected-content pane, which shows a comment's post and
   * parent, and has no scroll-to-bottom button.
   */
  inboxPane?: boolean;
}) => {
  const contentWrapperRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    if (contentWrapperRef.current) {
      const commentFormElement = contentWrapperRef.current.querySelector('#posts-thread-new-comment');
      if (commentFormElement) {
        commentFormElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, []);

  if (!item) {
    return (
      <div className={ROOT_CLASSES}>
        <div className="min-h-0 flex-1 overflow-y-auto" ref={contentWrapperRef}>
          <div className={EMPTY_PANEL_CLASSES}>
            Select content to view details
          </div>
        </div>
      </div>
    );
  }

  if (isMapPin(item)) {
    return <div className={ROOT_CLASSES}>
      <div className="min-h-0 flex-1 overflow-y-auto" ref={contentWrapperRef}>
        <ModerationMapPinDetail item={item} />
      </div>
    </div>;
  }

  const post = isPost(item);

  return (
    <div className={ROOT_CLASSES}>
      <div className="min-h-0 flex-1 overflow-y-auto" ref={contentWrapperRef}>
        {post
          ? <div className="border-l border-grey-300 p-4">
            {item.draft && <div className="mb-1 text-[20px] text-grey-700">[Draft]</div>}
            <div className="mb-3 flex items-start gap-2">
              <Link to={postGetPageUrl(item)} className="block min-w-0 grow font-header text-[38px]">
                {item.title}
              </Link>
              <PostActionsButton post={item} vertical flip className="mt-2 shrink-0 text-grey-600" />
            </div>
            {!!item.coauthors?.length && <div className="mb-3 text-[14px] text-grey-700">
              Co-authors: {item.coauthors.map((coauthor, i) => <span key={coauthor._id}>
                {i > 0 && ", "}
                <UsersName user={coauthor} /> ({coauthor.karma} karma)
              </span>)}
            </div>}
            <PostBodyPrefix post={item} />
            <ContentStyles contentType="postHighlight">
              <ContentItemBody
                dangerouslySetInnerHTML={{__html: item.contents?.html ?? ''}}
              />
            </ContentStyles>
          </div>
          : <div className="overflow-hidden [&_.comments-node]:border-t-0 [&_.comments-node]:border-r-0 [&_.comments-node]:border-l-0">
            {inboxPane && item.postId && <ModerationCommentPostContext postId={item.postId} showOpeningText={!item.parentCommentId} />}
            <CommentPool treeOptions={{showPostTitle: !inboxPane || !item.postId}} comments={[item]} getInitialStates={standardInitialStates({ forceUnCollapsed: true })} showParentDefault={inboxPane}/>
            </div>
          }
      </div>
      {post && !inboxPane && (
        <button 
          className="absolute right-6 bottom-[10vh] z-1000 flex size-10 cursor-pointer items-center justify-center rounded-full border-none bg-grey-500 text-grey-0 shadow-default transition-[background-color,box-shadow] duration-200 hover:bg-grey-700 hover:shadow-lw-card"
          onClick={scrollToBottom}
          aria-label="Scroll to bottom"
        >
          <ForumIcon icon="NarrowArrowDown" />
        </button>
      )}
    </div>
  );
};

export default ModerationContentDetail;
