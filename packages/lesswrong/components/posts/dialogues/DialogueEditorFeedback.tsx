import { useForumType } from '@/components/hooks/useForumType';
import React, { useState } from 'react';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import { useCurrentUser } from '../../common/withUser';
import { forumTitleSetting } from '../../../lib/instanceSettings';
import { useRequestPostFeedback } from '@/components/hooks/useSupportChat';

type ClickState = 'unclicked' | 'success' | 'failure'


export const DialogueEditorFeedback = ({post}: {
  post: PostsEdit,
}) => {
  const { forumType } = useForumType();
  const [clickState, setClickState] = useState<ClickState>('unclicked');
  const user = useCurrentUser()
  const requestPostFeedback = useRequestPostFeedback();

  return <div className="p-5">
    <div className="flex flex-row items-center justify-center">{clickState === 'unclicked'
      ? <Button className="bg-panel-darken05 text-[16px] normal-case" onClick={async _ => {
          const requested = requestPostFeedback(post);
          setClickState(requested ? 'success' : 'failure')
        }}>
          Get feedback or editing help from the {forumTitleSetting.get(forumType)} team.
        </Button>
      : clickState === 'success'
        ? <div>Feedback requested!</div>
        : <div>That didn't work! Refresh and try again?</div>}
    </div>
  </div>
}

export default DialogueEditorFeedback;


