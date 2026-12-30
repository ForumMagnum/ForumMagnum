import React, { ReactNode, useCallback, useRef, useState } from "react";
import { useEventListener } from "../hooks/useEventListener";
import ForumIcon, { ForumIconName } from "../common/ForumIcon";
import classNames from "classnames";
import LWPopper from "../common/LWPopper";
import LWClickAwayListener from "../common/LWClickAwayListener";

const PeopleDirectoryFilterDropdown = ({
  title,
  active,
  primary,
  style = "dropdown",
  icon,
  onOpen,
  onClose,
  children,
  smallIcon,
  className,
  rootClassName,
  titleClassName,
}: {
  title: ReactNode,
  active?: boolean,
  primary?: boolean,
  style?: "dropdown" | "button",
  icon?: ForumIconName,
  onOpen?: () => void,
  onClose?: () => void,
  children?: ReactNode,
  smallIcon?: boolean,
  className?: string,
  rootClassName?: string,
  titleClassName?: string,
}) => {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement | null>(null);

  const onChangeOpen = useCallback((newOpen: boolean) => {
    setOpen((oldOpen) => {
      if (!oldOpen && newOpen) {
        onOpen?.();
      } else if (oldOpen && !newOpen) {
        onClose?.();
      }
      return newOpen;
    });
  }, [onOpen, onClose]);

  useEventListener("resize", () => setOpen(false));
  return (
    <div ref={anchorRef} className="inline-block">
      <div
        onClick={() => onChangeOpen(!open)}
        className={classNames(
          "cursor-pointer rounded-sm px-2 py-1",
          rootClassName,
          style === "dropdown" && "border border-grey-300 hover:border-grey-310",
          style === "dropdown" && (active ? "hover:bg-primary-dark" : "bg-grey-0 hover:bg-grey-25"),
          style === "button" && "hover:bg-grey-120 hover:text-grey-800",
          active && "bg-primary-main",
          primary && "text-primary-main",
          !primary && active && "text-always-white",
          !primary && !active && (style === "dropdown" ? "text-grey-1000" : "text-grey-600"),
        )}
      >
        <div className={classNames("flex h-6 items-center text-[14px] font-medium select-none", titleClassName)}>
          {icon &&
            <ForumIcon
              icon={icon}
              className={classNames("mr-1 w-5", smallIcon && "w-[18px]!")}
            />
          }
          {title}
          {style === "dropdown" &&
            <ForumIcon
              icon="ThickChevronDown"
              className={classNames(
                "ml-1 w-4",
                active ? "text-always-white" : "text-grey-600",
                open && "transform-[rotateX(180deg)]",
              )}
            />
          }
        </div>
      </div>
      <LWPopper
        placement="bottom-start"
        open={open}
        anchorEl={anchorRef.current}
        className="pt-1"
      >
        <LWClickAwayListener onClickAway={() => onChangeOpen(false)}>
          <div className={classNames("border border-grey-120 bg-grey-0 shadow-ea-card", className)}>
            {children}
          </div>
        </LWClickAwayListener>
      </LWPopper>
    </div>
  );
}

export default PeopleDirectoryFilterDropdown;

