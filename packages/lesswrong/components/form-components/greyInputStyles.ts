import { defineStyles } from '@/components/hooks/defineStyles';

export const greyInputStyles = defineStyles("GreyInput", (theme: ThemeType) => ({
  root: {
    width: "100%",
    padding: 16,
    borderRadius: 0,
    background: theme.palette.panelBackground.loginInput,
    color: `${theme.palette.grey[1000]} !important`,
    fontFamily: "var(--lw-font-sans)",
    fontSize: 14,
    fontWeight: 500,
    border: "none",
    resize: "none",
    "&::placeholder": {
      color: theme.palette.grey[600],
    },
  },
  highlightOnHover: {
    "&:hover, &:focus": {
      background: theme.palette.panelBackground.loginInputHovered,
    },
  },
}), { stylePriority: -1 });
