import React from "react";
import { SpriteUse } from "./SpriteUse";

export const QuestionMarkIcon = ({className}: {className?: string}) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    viewBox="0 0 24 24" 
    fill="currentColor" 
    className={className}
  >
    <SpriteUse name="question-mark" />
  </svg>
);
