import React from "react";
import { SpriteUse } from "./SpriteUse";

// Vendored from @heroicons, so that its path can come from the sprite sheet.
export const CommentOutlineIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" strokeWidth={1.5} stroke="currentColor" aria-hidden="true" {...props}>
    <SpriteUse name="comment-outline" />
  </svg>
);
