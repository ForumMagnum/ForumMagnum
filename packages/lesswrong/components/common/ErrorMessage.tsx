import React from 'react';
import { Typography } from "./Typography";

const ErrorMessage = ({message}: {
  message: string,
}) => {
  return <Typography
    className="text-center text-error-main"
    variant="body1"
  >
    {/** TODO: seems good to make this section more user friendly.
     * At present it outputs raw error messages like 'app.operation_not_allowed'.
     * FormattedMessage seems like a valuable part of that, but so far I 
     * havent found a way to retrieve the error's `value` property, which
    * FormattedMessage relies on. */}
    {message.startsWith("Error:")
      ? message
      : `Error: ${message}`
    }
  </Typography>
}

export default ErrorMessage;


