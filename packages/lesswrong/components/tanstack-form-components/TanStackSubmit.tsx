import { defineStyles } from '@/components/hooks/defineStyles';

export const formButtonStyles = defineStyles("FormButtons", (theme: ThemeType) => ({
  submitButton: {
    fontFamily: "var(--lw-font-sans)",
    marginLeft: "5px",
    paddingBottom: 2,
    fontSize: 16,
    color: theme.palette.secondary.main,
    "&:hover": {
      background: theme.palette.panelBackground.darken05,
    },
  },
  cancelButton: {
    color: theme.palette.text.dim40,
    fontFamily: "var(--lw-font-sans)",
    marginLeft: "5px",
    "&:hover": {
      background: theme.palette.panelBackground.darken05,
    },
    paddingBottom: 2,
    fontSize: 16,
  },
}), { stylePriority: -1 });
