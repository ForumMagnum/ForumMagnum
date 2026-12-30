import React from 'react';
import classNames from 'classnames';
import LWTooltip from "../../common/LWTooltip";
import ForumIcon from "../../common/ForumIcon";
import type { NarrationPlayerPeekButtonHandlers } from '@/components/narration/useNarrationPlayerPeek';

const TOOLTIP = 'Listen to this post';

/**
 * The button that shows and hides a post's audio player. Whoever renders the
 * player knows whether there is one, and passes `toggleEmbeddedPlayer` only if
 * so: without it there's no button. If it's given `peekHandlers`, the player
 * shows while the pointer is over the button, which takes the place of the
 * tooltip.
 */
const AudioToggle = ({toggleEmbeddedPlayer, showEmbeddedPlayer, peekHandlers}: {
  toggleEmbeddedPlayer?: (e: React.MouseEvent) => void,
  showEmbeddedPlayer?: boolean,
  peekHandlers?: NarrationPlayerPeekButtonHandlers|null,
}) => {
  if (!toggleEmbeddedPlayer) {
    return null;
  }

  return <LWTooltip title={TOOLTIP} disabled={!!peekHandlers} className="h-6 self-center text-grey-600">
    <a href="#" onClick={toggleEmbeddedPlayer} aria-label={TOOLTIP} {...peekHandlers}>
      <ForumIcon icon="VolumeUp" className={classNames(
        // some padding around the icon to make it look like a stateful toggle button
        "-translate-y-0.5 p-0.5 [--icon-size:28px]",
        showEmbeddedPlayer && "rounded-sm bg-grey-alpha/8",
      )} />
    </a>
  </LWTooltip>
}

export default AudioToggle


