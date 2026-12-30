import React, { useState } from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { postGetPageUrl } from '../../lib/collections/posts/helpers';
import { REVIEW_YEAR } from '../../lib/reviewUtils';
import PopupCommentEditor from "../comments/PopupCommentEditor";

const ReviewPostForm = ({post, onClose}: {
  post: PostsBase,
  onClose: () => void,
}) => {
  const [ showPrompt, setShowPrompt ] = useState(true)
  
  return <PopupCommentEditor
    key={post._id} // Force recreation when post changes
    title={<>
      Reviewing "<Link to={postGetPageUrl(post)}>{post.title}</Link>"
    </>}
    guidelines={<div className="my-2 cursor-default text-[1rem] text-grey-700 [&_li]:my-[5px] [&_ul]:my-[5px] [&_ul]:pl-[30px]">
      {showPrompt && <div>
        Reviews should provide information that help evaluate a post 
        <ul>
          <li>What does this post add to the conversation?</li>
          <li>How did this post affect you, your thinking, and your actions?</li>
          <li>Does it make accurate claims? Does it carve reality at the joints? How do you know?</li>
          <li>Is there a subclaim of this post that you can test?</li>
          <li>What followup work would you like to see building on this post?</li>
        </ul>
        <div className="mt-2 italic">Moderators may promote comprehensive reviews to top-level posts.</div>
        <a className="absolute right-3.5 bottom-3.5" onClick={() => setShowPrompt(false)}>(click to hide)</a>
      </div>}
      {!showPrompt && <div onClick={() => setShowPrompt(true)}>Reviews should ideally answer... <a onClick={() => setShowPrompt(false)}>(read more)</a></div>}
    </div>}
    onClose={onClose}
    commentFormProps={{
      post: post,
      removeFields: ['af'],
      prefilledProps: {
        reviewingForReview: REVIEW_YEAR.toString()
      },
    }}
  />
}

export default ReviewPostForm


