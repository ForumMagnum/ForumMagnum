'use client';

import React from 'react';
import {useCurrentUser} from "../common/withUser";
import { NotifPopoverLink } from './useNotificationsPopoverContext';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import UsersNameWrapper from "../users/UsersNameWrapper";
import Loading from "../vulcan-core/Loading";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { userIsPostCoauthor } from '@/lib/collections/posts/helpers';

const PostsMinimumInfoQuery = gql(`
  query CommentOnYourDraftNotificationHover($documentId: String) {
    post(input: { selector: { documentId: $documentId } }) {
      result {
        ...PostsMinimumInfo
      }
    }
  }
`);

const styles = defineStyles('CommentOnYourDraftNotificationHover', (theme: ThemeType) => ({
  root: {
    padding: 16,
    fontVariantNumeric: theme.typography.commentStyle.fontVariantNumeric,
    ...theme.typography.body2,
    maxWidth: 600,
    maxHeight: "70vh",
    overflowY: "auto",
  },
}));

interface DraftCommentNotificationData {
  senderUserID?: string,
  senderDisplayName?: string,
  commentHtml?: string,
}

function getCommentActionText(currentUser: UsersCurrent|null, post: PostsMinimumInfo|null|undefined): string {
  if (!post) {
    return " commented on ";
  }
  const isAuthorOrCoauthor = currentUser?._id === post.userId || userIsPostCoauthor(currentUser, post);
  if (!isAuthorOrCoauthor) {
    return " replied to your comment on ";
  }
  return ` commented on your ${post.draft ? "draft" : "post"} `;
}

const CommentOnYourDraftNotificationHover = ({notification}: {
  notification: NotificationsList,
}) => {
  const classes = useStyles(styles);
  const postId = notification.documentId ?? undefined;
  const postEditUrl = `/editPost?postId=${postId}`
  const currentUser = useCurrentUser()
  const { data } = useQuery(PostsMinimumInfoQuery, {
    variables: { documentId: postId },
    skip: !postId,
  });
  const post = data?.post?.result;
  const comments: DraftCommentNotificationData[] = notification.extraData?.batchedExtraData ?? [notification.extraData ?? {}];
  const commentActionText = getCommentActionText(currentUser, post);

  return <div className={classes.root}>
    {comments.map((comment, i) => <div key={i}>
      <div>
        {comment.senderUserID
          ? <UsersNameWrapper documentId={comment.senderUserID} fallbackName={comment.senderDisplayName}/>
          : "Someone"}
        {commentActionText}
        <NotifPopoverLink to={postEditUrl}>
          {post ? post.title : <Loading/>}
        </NotifPopoverLink>
      </div>
      {comment.commentHtml && <blockquote dangerouslySetInnerHTML={{__html: comment.commentHtml}}/>}
    </div>)}
  </div>
}

export default CommentOnYourDraftNotificationHover;


