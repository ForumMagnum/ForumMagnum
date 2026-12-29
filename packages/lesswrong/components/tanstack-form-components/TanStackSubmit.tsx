import { defineStyles } from '@/components/hooks/defineStyles';

export const formButtonStyles = defineStyles("FormButtons", (theme: ThemeType) => ({
  submitButton: {
    fontFamily: theme.typography.fontFamily,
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
    fontFamily: theme.typography.fontFamily,
    marginLeft: "5px",
    "&:hover": {
      background: theme.palette.panelBackground.darken05,
    },
    paddingBottom: 2,
    fontSize: 16,
  },
}), { stylePriority: -1 });
