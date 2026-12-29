import { defineStyles } from '@/components/hooks/defineStyles';

// Differences from the content styles that the description is otherwise shown with
export const spotlightDescriptionRules = (theme: ThemeType) => ({
  fontWeight: theme.typography.body2.fontWeight,
  fontSize: theme.typography.body2.fontSize,
  fontFamily: theme.typography.body2.fontFamily,
  color: theme.typography.body2.color,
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

export const spotlightDescriptionStyles = defineStyles("SpotlightDescription", (theme: ThemeType) => ({
  description: spotlightDescriptionRules(theme),
}), { stylePriority: -1 });
