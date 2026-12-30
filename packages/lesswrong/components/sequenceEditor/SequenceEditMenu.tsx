import React, { useRef, useState } from "react";
import classNames from "classnames";
import LWPopper from "../common/LWPopper";
import LWClickAwayListener from "../common/LWClickAwayListener";
import DropdownMenu from "../dropdowns/DropdownMenu";
import DropdownItem from "../dropdowns/DropdownItem";
import { Paper } from "../widgets/Paper";
import ForumIcon from "../common/ForumIcon";

export interface SequenceEditMenuItem {
  title: string;
  onClick: () => void;
  disabled?: boolean;
}

/**
 * The "⋮" menu used on chapters and post rows in the sequence editor. Items
 * are keyed by position, since titles can repeat (two chapters with the same
 * name).
 */
const SequenceEditMenu = ({ items, label, className }: {
  items: SequenceEditMenuItem[],
  label: string,
  className?: string,
}) => {
  const anchorRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  return <>
    <button
      ref={anchorRef}
      className={classNames(
        "flex cursor-pointer rounded-[4px] border-none bg-transparent p-1 text-grey-alpha/45 hover:bg-grey-alpha/5 hover:text-grey-alpha/85",
        className,
      )}
      onClick={() => setOpen(!open)}
      aria-label={label}
      title={label}
    >
      <ForumIcon icon="EllipsisVertical" className="[--icon-size:18px]" />
    </button>
    <LWPopper open={open} anchorEl={anchorRef.current} placement="bottom-end" className="z-header!">
      <LWClickAwayListener onClickAway={() => setOpen(false)}>
        <Paper>
          <DropdownMenu>
            {items.map((item, index) => <DropdownItem
              key={index}
              title={item.title}
              disabled={item.disabled}
              onClick={() => {
                setOpen(false);
                item.onClick();
              }}
            />)}
          </DropdownMenu>
        </Paper>
      </LWClickAwayListener>
    </LWPopper>
  </>;
};

export default SequenceEditMenu;
