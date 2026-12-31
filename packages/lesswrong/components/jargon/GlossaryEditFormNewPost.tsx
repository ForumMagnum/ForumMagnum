import React from 'react';
import LWTooltip from "../common/LWTooltip";
import { useCommentBodyClassName } from '@/components/common/ContentStyles';
import classNames from 'classnames';

export const GlossaryEditFormNewPost = () => {
  const commentBodyClassName = useCommentBodyClassName();
  const tooltipTitle = <div>If you've saved this post once,<br/>you can add terms to the glossary</div>
  return <div className={classNames(
    "-my-2 flex items-center justify-between text-pretty text-grey-500",
    commentBodyClassName,
  )}>
    <LWTooltip title={tooltipTitle}>
      <span className="mr-2.5 text-[1.25rem] text-grey-900">Glossary [Beta]</span>
    </LWTooltip>
    <LWTooltip title={tooltipTitle}>
      <span>Available after saving once</span>
    </LWTooltip>
  </div>;
}

export default GlossaryEditFormNewPost;


