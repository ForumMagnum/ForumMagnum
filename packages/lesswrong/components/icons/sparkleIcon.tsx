import React from "react";
import { SpriteUse } from "./SpriteUse";

// Taken from https://thenounproject.com/icon/sparkle-6389821/
export const SparkleIcon = (props: React.HTMLAttributes<SVGElement>) => (
  <svg viewBox="0 0 1200 1200" xmlns="http://www.w3.org/2000/svg" fill="currentColor" {...props}>
    <SpriteUse name="sparkle" />
  </svg>
);
