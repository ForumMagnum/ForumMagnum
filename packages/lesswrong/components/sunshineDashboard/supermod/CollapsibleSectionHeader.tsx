import React from 'react';
import classNames from 'classnames';
import ForumIcon from '@/components/common/ForumIcon';
import ModerationSectionTitle from './ModerationSectionTitle';
import KeystrokeDisplay from './KeystrokeDisplay';

const CollapsibleSectionHeader = ({ title, keystroke, expanded, minimal = false, onToggle }: {
  title: string,
  keystroke?: string,
  expanded: boolean,
  minimal?: boolean,
  onToggle: () => void,
}) => {
  return <div className={classNames("flex shrink-0 items-center justify-between", minimal ? "mb-0" : "mb-1.5")}>
    <ModerationSectionTitle>{title}</ModerationSectionTitle>
    <div className="flex items-center gap-1.5">
      {keystroke && <KeystrokeDisplay keystroke={keystroke} />}
      <button
        type="button"
        className="inline-flex cursor-pointer items-center justify-center border-none bg-transparent p-0 text-grey-600 hover:text-grey-800"
        onClick={onToggle}
        aria-label={expanded ? `Close ${title}` : `Open ${title}`}
        aria-expanded={expanded}
      >
        <ForumIcon
          icon={expanded ? "ThickChevronDown" : "ThickChevronRight"}
          className="[--icon-size:16px]"
        />
      </button>
    </div>
  </div>;
};

export default CollapsibleSectionHeader;
