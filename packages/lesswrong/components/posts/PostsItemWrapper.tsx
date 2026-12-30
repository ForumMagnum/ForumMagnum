import React from 'react';
import DragIcon from '@/lib/vendor/@material-ui/icons/src/DragHandle';
import RemoveIcon from '@/lib/vendor/@material-ui/icons/src/Close';
import AddIcon from '@/lib/vendor/@material-ui/icons/src/Add';
import classNames from 'classnames';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import Loading from "../vulcan-core/Loading";
import PostsTitle from "./PostsTitle";
import PostsItem2MetaInfo from "./PostsItem2MetaInfo";
import PostsUserAndCoauthors from "./PostsUserAndCoauthors";

const PostsListQuery = gql(`
  query PostsItemWrapper($documentId: String) {
    post(input: { selector: { documentId: $documentId } }) {
      result {
        ...PostsList
      }
    }
  }
`);

const PostsItemWrapper = ({documentId, addItem, removeItem, disabled = false, simpleAuthor = false, draggable = true}: {
  documentId: string,
  addItem?: any,
  removeItem?: any,
  disabled?: boolean,
  simpleAuthor?: boolean,
  draggable?: boolean
}) => {
  const { loading, data } = useQuery(PostsListQuery, {
    variables: { documentId: documentId },
  });
  const document = data?.post?.result;

  if (document && !loading) {
    return <div className={classNames(
      "group/posts-item-wrapper flex items-center justify-between border-b-2 border-grey-alpha/5 pb-[5px] dark:border-b dark:border-grey-alpha/20",
      disabled && "cursor-default opacity-30",
    )}>
      {draggable && <DragIcon className="pointer-events-none mr-2 cursor-pointer text-grey-alpha/50"/>}
      <PostsItem2MetaInfo className="mr-1 min-w-[42px]">
        {document.baseScore}
      </PostsItem2MetaInfo>
      <span className="relative top-px max-w-[450px] overflow-hidden text-ellipsis">
        <PostsTitle post={document} isLink={false}/>
      </span>
      <PostsItem2MetaInfo className="ml-auto">
        <PostsUserAndCoauthors post={document} abbreviateIfLong={true} simple={simpleAuthor}/>
      </PostsItem2MetaInfo>
      {addItem && <AddIcon className="text-grey-alpha/30 opacity-0 group-hover/posts-item-wrapper:opacity-100" onClick={() => addItem(document._id)} />}
      {removeItem && <RemoveIcon className="text-grey-alpha/30 opacity-0 group-hover/posts-item-wrapper:opacity-100" onClick={() => removeItem(document._id)} />}
    </div>
  } else {
    return <Loading />
  }
};

export default PostsItemWrapper;


