import React from 'react';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import PostsItem from "../posts/PostsItem";

const PostsListWithVotesQuery = gql(`
  query ProfileShortform($documentId: String) {
    post(input: { selector: { documentId: $documentId } }) {
      result {
        ...PostsListWithVotes
      }
    }
  }
`);

export const ProfileShortform = ({user}: {
  user: UsersProfile
}) => {
  const { data } = useQuery(PostsListWithVotesQuery, {
    variables: {
      documentId: user.shortformFeedId
    },
    skip: !user.shortformFeedId,
  });
  
  const document = data?.post?.result;

  return <div>
      {document && <PostsItem post={document} hideAuthor forceSticky />}
  </div>;
}

export default ProfileShortform;


