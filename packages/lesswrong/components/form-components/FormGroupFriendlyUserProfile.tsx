import React from "react";
import type { FormGroupLayoutProps } from "./FormGroupLayout";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';
import { getClassName } from '@/lib/jssStyles';
import type { styles as muiFormControlStyles } from '@/lib/vendor/@material-ui/core/src/FormControl/FormControl';

const GAP = 12;

const styles = defineStyles("FormGroupFriendlyUserProfile", (theme: ThemeType) => ({
  root: {
    display: "flex",
    flexWrap: "wrap",
    gap: `${GAP}px`,
    rowGap: "0px",
    marginBottom: 32,
    [`& .${getClassName<typeof muiFormControlStyles>("MuiFormControl", "root")}`]: {
      width: "100%",
      "& > *": {
        width: "100%",
      },
    },
    "& > *": {
      flexBasis: "100%",
    },
    [breakpoints.up("sm")]: {
      "& > .form-component-FormComponentFriendlyTextInput": {
        flexBasis: `calc(50% - ${GAP / 2}px)`,
      },
    },
  },
  label: {
    color: theme.palette.grey[1000],
    fontFamily: theme.palette.fonts.sansSerifStack,
    fontSize: 18,
    fontWeight: 600,
  },
}));

const FormGroupFriendlyUserProfile = ({label, children}: Pick<FormGroupLayoutProps, "label" | "children">) => {
  const classes = useStyles(styles);

  return (
    <div className={classes.root}>
      {label && label !== "default" &&
        <div className={classes.label}>{label}</div>
      }
      {children}
    </div>
  );
}

export default FormGroupFriendlyUserProfile;


