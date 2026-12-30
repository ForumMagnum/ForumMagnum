import React from 'react';
import { useCommentBodyClassName } from '@/components/common/ContentStyles';
import classNames from 'classnames';

export const DialogueEditorGuidelines = () => {
  const commentBodyClassName = useCommentBodyClassName();

  return <div className="bg-grey-60 pt-3 pl-4 [&_ul]:pl-5">
    <div>Dialogue Editor</div>
    <ul className={classNames("m-0! pb-2", commentBodyClassName)}>
      <li>You can edit your responses afterwards.</li>
      <li>You can see each other's responses as you type them.</li>
      <li>Default etiquette: It's okay to start drafting your message before the other person finishes theirs.</li>
    </ul>
  </div>;
}

export default DialogueEditorGuidelines;


