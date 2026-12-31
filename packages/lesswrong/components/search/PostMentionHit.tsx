import React from "react";

const PostMentionHit = ({hit}: {
  hit: SearchPost,
}) => {
  const icon = "📃";
  return (
    <span>
      {icon} <span>{hit.title}</span>
    </span>
  );
}

export default PostMentionHit;


