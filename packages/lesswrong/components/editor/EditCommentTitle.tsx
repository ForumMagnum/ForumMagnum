import React from 'react';
import Input from '@/lib/vendor/@material-ui/core/src/Input';
import classNames from 'classnames';
import { defineStyles, useStyles } from '../hooks/useStyles';
import type { TypedFieldApi } from '@/components/tanstack-form-components/BaseAppForm';

const styles = defineStyles('EditCommentTitle', (theme: ThemeType) => ({
  root: {
    color: theme.typography.display3.color,
    fontWeight: theme.typography.display3.fontWeight,
    fontFamily: theme.typography.headerStyle.fontFamily,
    letterSpacing: theme.typography.display3.letterSpacing,
    lineHeight: theme.typography.display3.lineHeight,
    marginLeft: theme.typography.display3.marginLeft,
    width: "100%",
    resize: "none",
    textAlign: "left",
    marginTop: 0,
    borderBottom: theme.palette.border.normal,
    '&:focused': {
      borderBottom: theme.palette.border.normal
    },
    "& textarea": {
      overflowY: "hidden",
    },
    fontSize: "2rem",
  },
}));

export const EditCommentTitle = ({ field, placeholder }: {
  field: TypedFieldApi<string | null | undefined>;
  placeholder: string;
}) => {
  const classes = useStyles(styles);
  
  return <Input
    className={classNames(classes.root)}
    placeholder={placeholder}
    value={field.state.value ?? undefined}
    onChange={(event) => field.handleChange(event.target.value)}
    disableUnderline={true}
    multiline
  />
};
