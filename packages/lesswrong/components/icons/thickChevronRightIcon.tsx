import React from "react";
import { SpriteUse } from "./SpriteUse";

export const ThickChevronRightIcon = (props: React.HTMLAttributes<SVGElement>) => {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" xmlns="http://www.w3.org/2000/svg" {...props}>
      <SpriteUse name="thick-chevron-right" />
    </svg>
  );
}
