import React from "react";
import { SpriteUse } from "../SpriteUse";

export const TickReactionIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 12 12"
    {...props}
  >
    <SpriteUse name="tick" />
  </svg>
);
