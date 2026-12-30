import React from 'react';
import CheckBoxOutlineBlankIcon from '@/lib/vendor/@material-ui/icons/src/CheckBoxOutlineBlank';
import CheckBoxTwoToneIcon from '@/lib/vendor/@material-ui/icons/src/CheckBoxTwoTone';
import { useItemsRead } from '../hooks/useRecordPostView';
import LWTooltip from "../common/LWTooltip";
import { useMutation } from "@apollo/client/react";
import { gql } from '@/lib/generated/gql-codegen';

interface PostFields {
  _id: string;
  isRead: boolean | null;
}

export const PostReadCheckbox = ({post, width=12}: {
  post: PostFields,
  width?: number
}) => {
  const {postsRead, setPostRead} = useItemsRead();
  

  const isRead = post && ((post._id in postsRead) ? postsRead[post._id] : post.isRead)

  const [markAsReadOrUnread] = useMutation(gql(`
    mutation markAsReadOrUnread($postId: String, $isRead: Boolean) {
      markAsReadOrUnread(postId: $postId, isRead: $isRead)
    }
  `));
  
  const handleSetIsRead = (isRead: boolean) => {
    void markAsReadOrUnread({
      variables: {
        postId: post._id,
        isRead: isRead,
      }
    });
    setPostRead(post._id, isRead);
  }

  if (isRead) {
    return <LWTooltip title="Mark as unread">
      <CheckBoxTwoToneIcon 
        className="cursor-pointer text-primary-light"
        style={{width}}
        onClick={() => handleSetIsRead(false)}
      />
    </LWTooltip>
  } else {
    return <LWTooltip title="Mark as read">
      <CheckBoxOutlineBlankIcon 
        className="cursor-pointer text-grey-400"
        style={{width}} 
        onClick={() => handleSetIsRead(true)}
      />
    </LWTooltip>
  }
}

export default PostReadCheckbox;


