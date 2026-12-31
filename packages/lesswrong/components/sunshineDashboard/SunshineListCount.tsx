import React from 'react';
import classNames from 'classnames';
import MetaInfo from "../common/MetaInfo";
import { safeForDarkMode } from '@/components/hooks/defineStyles';

const SunshineListCount = ({count}: {
  count: number|undefined,
}) => {
  if (count && count > 10) {
    return <MetaInfo className={classNames(count > 20 && safeForDarkMode("text-[#f00]!"))}>({count})</MetaInfo>
  } else {
    return null
  }
}

export default SunshineListCount;


