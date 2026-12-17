import React from 'react';
import Input from '@/lib/vendor/@material-ui/core/src/Input';
import InputAdornment from '@/lib/vendor/@material-ui/core/src/InputAdornment';
import PersonAddIcon from '@/lib/vendor/@material-ui/icons/src/PersonAdd';
import type { InputBaseComponentProps } from '@/lib/vendor/@material-ui/core/src/InputBase/InputBase';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles("UsersSearchInput", (theme: ThemeType) => ({
  input: {
    // this needs to be here because of Bootstrap. I am sorry :(
    padding: "6px 0 7px",
    fontSize: "13px"
  }
}))

export type UsersSearchInputStyles = typeof styles;

const UsersSearchInput = ({inputProps, disableUnderline}: {
  inputProps: InputBaseComponentProps;
  disableUnderline?: boolean;
}) => {
  const classes = useStyles(styles);

  return <Input
    disableUnderline={disableUnderline}
    inputProps={inputProps}
    className={classes.input}
    startAdornment={
      <InputAdornment position="start">
        <PersonAddIcon/>
      </InputAdornment>
    }
  />
};

export default UsersSearchInput;



