import React from 'react';
import { useQuery } from "@/lib/crud/useQuery";
import { Chip, type ChipStyles } from '@/components/widgets/Chip';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { UsersProfileQuery } from '../form-components/SingleUsersItem';
import { TagBasicInfoQuery } from '../form-components/SingleTagItem';
import { getClassName } from '@/lib/jssStyles';
import type { styles as muiInputStyles } from '@/lib/vendor/@material-ui/core/src/Input/Input';
import type { styles as muiInputAdornmentStyles } from '@/lib/vendor/@material-ui/core/src/InputAdornment/InputAdornment';

const styles = defineStyles("SearchFilterPills", (theme: ThemeType) => ({
  pills: {
    display: "flex",
    flexWrap: "wrap",
    gap: 6,
    minWidth: 0,
    maxWidth: "100%",
  },
  pill: {
    maxWidth: "100%",
    height: "auto",
    minHeight: 32,
    margin: 0,
    borderRadius: 4,
    backgroundColor: theme.palette.greyAlpha(0.06),
    "@media (pointer: coarse)": {minHeight: 40},
    "&:focus-visible": {outline: `2px solid ${theme.palette.primary.main}`, outlineOffset: 2},
    [`& .${getClassName<ChipStyles>("Chip", "label")}`]: {whiteSpace: "normal", overflowWrap: "anywhere", paddingTop: 3, paddingBottom: 3},
  },
}), { stylePriority: 1 });

/** A chosen author or wikitag, removable with its ✕. */
function SearchFilterPill({label, onRemove}: {label: string, onRemove: () => void}) {
  const classes = useStyles(styles);
  return <Chip className={classes.pill} label={label} onDelete={onRemove} />;
}

export function SearchAuthorPill({userId, onRemove}: {userId: string, onRemove: (userId: string) => void}) {
  const {data} = useQuery(UsersProfileQuery, {variables: {documentId: userId}});
  const user = data?.user?.result;
  return user ? <SearchFilterPill label={user.displayName} onRemove={() => onRemove(userId)} /> : null;
}

export function SearchWikitagPill({tagId, onRemove}: {tagId: string, onRemove: (tagId: string) => void}) {
  const {data} = useQuery(TagBasicInfoQuery, {variables: {documentId: tagId}});
  const tag = data?.tag?.result;
  return tag ? <SearchFilterPill label={tag.name} onRemove={() => onRemove(tagId)} /> : null;
}

/** The field an author or wikitag is picked in, under the pills already chosen. */
export const searchPickerFieldStyles = defineStyles("SearchPickerField", (theme: ThemeType) => ({
  field: {
    minWidth: 0,
    width: "100%",
    boxSizing: "border-box",
    minHeight: 40,
    padding: "0 12px",
    borderRadius: 3,
    backgroundColor: theme.palette.greyAlpha(0.05),
    [`& .${getClassName<typeof muiInputStyles>("MuiInput", "root")}`]: {width: "100%", minHeight: 40, padding: 0, border: "none", background: "transparent", fontSize: 14},
    // Beats SearchAutoComplete's own input style, which comes later.
    "& input, & .react-autosuggest__input": {
      fontWeight: theme.typography.body2.fontWeight,
      lineHeight: theme.typography.body2.lineHeight,
      fontFamily: theme.typography.body2.fontFamily,
      width: "100%",
      minWidth: 0,
      height: 40,
      boxSizing: "border-box",
      padding: 0,
      border: "none",
      outline: "none",
      background: "transparent",
      color: theme.palette.text.normal,
      fontSize: 14,
      "&::placeholder": {color: theme.palette.text.dim, opacity: 1},
      "@media (pointer: coarse)": {fontSize: 16},
    },
    [`& .${getClassName<typeof muiInputAdornmentStyles>("MuiInputAdornment", "root")}`]: {
      marginRight: 8,
      color: theme.palette.text.dim,
      "& svg": {width: 18, height: 18},
    },
    "& .react-autosuggest__suggestions-list": {
      margin: "6px -12px 0",
      padding: 4,
      borderRadius: 8,
      backgroundColor: theme.palette.background.paper,
      boxShadow: `0 2px 8px ${theme.palette.boxShadowColor(0.08)}`,
    },
    "& .react-autosuggest__suggestion": {
      padding: 8,
      minHeight: 40,
      boxSizing: "border-box",
      borderRadius: 4,
      cursor: "pointer",
      "&:hover": {backgroundColor: theme.palette.greyAlpha(0.05)},
    },
  },
}), { stylePriority: -1 });

export function SearchFilterPills({label, children}: {label: string, children: React.ReactNode}) {
  const classes = useStyles(styles);
  return <div className={classes.pills} role="group" aria-label={label}>{children}</div>;
}
