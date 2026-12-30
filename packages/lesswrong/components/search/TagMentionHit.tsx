import React from "react";

const TagMentionHit = ({hit}: {
  hit: SearchTag,
}) => {
  const icon = "🏷️";
  return (
    <span>
      {icon} <span>{hit.name}</span>
    </span>
  );
}

export default TagMentionHit;


