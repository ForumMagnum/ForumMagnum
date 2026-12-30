import React, { useEffect, useId, useRef, useState } from 'react';
import classNames from 'classnames';
import ChevronDownIcon from '@heroicons/react/20/solid/ChevronDownIcon';
import CheckIcon from '@heroicons/react/20/solid/CheckIcon';

type IconComponent = React.ComponentType<{className?: string}>;

export interface SearchDropdownOption {
  key: string,
  label: string,
  Icon?: IconComponent,
  checked: boolean,
  onSelect: () => void,
}

/**
 * A choice folded into one button, for widths where its chips or segments don't fit.
 * With `multiple` the menu stays open while options are toggled; otherwise a pick closes it.
 */
const SearchDropdown = ({label, buttonLabel, ButtonIcon, options, multiple, className}: {
  label: string,
  buttonLabel: string,
  ButtonIcon: IconComponent,
  options: SearchDropdownOption[],
  multiple?: boolean,
  className?: string,
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Escape" || !open) return;
    event.stopPropagation();
    close();
  };

  return <div ref={rootRef} className={classNames("relative inline-flex min-w-0", className)} onKeyDown={onKeyDown}>
    <button ref={buttonRef} type="button" className="box-border inline-flex min-h-[26px] min-w-0 cursor-pointer items-center gap-1.5 rounded-sm border-none bg-grey-alpha/5 px-2 py-[3px] type-body2 text-[13px] leading-5 font-medium whitespace-nowrap text-tab-inactive hover:text-tab-inactive-hover focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-grey-500 aria-expanded:text-tab-inactive-hover pointer-coarse:min-h-10"
      aria-expanded={open} aria-controls={menuId}
      aria-label={`${label}: ${buttonLabel}`}
      onClick={() => setOpen(!open)}>
      <ButtonIcon aria-hidden="true" className="size-4 shrink-0" />
      <span className="overflow-hidden text-ellipsis">{buttonLabel}</span>
      <ChevronDownIcon aria-hidden="true" className={classNames(
        "size-4 shrink-0 text-dim transition-transform duration-150 ease-out motion-reduce:transition-none",
        open && "rotate-180",
      )} />
    </button>
    {open && <div id={menuId} className="absolute top-[calc(100%_+_4px)] left-0 z-lw-popper min-w-[180px] rounded-sm border border-grey-alpha/15 bg-paper px-0 py-1 shadow-[0_4px_16px_--alpha(var(--lw-color-grey-alpha)/20%)]" role={multiple ? "group" : "radiogroup"} aria-label={label}>
      {options.map(({key, label, Icon, checked, onSelect}) => <button key={key} type="button"
        role={multiple ? "checkbox" : "radio"} aria-checked={checked} className="box-border flex min-h-9 w-full cursor-pointer items-center gap-2 border-none bg-transparent px-3 py-1 text-left type-body2 text-[14px] font-medium text-normal focus-visible:bg-grey-alpha/5 focus-visible:outline-none pointer-coarse:min-h-11 [@media_(hover:hover)]:hover:bg-grey-alpha/5"
        onClick={() => {
          onSelect();
          if (!multiple) close();
        }}>
        <span aria-hidden="true" className={classNames(
          "box-border inline-flex size-3.5 shrink-0 items-center justify-center rounded-[2px] border-[1.5px]",
          checked ? "border-primary-main bg-primary-main" : "border-grey-alpha/45",
        )}>
          {checked && <CheckIcon className="size-3 text-always-white" />}
        </span>
        {Icon && <Icon aria-hidden="true" className="size-4 shrink-0 text-dim" />}
        <span className="flex-1">{label}</span>
      </button>)}
    </div>}
  </div>;
};

export default SearchDropdown;
