// Differences from the content styles that the description is otherwise shown with
export const spotlightDescriptionRules = (theme: ThemeType) => ({
  fontWeight: 400,
  fontSize: theme.typography.body2.fontSize,
  fontFamily: "var(--lw-font-sans)",
  color: theme.palette.text.primary,
  lineHeight: '1.65rem',
  '& p': {
    marginTop: '.5em',
    marginBottom: '.5em',
    '&:first-child': {
      marginTop: 0,
    },
    'style~&': {
      marginTop: 0,
    },
    '&:last-child': {
      marginBottom: 0,
    },
  },
});
