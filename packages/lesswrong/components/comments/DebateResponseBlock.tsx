import React from 'react';
import DebateResponse from "./DebateResponse";

export interface DebateResponseWithReplies {
  comment: CommentsList;
  replies: CommentsList[];
}

export const DebateResponseBlock = ({responses, post, orderedParticipantList, daySeparator}: {
  responses: DebateResponseWithReplies[],
  post: PostsWithNavigation | PostsWithNavigationAndRevision,
  orderedParticipantList: string[],
  daySeparator?: string,
}) => {
  return <div>
    {daySeparator && <div className="relative mb-4 flex h-0 items-center justify-center border-t border-grey-alpha/20">
      <span className="w-fit bg-page-active-area-background px-1.5 type-subheading">{daySeparator}</span>
    </div>}
    {responses.map(({ comment, replies }, idx) => <DebateResponse 
      key={`debateBlock${comment._id}`}
      comment={comment} 
      replies={replies} 
      idx={idx} 
      responseCount={responses.length} 
      orderedParticipantList={orderedParticipantList}
      responses={responses}
      post={post}
     />)}
  </div>;
}

export default DebateResponseBlock;


