import { postGetPageUrl } from '@/lib/collections/posts/helpers';
import { Link } from '@/lib/reactRouterWrapper';
import classNames from 'classnames';
import React, { useState } from 'react';
import { useCurrentUser } from '../common/withUser';
import { CurationNoticesForm } from './CurationNoticesForm';
import { ContentItemBody } from "../contents/ContentItemBody";
import BasicFormStyles from "../form-components/BasicFormStyles";
import { useMutation } from "@apollo/client/react";
import { gql } from "@/lib/generated/gql-codegen";
import CurationEmailPreview from './CurationEmailPreview';
import { useCommentBodyClassName } from '@/components/common/ContentStyles';

const PostsListUpdateMutation = gql(`
  mutation updatePostCurationNoticesItem1($selector: SelectorInput!, $data: UpdatePostDataInput!) {
    updatePost(selector: $selector, data: $data) {
      data {
        ...PostsList
      }
    }
  }
`);

const CurationNoticesFragmentUpdateMutation = gql(`
  mutation updateCurationNoticeCurationNoticesItem($selector: SelectorInput!, $data: UpdateCurationNoticeDataInput!) {
    updateCurationNotice(selector: $selector, data: $data) {
      data {
        ...CurationNoticesFragment
      }
    }
  }
`);

const CommentsListMutation = gql(`
  mutation createCommentCurationNoticesItem($data: CreateCommentDataInput!) {
    createComment(data: $data) {
      data {
        ...CommentsList
      }
    }
  }
`);

export const CurationNoticesItem = ({curationNotice}: {
  curationNotice: CurationNoticesFragment,
}) => {
  const commentBodyClassName = useCommentBodyClassName();
  const currentUser = useCurrentUser();

  const [edit, setEdit] = useState<boolean>(false)
  const [clickedPushing, setClickedPushing] = useState<boolean>(false)
  const [showEmailPreview, setShowEmailPreview] = useState<boolean>(false)

  const [create] = useMutation(CommentsListMutation);

  const [updateCurrentCurationNotice] = useMutation(CurationNoticesFragmentUpdateMutation);

  const [updatePost] = useMutation(PostsListUpdateMutation);

  const publishCommentAndCurate = async (curationNotice: CurationNoticesFragment) => {
    const { contents, postId, userId } = curationNotice;
    if (clickedPushing) return;
    setClickedPushing(true)

    if (!contents?.originalContents) throw Error("Curation notice is missing contents")

    const { originalContents: { data, type } } = contents;

    const comment = {
      postId,
      userId,
      contents: {
        originalContents: { data, type }
      }
    };

    try {
      const result = await create({ variables: { data: comment } });
      const commentId = result.data?.createComment?.data?._id;
      await updateCurrentCurationNotice({
        variables: {
          selector: { _id: curationNotice._id },
          data: { commentId: commentId }
        }
      });
      await updatePost({
        variables: {
          selector: { _id: curationNotice.postId },
          data: {
            reviewForCuratedUserId: curationNotice.userId,
            curatedDate: new Date(),
          }
        }
      })
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Error creating comment: ", error)
    }
  }

  if (curationNotice.post === null || curationNotice.postId === null || !currentUser) return null;

  const { _id, contents, commentId, deleted, userId } = curationNotice;

  return <div className="relative mb-5 cursor-default border border-[light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))] bg-page-active-area-background px-3 pt-1 pb-6">
    {edit ? 
      <div>
        <BasicFormStyles>
          {curationNotice.post.title}
          <CurationNoticesForm
            initialData={{ _id, contents, commentId, deleted, userId }}
            currentUser={currentUser}
            postId={curationNotice.postId}
            onSuccess={() => setEdit(false)}
          />
        </BasicFormStyles>
      </div>
      : <>
        <div className="relative mr-5 mb-2 flex flex-wrap items-center justify-between gap-y-1.5 pt-[0.6em] text-dim [&_a]:hover:text-grey-alpha/30! [&_a]:hover:no-underline [&_a]:active:text-grey-alpha/30! [&_a]:active:no-underline [&>div]:mr-[5px]">
          <div>
            <Link to={postGetPageUrl(curationNotice.post)} className="type-body2 text-grey-600">{curationNotice.post?.title}</Link>
            <span className="ml-[25px] type-body2 font-semibold">Curation by {curationNotice.user?.displayName}</span>
          </div>
        </div>
        {!curationNotice.commentId && <div
          onClick={() => setEdit(true)}
          className="absolute top-2.5 right-2.5 px-4 py-0 type-body2 text-[16px] text-primary-main uppercase hover:opacity-50"
        >
          Edit
        </div>}
        <ContentItemBody dangerouslySetInnerHTML={{__html: curationNotice.contents?.html ?? ''}} className={commentBodyClassName}/>
        {!curationNotice.commentId && showEmailPreview && <div className="mt-4">
          <CurationEmailPreview postId={curationNotice.postId}/>
        </div>}
        {!curationNotice.commentId && <div
          onClick={() => setShowEmailPreview(!showEmailPreview)}
          className="absolute bottom-2.5 left-3 cursor-pointer type-body2 text-[16px] text-primary-main uppercase hover:opacity-50"
        >
          {showEmailPreview ? "Hide Email Preview" : "Preview Email"}
        </div>}
        {!curationNotice.commentId && <div
          onClick={() => publishCommentAndCurate(curationNotice)}
          className={classNames(
            "absolute right-2.5 bottom-2.5 px-4 py-0 type-body2 text-[16px] uppercase hover:opacity-50",
            clickedPushing ? "cursor-not-allowed text-grey-500" : "text-primary-main",
          )}
        >
          Publish & Curate
        </div>}
      </>
    }
    
  </div>
}

export default CurationNoticesItem;
