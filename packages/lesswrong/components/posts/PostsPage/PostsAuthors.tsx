import React from 'react'
import UserNameDeleted from "../../users/UserNameDeleted";
import UsersName from "../../users/UsersName";
import UserCommentMarkers from "../../users/UserCommentMarkers";
import PostsCoauthor from "./PostsCoauthor";
import { Typography } from "../../common/Typography";

const PostsAuthors = ({post}: {
  post: PostsList,
}) => {
  return <Typography variant="body1" component="span" className="inline text-left [font-size:inherit]">
    by <span className="ml-0 font-semibold">
      {!post.user || post.hideAuthor
        ? <UserNameDeleted/>
        : <>
          <UsersName user={post.user} />
          <UserCommentMarkers user={post.user} className="-mr-[3px] ml-[3px] inline-block" />
        </>
      }
      {post.coauthors?.map(coauthor =>
        <PostsCoauthor key={coauthor._id} coauthor={coauthor} />
      )}
    </span>
  </Typography>
}

export default PostsAuthors;


