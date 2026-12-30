import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { commentModerationWarningCommentIdSetting } from '@/lib/instanceSettings';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import ContentStyles from "../common/ContentStyles";
import { ContentItemBody } from "../contents/ContentItemBody";
import Loading from "../vulcan-core/Loading";

const CommentsListQuery = gql(`
  query NewCommentModerationWarning($documentId: String) {
    comment(input: { selector: { documentId: $documentId } }) {
      result {
        ...CommentsList
      }
    }
  }
`);

export const NewCommentModerationWarning = () => {
  const { forumType } = useForumType();
  const documentId = commentModerationWarningCommentIdSetting.get(forumType)
  
  const { loading, data } = useQuery(CommentsListQuery, {
    variables: { documentId: documentId },
    skip: !documentId,
  });
  const document = data?.comment?.result;

  const { html = "" } = document?.contents || {}

  return <div className="border-b border-[light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))] py-3 pr-7 pl-3">
    <ContentStyles contentType="comment">
      {loading && <Loading/>}
      {html &&  <ContentItemBody dangerouslySetInnerHTML={{__html: html }} />}
      {!html && !loading && <div><em>A moderator will need to review your account before your comments will appear publicly.</em></div>}
    </ContentStyles>
  </div>;
}

export default NewCommentModerationWarning;


