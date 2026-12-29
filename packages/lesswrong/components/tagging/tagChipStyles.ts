import { defineStyles } from '@/components/hooks/defineStyles';

// The boxes that tags are shown in. The priority is below that of FooterTag and
// SingleTagItem, which override some of this.
export const tagChipStyles = defineStyles("TagChip", (theme: ThemeType) => ({
  tag: {
    padding: 5,
    paddingLeft: 6,
    paddingRight: 6,
    fontWeight: 400,
    backgroundColor: theme.palette.grey[200],
    border: theme.palette.border.grey200,
    color: theme.palette.text.slightlyIntense2,
    borderRadius: 3,
    fontVariantNumeric: "var(--lw-content-numerals)",
    cursor: "pointer",
  },
  smallText: {
    fontSize: 12,
    paddingTop: 1,
    paddingBottom: 2,
    fontWeight: 400,
    marginBottom: 0,
  },
}), { stylePriority: -2 });
