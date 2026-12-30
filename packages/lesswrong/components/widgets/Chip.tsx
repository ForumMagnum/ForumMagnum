import React, { useRef } from 'react';
import classNames from 'classnames';
import keycode from 'keycode';
import CancelIcon from '@/lib/vendor/@material-ui/core/src/internal/svg-icons/Cancel';

/**
 * Derived from material-UI's Chip component (with a bunch of unused stuff
 * deleted).
 * Chips represent complex entities in small blocks, such as a contact.
 */
export function Chip(props: {
  clickable?: boolean;
  deleteIcon?: React.ReactElement<any>;
  label?: React.ReactNode;
  onDelete?: React.EventHandler<any>;
  variant?: 'default' | 'outlined';
} & React.HTMLAttributes<HTMLDivElement>) {
  const chipRef = useRef<HTMLDivElement|null>(null);
  const handleDeleteIconClick = (event: React.MouseEvent) => {
    // Stop the event from bubbling up to the `Chip`
    event.stopPropagation();
    const { onDelete } = props;
    if (onDelete) {
      onDelete(event);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const { onKeyDown } = props;
    if (onKeyDown) {
      onKeyDown(event);
    }

    // Ignore events from children of `Chip`.
    if (event.currentTarget !== event.target) {
      return;
    }

    const key = keycode(event as any);
    if (key === 'space' || key === 'enter' || key === 'backspace' || key === 'esc') {
      event.preventDefault();
    }
  };

  const handleKeyUp = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const { onClick, onDelete, onKeyUp } = props;

    if (onKeyUp) {
      onKeyUp(event);
    }

    // Ignore events from children of `Chip`.
    if (event.currentTarget !== event.target) {
      return;
    }

    const key = keycode(event as any);

    if (onClick && (key === 'space' || key === 'enter')) {
      onClick(event as any);
    } else if (onDelete && key === 'backspace') {
      onDelete(event);
    } else if (key === 'esc' && chipRef.current) {
      chipRef.current?.blur();
    }
  };

  const {
    className: classNameProp,
    clickable=false,
    deleteIcon: deleteIconProp,
    label,
    onClick,
    onDelete,
    onKeyDown,
    onKeyUp,
    tabIndex: tabIndexProp,
    variant='default',
    ...other
  } = props;

  const className = classNames(
    "inline-flex h-8 items-center justify-center rounded-[16px] p-0 align-middle font-sans text-[0.8125rem] whitespace-nowrap text-normal no-underline transition-[background-color,box-shadow] duration-300 ease-standard outline-none",
    variant === 'outlined' ? "border border-grey-alpha/23 bg-transparent" : "border-none bg-grey-300 dark:bg-grey-700",
    (onClick || clickable) ? "cursor-pointer [-webkit-tap-highlight-color:transparent] focus:bg-[light-dark(rgb(206,206,206),rgb(195,195,195))] active:bg-[light-dark(rgb(197,197,197),rgb(187,187,187))] active:shadow-[0_1px_3px_0_light-dark(rgba(0,0,0,0.2),rgba(255,255,255,0.2)),0_1px_1px_0_light-dark(rgba(0,0,0,0.14),rgba(255,255,255,0.14)),0_2px_1px_-1px_light-dark(rgba(0,0,0,0.12),rgba(255,255,255,0.12))]" : "cursor-default",
    (onClick || clickable) && variant !== 'outlined' && "hover:bg-[light-dark(rgb(206,206,206),rgb(195,195,195))]",
    onDelete && (variant === 'outlined' ? "focus:bg-grey-alpha/8!" : "focus:bg-[light-dark(rgb(206,206,206),rgb(195,195,195))]!"),
    variant === 'outlined' && (onClick || clickable) && "hover:bg-grey-alpha/8! focus:bg-grey-alpha/8!",
    classNameProp,
  );

  let deleteIcon = null;
  if (onDelete) {

    deleteIcon = <CancelIcon
      className="my-0 mr-1 -ml-2 h-auto cursor-pointer text-grey-alpha/26 [-webkit-tap-highlight-color:transparent] hover:text-grey-alpha/40"
      onClick={handleDeleteIconClick}
    />
  }

  let tabIndex = tabIndexProp;

  if (!tabIndex) {
    tabIndex = onClick || onDelete || clickable ? 0 : -1;
  }

  return (
    <div
      role="button"
      className={className}
      tabIndex={tabIndex}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      ref={chipRef}
      {...other}
    >
      <span className="Chip-label flex cursor-[inherit] items-center px-3 whitespace-nowrap select-none">{label}</span>
      {deleteIcon}
    </div>
  );
}
