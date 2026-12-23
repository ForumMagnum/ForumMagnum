import React from "react";
import { SpriteUse } from "./SpriteUse";

// Vendored from @heroicons, so that its path can come from the sprite sheet.
export const SparklesIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <SpriteUse name="sparkles" />
  </svg>
);
