import { defineStyles } from '@/components/hooks/defineStyles';

/** The shape and hover highlight shared by every button in the header. */
export const headerButtonStyles = defineStyles("HeaderButton", (theme: ThemeType) => ({
  button: {
    height: 36,
    borderRadius: 4,
    "&:hover": {
      backgroundColor: theme.palette.greyAlpha(0.08),
      "@media (hover: none)": {
        backgroundColor: "transparent",
      },
    },
  },
  // Used with `button`
  iconPadding: {
    padding: "6px 12px",
  },
}), { stylePriority: -1 });
