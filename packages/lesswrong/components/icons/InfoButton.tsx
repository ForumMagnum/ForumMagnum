import React from 'react';
import classNames from 'classnames';
import ForumIcon from "../common/ForumIcon";
import LWTooltip from '../common/LWTooltip';

const InfoButton = ({className, onClick, isActive = false, tooltip}: {
  className?: string,
  onClick?: (e: React.MouseEvent) => void,
  isActive?: boolean,
  tooltip?: string,
}) => {
  return (
    <LWTooltip title={tooltip} disabled={!tooltip}>
      <div 
        className={classNames(
          "inline-flex cursor-pointer items-center justify-center rounded-[4px] p-1 transition-[background-color] duration-200 hover:bg-hover",
          className,
          isActive && "bg-hover",
        )}
        onClick={onClick}
      >
        <ForumIcon icon="QuestionMark" className="text-grey-600 [--icon-size:18px]" />
      </div>
    </LWTooltip>
  );
};

export default InfoButton;
