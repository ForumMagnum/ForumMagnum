import React from 'react'
import UsersName from "../../users/UsersName";
import UserCommentMarkers from "../../users/UserCommentMarkers";

const PostsCoauthor = ({coauthor}: {
  coauthor: UsersMinimumInfo,
}) => {
  return (
    <>
      , <UsersName user={coauthor} />
      <UserCommentMarkers user={coauthor} className="-mr-[3px] ml-[3px] inline-block" />
    </>
  );
}

export default PostsCoauthor;


