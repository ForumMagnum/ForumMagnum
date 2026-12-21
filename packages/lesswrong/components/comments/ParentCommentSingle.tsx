import type { CommentTreeOptions } from './commentTree';
import React, { useCallback, useState } from 'react';
import classNames from 'classnames';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import CommentsItem from "./CommentsItem/CommentsItem";
import Loading from "../vulcan-core/Loading";
import { useTracking } from "@/lib/analyticsEvents";

const CommentsListWithParentMetadataQuery = gql(`
  query ParentCommentSingle($documentId: String) {
    comment(input: { selector: { documentId: $documentId } }) {
      result {
        ...CommentsListWithParentMetadata
      }
    }
  }
`);

const ParentCommentSingle = ({
  documentId,
  nestingLevel,
  post,
  tag,
  truncated,
  treeOptions,
}: {
  documentId: string,
  nestingLevel: number,
  post?: PostsMinimumInfo,
  tag?: TagBasicInfo,
  truncated?: boolean,
  treeOptions?: CommentTreeOptions
}) => {
  const { captureEvent } = useTracking();
  const [isTruncated, setIsTruncated] = useState(!!truncated);
  const { loading, data } = useQuery(CommentsListWithParentMetadataQuery, {
    variables: { documentId: documentId },
  });
  const document = data?.comment?.result;

  const expand = useCallback((event: React.MouseEvent) => {
    if (!isTruncated) {
      return;
    }
    event.stopPropagation();
    captureEvent("commentExpanded", { postId: document?.postId, commentId: documentId });
    setIsTruncated(false);
  }, [isTruncated, captureEvent, document?.postId, documentId]);

  if (document && !loading) {
    return (
      <div onClick={expand} className={classNames(
        'comments-node',
        'recent-comments-node',
        {
          "comments-node-root" : nestingLevel === 1,
          "comments-node-even" : nestingLevel % 2 === 0,
          "comments-node-odd"  : nestingLevel % 2 !== 0,
        }
      )}>
        <CommentsItem
          treeOptions={{...treeOptions, tag, post}}
          isParentComment
          comment={document}
          nestingLevel={nestingLevel}
          truncated={isTruncated}
        />
      </div>
    )
  } else {
    return <Loading />
  }
}

export default ParentCommentSingle;



