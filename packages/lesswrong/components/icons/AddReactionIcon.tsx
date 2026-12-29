import React from 'react';
import { SpriteUse } from './SpriteUse';

export const AddReactionIcon = (props: React.SVGProps<SVGSVGElement>) => {
  return <svg height="16" viewBox="0 0 16 16" width="16" {...props}>
    <SpriteUse name="add-reaction" />
  </svg>
};
