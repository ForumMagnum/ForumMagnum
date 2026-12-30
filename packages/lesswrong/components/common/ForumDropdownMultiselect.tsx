import React, { useState } from 'react';
import { Menu } from '@/components/widgets/Menu';
import { QueryLink } from '../../lib/reactRouterWrapper';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import ArrowDropDownIcon from '@/lib/vendor/@material-ui/icons/src/ArrowDropDown';
import classNames from 'classnames';
import { SettingsOption } from '../../lib/collections/posts/dropdownOptions';
import { MenuItem } from "./Menus";
import ForumIcon from "./ForumIcon";
import LWTooltip from "./LWTooltip";

const ForumDropdownMultiselect = ({
  values,
  options,
  queryParam,
  onSelect,
  paddingSize = 10,
  useIconLabel,
  disabled,
  className,
  menuPlacement,
}: {
  values: string[],
  options: Record<string, SettingsOption>,
  queryParam?: string,
  onSelect?: (value: string) => void,
  paddingSize?: number,
  useIconLabel?: boolean,
  disabled?: boolean,
  className?: string,
  menuPlacement?: "bottom-start" | "bottom-end",
}) => {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)
  const label = useIconLabel
    ? <ForumIcon icon={options[values[0]].icon!} className="w-4!" />
    : values.reduce((prev, next) => {
      const nextLabel = options[next].shortLabel || options[next].label
      if (!prev) return nextLabel
      return `${prev}, ${nextLabel}`
    }, '');

  const dropdownIcon = <ArrowDropDownIcon className="relative align-middle"/>
  return (
    <div className={classNames("text-center type-body2 text-grey-600 [&_button]:hover:bg-transparent", className)}>
      <Button
        variant="contained"
        onClick={(e) => {
          setAnchorEl(e.currentTarget)
        }}
        disabled={disabled}
        className="min-h-8 min-w-auto cursor-pointer bg-transparent py-0 pr-1.5 pl-3 text-[14px] text-primary-main normal-case shadow-none"
      >
        {label} {dropdownIcon}
      </Button>
      <Menu open={Boolean(anchorEl)} anchorEl={anchorEl} onClose={() => setAnchorEl(null)} placement={menuPlacement} className={classNames(
        "[&_.MuiList-padding]:px-0 [&_.MuiList-padding]:py-1",
        // I have absolutely no idea what causes it but having queryParam undefined causes the
        // menu to be positioned 18px too high
        queryParam ? "mt-7" : "mt-[46px]",
      )}>
        {Object.keys(options).map((option) => {
          const {icon, label, tooltip} = options[option];
          const menuItem = <LWTooltip key={option} title={tooltip} placement="right" As="div" inlineBlock={false}>
            <MenuItem
              value={option}
              onClick={() => {
                setAnchorEl(null);
                onSelect?.(option);
              }}
              className="focus:outline-none"
            >
              {icon && <ForumIcon icon={icon} className="mr-3 w-4! text-grey-600" />}
              {label}
            </MenuItem>
          </LWTooltip>

          if (queryParam) {
            return <QueryLink key={option} query={{ [queryParam]: option }} merge>
              {menuItem}
            </QueryLink>
          }
          return menuItem
        })}
      </Menu>
    </div>
  );
}

export default ForumDropdownMultiselect;


