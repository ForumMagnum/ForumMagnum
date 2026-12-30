import React, { useState } from "react";
import { Menu } from '@/components/widgets/Menu';
import { MenuItem } from "./Menus";

export interface Option {
  value: string | number;
  label: string;
}

function InlineSelect({options, selected, handleSelect}: {
  options: Option[];
  selected: Option;
  handleSelect: (opt: Option) => void;
}) {
  const [anchorEl, setAnchorEl] = useState<any>(null);
  const handleClick = (event: React.MouseEvent) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  return (
    <div className="inline">
      <a className="text-lw-tertiary-main" onClick={handleClick}>
        {selected.label}
      </a>
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleClose}>
        {options.map((option: Option) => {
          return (
            <MenuItem
              key={option.value}
              onClick={() => {
                handleSelect(option);
                handleClose();
              }}
            >
              {option.label}
            </MenuItem>
          );
        })}
      </Menu>
    </div>
  );
}

export default InlineSelect;


