import React from 'react';
import KeyboardArrowUpIcon from '@/lib/vendor/@material-ui/icons/src/KeyboardArrowUp';
import classNames from 'classnames';

// this is currently unused, but will hopefully be used someday after we reflect on it a bit more.
const KarmaIcon = ({className}: {
  className?: string,
}) => {
  return <span className={classNames("relative inline-block size-[1em]", className)}>
      <KeyboardArrowUpIcon className="absolute -top-[0.285em] -left-[0.255em] text-[2em] text-inherit"/>
      <KeyboardArrowUpIcon className="absolute -top-[0.04em] -left-[0.186em] text-[1.52em] text-inherit"/>
    </span>
}

export default KarmaIcon;


