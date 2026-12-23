import React from "react";
import { SpriteUse } from "./SpriteUse";

export const SproutIcon = (props: React.HTMLAttributes<SVGElement>) => {
  return (
    <svg width="16" height="14" viewBox="0 0 16 14" fill="currentColor" xmlns="http://www.w3.org/2000/svg" {...props}>
      <SpriteUse name="sprout" />
    </svg>
  );
}
