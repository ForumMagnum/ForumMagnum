import { defineStyles } from '@/components/hooks/defineStyles';

// The boxes that tags are shown in. The priority is below that of FooterTag and
// SingleTagItem, which override some of this.
export const tagChipStyles = defineStyles("TagChip", (theme: ThemeType) => ({
  tag: {
    padding: 5,
    paddingLeft: 6,
    paddingRight: 6,
    fontWeight: theme.typography.body1.fontWeight,
    backgroundColor: theme.palette.tag.background,
    border: theme.palette.tag.border,
    color: theme.palette.tag.text,
    borderRadius: 3,
    fontVariantNumeric: theme.typography.commentStyle.fontVariantNumeric,
    cursor: "pointer",
  },
  smallText: {
    fontSize: 12,
    paddingTop: 1,
    paddingBottom: 2,
    fontWeight: theme.typography.body1.fontWeight,
    marginBottom: 0,
  },
}), { stylePriority: -2 });
