import React from "react";
import { Link } from "../../lib/reactRouterWrapper";
import CommentsNewForm from "../comments/CommentsNewForm";
import { commentGetPageUrlFromIds } from "@/lib/collections/comments/helpers";
import { postGetCommentsUrl } from "@/lib/collections/posts/helpers";

interface UltraFeedReplyEditorBaseProps {
  cannotReplyReason?: string | null;
  onReplySubmit: (newComment: UltraFeedComment) => void;
  onReplyCancel: () => void;
}

type UltraFeedReplyEditorPostProps = UltraFeedReplyEditorBaseProps & {
  document: UltraFeedPost;
  collectionName: "Posts";
};

type UltraFeedReplyEditorCommentProps = UltraFeedReplyEditorBaseProps & {
  document: UltraFeedComment;
  collectionName: "Comments";
};

export type UltraFeedReplyEditorProps =
  | UltraFeedReplyEditorPostProps
  | UltraFeedReplyEditorCommentProps;

const UltraFeedReplyEditor = ({
  document,
  collectionName,
  cannotReplyReason,
  onReplySubmit,
  onReplyCancel,
}: UltraFeedReplyEditorProps) => {
  const post = collectionName === "Comments" ? document.post : document;

  if (!post) {
    return null;
  }

  const parentComment = collectionName === "Comments" ? document : undefined;
  
  const viewAllCommentsUrl = collectionName === "Comments" 
    ? commentGetPageUrlFromIds({
        postId: post._id,
        postSlug: post.slug,
        commentId: document._id,
      })
    : postGetCommentsUrl(post);

  return (
    <>
      {cannotReplyReason ? (
        <div className="my-2 rounded-sm bg-grey-100 p-4 text-[14px] text-dim italic">
          {cannotReplyReason}
        </div>
      ) : (
        <div className="mb-3 rounded-sm bg-grey-100 pr-4 max-md:pr-0">
          <CommentsNewForm
            post={post}
            parentComment={parentComment}
            hideAlignmentForumCheckbox={true}
            successCallback={(newComment) => {
              if (!newComment || !post) {
                return;
              }
              
              onReplySubmit({
                ...newComment,
                post: post,
              });
            }}
            cancelCallback={onReplyCancel}
            interactionType={collectionName === "Comments" ? "reply" : "comment"}
            enableGuidelines={false}
            formStyle="default"
            overrideHintText="Text goes here! Visit lesswrong.com/editor for more info about the editor..."
          />
        </div>
      )}
      {viewAllCommentsUrl && (
        <Link to={viewAllCommentsUrl} className="mb-2 cursor-pointer text-[14px] text-primary-main hover:text-primary hover:opacity-30 max-md:py-1 max-md:text-[17px]">
          Click to view all comments
        </Link>
      )}
    </>
  );
};

export default UltraFeedReplyEditor; 
