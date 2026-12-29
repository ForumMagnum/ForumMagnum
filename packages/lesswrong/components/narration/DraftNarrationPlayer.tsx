"use client";
import React from "react";
import { createPortal } from "react-dom";
import { defineStyles, useStyles } from "@/components/hooks/useStyles";
import NarrationPlayer, { type NarratedDraft } from "./NarrationPlayer";
import { getNarrationPlayerMediaQueries } from "./narrationPlayerLayout";
import { NARRATION_PLAYER_FLOATING_MARGIN } from "./narrationPlayerStyles";

/** Enough to be above the support chat's launcher */
const BOTTOM_WHERE_WIDE = 84;

const styles = defineStyles("DraftNarrationPlayer", (theme: ThemeType) => ({
  root: {
    // At narrower widths, the player is fixed to the screen by its own styles
    [getNarrationPlayerMediaQueries().topRight]: {
      position: "fixed",
      right: NARRATION_PLAYER_FLOATING_MARGIN,
      bottom: BOTTOM_WHERE_WIDE,
      zIndex: theme.zIndexes.narrationPlayer,
    },
  },
}));

/**
 * The narration player for the post edit page. It's rendered outside of the
 * page's <form>, which pressing Enter in one of its settings would submit.
 */
const DraftNarrationPlayer = ({ postId, draft, onClose }: {
  postId: string
  draft: NarratedDraft
  onClose: () => void
}) => {
  const classes = useStyles(styles);
  return createPortal(
    <div className={classes.root}>
      <NarrationPlayer postId={postId} draft={draft} postHasBody recording={null} isPinned onClose={onClose} />
    </div>,
    document.body,
  );
};

export default DraftNarrationPlayer;
