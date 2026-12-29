import { defineStyles } from "../hooks/useStyles";

// Button styles shared by the sequence editor's bottom bar and description
// editor, following the post editor's bottom bar (MobileEditorBottomBar).
export const sequenceEditorButtonStyles = defineStyles("SequenceEditorButton", (theme: ThemeType) => ({
  // Used with one of the others
  button: {
    fontFamily: theme.typography.commentStyle.fontFamily,
    fontSize: 14,
    fontWeight: 500,
    borderRadius: 8,
    padding: "8px 16px",
    cursor: "pointer",
    "&:disabled": {
      opacity: 0.45,
      cursor: "default",
    },
  },
  primary: {
    background: theme.palette.buttons.alwaysPrimary,
    color: theme.palette.text.alwaysWhite,
    border: "none",
    "&:hover:enabled": {
      background: theme.palette.primary.dark,
    },
  },
  secondary: {
    background: "none",
    border: theme.palette.greyBorder("1px", 0.14),
    color: theme.palette.greyAlpha(0.68),
    "&:hover:enabled": {
      background: theme.palette.greyAlpha(0.04),
    },
  },
}), { stylePriority: -1 });
