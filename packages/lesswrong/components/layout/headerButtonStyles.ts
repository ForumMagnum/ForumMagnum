/** The shape and hover highlight shared by every button in the header. */
export const headerButtonStyles = (theme: ThemeType) => ({
  height: 36,
  borderRadius: 4,
  "&:hover": {
    backgroundColor: theme.palette.greyAlpha(0.08),
    "@media (hover: none)": {
      backgroundColor: "transparent",
    },
  },
});

export const headerIconButtonStyles = (theme: ThemeType) => ({
  ...headerButtonStyles(theme),
  padding: "6px 12px",
});
