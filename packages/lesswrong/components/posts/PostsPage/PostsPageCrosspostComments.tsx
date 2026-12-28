import React from "react";
import dynamic from "next/dynamic";
import { usePostsPageContext } from "./PostsPageContext";

const CrosspostCommentsLink = dynamic(() => import("./CrosspostCommentsLink"), { loading: () => null });

const PostsPageCrosspostComments = () => {
  const postsPage = usePostsPageContext();
  const post = postsPage?.fullPost ?? postsPage?.postPreload;
  if (!post?.fmCrosspost) {
    return null;
  }
  const {hostedHere, foreignPostId} = post.fmCrosspost;
  if (!foreignPostId) {
    return null;
  }
  return (
    <CrosspostCommentsLink
      foreignPostId={foreignPostId}
      hostedHere={!!hostedHere}
    />
  );
}

export default PostsPageCrosspostComments;
