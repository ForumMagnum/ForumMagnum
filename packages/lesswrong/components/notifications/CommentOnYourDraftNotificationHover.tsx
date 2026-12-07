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
    ...theme.typography.commentStyle,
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

  const postOrDraft = post?.draft ? "draft" : "post";

  return <div className={classes.root}>
    {comments.map((comment, i) => <div key={i}>
      <div>
        {comment.senderUserID
          ? <UsersNameWrapper documentId={comment.senderUserID} fallbackName={comment.senderDisplayName}/>
          : "Someone"}
        {(currentUser?._id !== post?.userId) ? " replied to your comment on " : ` commented on your ${postOrDraft} `}
        <NotifPopoverLink to={postEditUrl}>
          {post ? post.title : <Loading/>}
        </NotifPopoverLink>
      </div>
      {comment.commentHtml && <blockquote dangerouslySetInnerHTML={{__html: comment.commentHtml}}/>}
    </div>)}
  </div>
}

export default CommentOnYourDraftNotificationHover;


