import React from 'react';
import classNames from 'classnames';
import HelpOutlineIcon from '@/lib/vendor/@material-ui/icons/src/HelpOutline';

const LWHelpIcon = () => {
  return <span><HelpOutlineIcon className={classNames(
    "relative w-[1.5em] text-[1.3em] text-grey-500",
    // seems to be necessary so that it lines up nicely with text, might revisit this if it looks weird next to other text sizes
    "top-[0.19em]",
  )}/></span>
}

export default LWHelpIcon;


