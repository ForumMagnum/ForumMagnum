import React from 'react';
import CommentPool from "../comments/CommentPool/CommentPool";
import { standardInitialStates } from "../comments/CommentPool/standardInitialStates";
import { RejectedContentControls } from "./RejectedContentControls";
import ForumIcon from "../common/ForumIcon";

export const SunshineNewUserCommentItem = ({comment}: {
  comment: CommentsListWithParentMetadata,
}) => {
  const [isCollapsed, setIsCollapsed] = React.useState<boolean>(!!comment.rejected);

  return <div className="my-4">
    <div className="flex w-full items-center justify-between bg-grey-200 pl-2">
      <ForumIcon className="mr-2 inline-flex cursor-pointer items-center text-grey-600" icon={isCollapsed ? "ThickChevronRight" : "ThickChevronDown"} onClick={() => setIsCollapsed(!isCollapsed)} />
      <RejectedContentControls contentWrapper={{collectionName:"Comments", document:comment}}/>
    </div>
    {!isCollapsed && <CommentPool 
      treeOptions={{
        condensed: false,
        post: comment.post || undefined,
        showPostTitle: true,
      }}
      getInitialStates={standardInitialStates({ forceUnCollapsed: true })}
      comments={[comment]}
    />}
  </div>
}
