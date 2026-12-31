import React from 'react';
import { QueryLink } from '../../lib/reactRouterWrapper'
import classNames from 'classnames'
import { SettingsOption } from '../../lib/collections/posts/dropdownOptions';
import { TooltipSpan } from './FMTooltip';
import MetaInfo from "./MetaInfo";

interface Props {
  type: string;
  title: string;
  options: Partial<Record<string, SettingsOption | string>>;
  currentOption: string;
  setSetting: (type: string, newSetting: any) => void;
  nofollow?: boolean;
}

const SettingsColumn = ({type, title, options, currentOption, setSetting, nofollow}: Props) => {
  return <div className="mr-4 max-sm:order-1 max-sm:mt-2 max-sm:flex-[1_0_calc(50%_-_32px)]">
    <MetaInfo className="mb-1 block! font-semibold italic">
      {title}
    </MetaInfo>
    {Object.entries(options).map(([name, optionValue]) => {
      const label = typeof optionValue === 'string' ? optionValue : optionValue?.label
      const nofollowTag = nofollow ? { rel: 'nofollow' } : {};
      return (
        <QueryLink
          key={name}
          onClick={() => setSetting(type, name)}
          // TODO: Can the query have an ordering that matches the column ordering?
          query={{ [type]: name }}
          merge
          {...nofollowTag}
        >
          <MetaInfo className={classNames(
            "ml-3 block! cursor-pointer whitespace-nowrap",
            currentOption === name ? "text-grey-900" : "text-grey-500! hover:text-grey-600!",
          )}>
            {typeof optionValue === 'object' && optionValue.tooltip ?
              <TooltipSpan title={<div>{optionValue.tooltip}</div>} placement="left-start">
                {label}
              </TooltipSpan> :
              <span>{ label }</span>
            }
          </MetaInfo>
        </QueryLink>
      )
    })}
  </div>
}

export default SettingsColumn;


