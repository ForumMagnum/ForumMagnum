import React from 'react';
import { SunshineNewUserPostItem } from "./SunshineNewUserPostItem";

const SunshineNewUserPostsList = ({posts, user}: {
  posts?: SunshinePostsList[],
  user: SunshineUsersList
}) => {
  // Calculate newPosts early for rendering
  const newPosts = React.useMemo(() => {
    if (!posts) return [];
    return user.reviewedAt ? posts.filter(post => post.postedAt > user.reviewedAt!) : posts;
  }, [posts, user.reviewedAt]);

  if (!posts) return null;

  return (
    <div>
      {newPosts.map(post => <SunshineNewUserPostItem key={post._id} post={post} />)}
    </div>
  )
}

export default SunshineNewUserPostsList;


