import React, { useRef } from 'react';
import classNames from 'classnames';
import SearchDropdown from './SearchDropdown';

export interface SearchSegment<T extends string> {
  value: T,
  label: string,
  ariaLabel?: string,
}

const SearchSegmentedControl = <T extends string>({label, segments, value, onChange, fullWidth, folded, className}: {
  label: string,
  segments: SearchSegment<T>[],
  value: T | undefined,
  onChange: (value: T) => void,
  fullWidth?: boolean,
  /** The menu the segments fold into, and the class of the element around both, styled with foldSegmentsBelow. */
  folded?: {Icon: React.ComponentType<{className?: string}>, className: string},
  className?: string,
}) => {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const checkedIndex = segments.findIndex(segment => segment.value === value);
  const tabStop = checkedIndex === -1 ? 0 : checkedIndex;

  const select = (index: number) => {
    onChange(segments[index].value);
    buttons.current[index]?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const last = segments.length - 1;
    const target = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowDown: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowUp: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    select(target);
  };

  const segmentsGroup = <div role="radiogroup" aria-label={label} className={classNames(
    "box-border max-w-full gap-1",
    fullWidth ? "flex w-full" : "inline-flex",
    className,
  )}>
    {segments.map((segment, index) => <button
      key={segment.value}
      ref={(element) => { buttons.current[index] = element; }}
      type="button"
      role="radio"
      aria-checked={index === checkedIndex}
      aria-label={segment.ariaLabel}
      tabIndex={index === tabStop ? 0 : -1}
      className={classNames(
        "box-border min-h-[26px] min-w-0 flex-auto cursor-pointer rounded-sm border-none px-2 py-[3px] type-body2 text-[13px] leading-5 font-medium whitespace-nowrap transition-[background-color,color] duration-200 focus-visible:outline focus-visible:outline-offset-1 focus-visible:outline-grey-500 motion-reduce:transition-none pointer-coarse:min-h-[38px]",
        index === checkedIndex ? "bg-tab-active text-always-white hover:bg-tab-active-hover" : "bg-panel-default text-tab-inactive hover:text-tab-inactive-hover",
      )}
      onClick={() => select(index)}
      onKeyDown={(event) => onKeyDown(event, index)}
    >
      {segment.label}
    </button>)}
  </div>;

  if (!folded) return segmentsGroup;
  return <div className={folded.className}>
    {segmentsGroup}
    <SearchDropdown
      label={label}
      buttonLabel={segments[checkedIndex]?.label ?? ""}
      ButtonIcon={folded.Icon}
      options={segments.map((segment) => ({key: segment.value, label: segment.label, checked: segment.value === value, onSelect: () => onChange(segment.value)}))}
    />
  </div>;
};

export default SearchSegmentedControl;
