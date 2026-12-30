import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { postModerationWarningCommentIdSetting } from '@/lib/instanceSettings';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import ContentStyles from "../common/ContentStyles";
import { ContentItemBody } from "../contents/ContentItemBody";
import Loading from "../vulcan-core/Loading";

const CommentsListQuery = gql(`
  query NewPostModerationWarning($documentId: String) {
    comment(input: { selector: { documentId: $documentId } }) {
      result {
        ...CommentsList
      }
    }
  }
`);

export const NewPostModerationWarning = () => {
  const { forumType } = useForumType();
  const documentId = postModerationWarningCommentIdSetting.get(forumType)
  
  const { loading, data } = useQuery(CommentsListQuery, {
    variables: { documentId: documentId },
    skip: !documentId,
  });
  const document = data?.comment?.result;

  const { html = "" } = document?.contents || {}

  return <div className="mb-10 border border-[light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))] p-6">
    <ContentStyles contentType="comment">
      {loading && <Loading/>}
      {html &&  <ContentItemBody dangerouslySetInnerHTML={{__html: html }} />}
      {!html && !loading && <div><em>A moderator will need to review your account before your posts will appear publicly.</em></div>}
    </ContentStyles>
  </div>;
}

export default NewPostModerationWarning;


