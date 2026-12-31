import React from 'react';
import classNames from 'classnames';
import Input from '@/lib/vendor/@material-ui/core/src/Input';
import InputAdornment from '@/lib/vendor/@material-ui/core/src/InputAdornment';
import PersonAddIcon from '@/lib/vendor/@material-ui/icons/src/PersonAdd';
import type { InputBaseComponentProps } from '@/lib/vendor/@material-ui/core/src/InputBase/InputBase';

const UsersSearchInput = ({inputProps, disableUnderline}: {
  inputProps: InputBaseComponentProps;
  disableUnderline?: boolean;
}) => {
  return <Input
    disableUnderline={disableUnderline}
    inputProps={inputProps}
    className={classNames(
      "UsersSearchInput-input",
      // this needs to be here because of Bootstrap. I am sorry :(
      "px-0 pt-1.5 pb-[7px] text-[13px]",
    )}
    startAdornment={
      <InputAdornment position="start">
        <PersonAddIcon/>
      </InputAdornment>
    }
  />
};

export default UsersSearchInput;


