import React, { ReactNode } from "react";
import type { TooltipPlacement } from "@/components/common/TooltipGroup";
import HoverOver from "../common/HoverOver";
import LWUserTooltipContent from "./LWUserTooltipContent";

const UserTooltip = ({user, placement, inlineBlock, hideFollowButton, disabled, children}: {
  user: UsersMinimumInfo,
  placement?: TooltipPlacement,
  inlineBlock?: boolean,
  // LW specific
  hideFollowButton?: boolean,
  disabled?: boolean,
  children: ReactNode,
}) => {
  const content = <LWUserTooltipContent user={user} hideFollowButton={hideFollowButton} />;
  return (
    <HoverOver
      title={content}
      placement={placement}
      inlineBlock={inlineBlock}
      popperClassName="bg-transparent p-0!"
      titleClassName="max-w-none p-0"
      clickable
      disabled={disabled}
    >
      {children}
    </HoverOver>
  );
}

export default UserTooltip;


