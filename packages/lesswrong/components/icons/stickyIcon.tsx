import React from "react";
import { SpriteUse } from "./SpriteUse";

export const StickyIcon = (props: React.HTMLAttributes<SVGElement>) => {
  return (
    <svg {...props} fill="currentColor" height="15" viewBox="0 0 10 15" width="10" xmlns="http://www.w3.org/2000/svg">
      <SpriteUse name="sticky" />
    </svg>
  );
}
