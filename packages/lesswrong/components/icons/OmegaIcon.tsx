import React from 'react';
import classNames from 'classnames';

const OmegaIcon = ({className}: {
  className?: string,
}) => {
  return <span className={classNames(
    "relative top-0.5 w-6 text-center font-[family-name:Palatino,'Palatino_Linotype','Palatino_LT_STD','Book_Antiqua',Georgia,serif] text-[24px] font-semibold",
    className,
  )}>Ω</span>
}

export default OmegaIcon;


