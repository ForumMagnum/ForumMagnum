import React, { useState } from "react";
import { Menu } from '@/components/widgets/Menu';
import { MenuItem } from "./Menus";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles("InlineSelect", (theme: ThemeType) => ({
  root: {
    display: "inline",
  },
  link: {
    color: theme.palette.lwTertiary.main,
    background: "none",
    border: "none",
    font: "inherit",
    cursor: "pointer",
    padding: 0,
  },
}));

export interface Option {
  value: string | number;
  label: string;
}

function InlineSelect({options, selected, handleSelect}: {
  options: Option[];
  selected: Option;
  handleSelect: (opt: Option) => void;
}) {
  const classes = useStyles(styles);
  const [anchorEl, setAnchorEl] = useState<any>(null);
  const handleClick = (event: React.MouseEvent) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  return (
    <div className={classes.root}>
      <button type="button" aria-haspopup="menu" aria-expanded={Boolean(anchorEl)} className={classes.link} onClick={handleClick}>
        {selected.label}
      </button>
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


