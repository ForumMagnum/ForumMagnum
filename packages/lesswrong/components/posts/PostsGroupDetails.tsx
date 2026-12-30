import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import classNames from 'classnames'
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const localGroupsHomeFragmentQuery = gql(`
  query PostsGroupDetails($documentId: String) {
    localgroup(input: { selector: { documentId: $documentId } }) {
      result {
        ...localGroupsHomeFragment
      }
    }
  }
`);

const PostsGroupDetails = ({documentId, post, inRecentDiscussion}: {
  documentId: string,
  post: PostsBase,
  inRecentDiscussion?: boolean,
}) => {
  const { data } = useQuery(localGroupsHomeFragmentQuery, {
    variables: { documentId: documentId },
  });
  const document = data?.localgroup?.result;

  if (!document) {
    return null
  }

  let groupName: React.ReactNode;
  if (post.group) {
    groupName = document.deleted ? document.name : <Link to={'/groups/' + post.group._id }>{ document.name }</Link>
  }

  return <div className={classNames(!inRecentDiscussion && "mt-2.5 mb-3")}>
    <div className={classNames(
      "-mt-2.5 inline-block align-[-webkit-baseline-middle] font-sans leading-6 text-dim type-small-caps",
      inRecentDiscussion ? "text-[16px]" : "text-[22px]",
    )}>
      {groupName}
    </div>
  </div>
}

export default PostsGroupDetails;


