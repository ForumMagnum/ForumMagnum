import React from 'react';
import SubdirectoryArrowLeft from '@/lib/vendor/@material-ui/icons/src/SubdirectoryArrowLeft';
import classNames from 'classnames';
import LWTooltip from "../common/LWTooltip";

const ShowParentComment = ({active, onClick}: {
  active?: boolean,
  onClick?: () => void,
}) => {
  return (
    <LWTooltip title={`${active ? "Hide" : "Show"} previous comment`}>
      <span className={classNames("cursor-pointer py-2 pr-2", active ? "text-grey-alpha/30" : "text-grey-alpha/75")} onClick={onClick}>
        <SubdirectoryArrowLeft className={classNames(
          "text-[12px] transition-transform duration-200 ease-out motion-reduce:transition-none",
          active ? "-rotate-90" : "rotate-90",
        )}/>
      </span>
    </LWTooltip>
  )
};

export default ShowParentComment;


