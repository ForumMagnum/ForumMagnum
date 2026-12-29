import React from 'react';
import { SpriteUse } from './SpriteUse';

// Vendored from @heroicons, then modified to fix a compatibility issue with
// Safari which made the icon appear much too bold when zoomed in. (Fixed by
// moving the `strokeWidth` from the <svg> element to a <g> tag.)
export const SpeakerWaveIcon = ({className}: {
  className?: string
}) => {
  return <svg xmlns="http://www.w3.org/2000/svg"
    fill="none" viewBox="0 0 24 24"
    aria-hidden={true}
    className={className}
  >
    <SpriteUse name="speaker-wave" />
  </svg>
}
