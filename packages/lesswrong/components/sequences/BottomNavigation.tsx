import classNames from 'classnames';
import { registerComponent } from '../../lib/vulcan-lib/components';
import React from 'react';
import withErrorBoundary from '../common/withErrorBoundary'
import { useCurrentUser } from '../common/withUser';
import BottomNavigationItem from "./BottomNavigationItem";

const POST_CLASSES = "-mt-[15px] inline-block w-[300px] pb-[55px] max-[715px]:w-full max-[715px]:pl-[25px] max-[715px]:text-left max-[400px]:pl-[5px]";

const BottomNavigation = ({post}: {
  post: PostSequenceNavigation,
}) => {
  const { nextPost, prevPost, sequence } = post;
  const currentUser = useCurrentUser();
  
  if (!nextPost && !prevPost)
    return null;
  
  if (!post?.sequence)
    return null;
  if (post.sequence.draft && (!currentUser || currentUser._id!==post.sequence.userId) && !currentUser?.isAdmin) {
    return null;
  }
  
  return <div className="relative">
    {prevPost &&
      <div className={classNames(POST_CLASSES, "max-[715px]:pb-2.5")}>
      <BottomNavigationItem direction="Previous" post={prevPost} sequence={prevPost.sequence}/>
      </div>}
    
    <div className="absolute inset-x-0 top-0 mx-auto mt-2.5 h-[110px] w-0 border-l text-grey-alpha/30 max-[715px]:hidden"></div>
    
    {nextPost &&
      <div className={classNames(POST_CLASSES, "float-right max-[715px]:pb-[50px]")}>
        <BottomNavigationItem direction="Next" post={nextPost} sequence={nextPost.sequence}/>
      </div>}
    
    <div className="clear-both"></div>
  </div>
};


export default registerComponent('BottomNavigation', BottomNavigation, {
  hocs: [withErrorBoundary]
});


