import React from 'react';
import classNames from 'classnames';
import LWTooltip from "../../common/LWTooltip";
import ForumIcon from "../../common/ForumIcon";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import type { NarrationPlayerPeekButtonHandlers } from '@/components/narration/useNarrationPlayerPeek';

const podcastIconSize = 24;
// some padding around the icon to make it look like a stateful toggle button
const podcastIconPadding = 2;

const styles = defineStyles("AudioToggle", (theme: ThemeType) => ({
  togglePodcastContainer: {
    alignSelf: 'center',
    color: theme.palette.grey[600],
    height: podcastIconSize,
  },
  audioIcon: {
    width: podcastIconSize + (podcastIconPadding * 2),
    height: podcastIconSize + (podcastIconPadding * 2),
    padding: podcastIconPadding,
    transform: `translateY(-${podcastIconPadding}px)`,
  },
  audioIconOn: {
    background: theme.palette.greyAlpha(0.08),
    borderRadius: 3
  },
  audioIconDisabled: {
    opacity: 0.5,
    cursor: 'not-allowed'
  }
}));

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
  const classes = useStyles(styles);

  if (!toggleEmbeddedPlayer) {
    return null;
  }

  return <LWTooltip title={TOOLTIP} disabled={!!peekHandlers} className={classes.togglePodcastContainer}>
    <a href="#" onClick={toggleEmbeddedPlayer} aria-label={TOOLTIP} {...peekHandlers}>
      <ForumIcon icon="VolumeUp" className={classNames(classes.audioIcon, {[classes.audioIconOn]: showEmbeddedPlayer})} />
    </a>
  </LWTooltip>
}

export default AudioToggle


