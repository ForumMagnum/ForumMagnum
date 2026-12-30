import { useForumType } from '@/components/hooks/useForumType';
import React, {Ref, useState} from 'react';
import classNames from 'classnames';
import FullscreenIcon from '@/lib/vendor/@material-ui/icons/src/Fullscreen';
import FullscreenExitIcon from '@/lib/vendor/@material-ui/icons/src/FullscreenExit';
import { afNonMemberDisplayInitialPopup } from "../../lib/alignment-forum/displayAFNonMemberPopups";
import { useCurrentUser } from "../common/withUser";
import { useDialog } from "../common/withDialog";
import { TooltipRef, TooltipSpan } from '../common/FMTooltip';
import CommentsNewForm from "../comments/CommentsNewForm";

const RESPONSE_TYPE_CLASSES = "mr-3 w-[calc(50%_-_12px)] cursor-pointer p-4 text-center text-[16px] hover:border-b hover:border-grey-alpha/20 hover:text-normal";
const SELECTED_CLASSES = "border-b border-grey-alpha/40 text-normal";

const NewAnswerCommentQuestionForm = ({post}: {
  post: PostsListWithVotes,
}) => {
  const { forumType } = useForumType();
  const [selection, setSelection] = useState("answer");
  const [formFocus, setFormFocus] = useState(false);
  const currentUser = useCurrentUser()
  const { openDialog } = useDialog()
  const toggleFormFocus = () => {
    setFormFocus(!formFocus);
  }

  const isAnswer = selection === "answer";

  return <div className="max-w-post-column border-t-2 border-grey-alpha/50 max-lg:mx-auto" onFocus={() => afNonMemberDisplayInitialPopup(currentUser, openDialog, forumType)}>
    <div className={classNames("fixed inset-0 z-4 bg-panel-default", formFocus ? "block" : "hidden")}/>
    <div className="relative z-5">
      <div className="flex justify-between p-2">
        <TooltipRef title="Write an answer or partial-answer to the question (i.e. something that gives the question author more information, or helps others to do so)">
          {(ref: Ref<HTMLDivElement>) => <div ref={ref} onClick={()=>setSelection("answer")}
            className={classNames(RESPONSE_TYPE_CLASSES, selection === "answer" ? SELECTED_CLASSES : "text-grey-500")}
          >
            New Answer
          </div>}
        </TooltipRef>
        <TooltipRef title="Discuss the question or ask clarifying questions">
          {(ref: Ref<HTMLDivElement>) => <div onClick={()=>setSelection("comment")}
            className={classNames(RESPONSE_TYPE_CLASSES, selection === "comment" ? SELECTED_CLASSES : "text-grey-500")}>
            New Comment
          </div>}
        </TooltipRef>
        <div className="cursor-pointer px-2 pt-3 pb-2" onClick={toggleFormFocus}>
          {formFocus ?
            <TooltipSpan title="Exit focus mode">
              <FullscreenExitIcon />
            </TooltipSpan>
            :
            <TooltipSpan title="Enter focus mode">
              <FullscreenIcon />
            </TooltipSpan>
            }
        </div>
      </div>
      <div>
        <CommentsNewForm
          post={post}
          interactionType="comment"
          isAnswer={isAnswer}
        />
      </div>
    </div>
  </div>
}

export default NewAnswerCommentQuestionForm;


