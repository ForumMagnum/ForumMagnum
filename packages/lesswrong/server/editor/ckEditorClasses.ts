import classNames from 'classnames';
import { getClassName } from '@/lib/jssStyles';
import type { CommentUserNameStyles } from '@/components/comments/CommentsItem/CommentUserName';
import type { ContentStylesDefinition } from '@/components/common/ContentStylesValues';
import type { UsersMenuStyles } from '@/components/users/UsersMenu';
import type { UsersNameDisplayStyles } from '@/components/users/UsersNameDisplay';
import type { styles as muiButtonStyles } from '@/lib/vendor/@material-ui/core/src/Button/Button';
import type { styles as muiButtonBaseStyles } from '@/lib/vendor/@material-ui/core/src/ButtonBase/ButtonBase';

const dialogueBody = getClassName<ContentStylesDefinition>("ContentStyles", "debateResponseBody");
const dialogueAuthor = classNames(
  getClassName<CommentUserNameStyles>("CommentUserName", "author"),
  getClassName<UsersNameDisplayStyles>("UsersNameDisplay", "noColor"),
);

// CKEditor builds separately and can't import React component types. Codegen
// gives its plugins the same class names we use when rendering saved HTML.
export const ckEditorClasses = {
  dialogueMessage: classNames("dialogue-message", dialogueBody),
  dialogueInput: classNames("dialogue-message-input", dialogueBody),
  dialogueHeader: classNames("dialogue-message-header", dialogueAuthor),
  dialogueInputHeader: classNames("dialogue-message-input-header", dialogueAuthor),
  dialogueButton: classNames(
    "CommentsNewForm-formButton", // Legacy markup. CommentsNewForm no longer defines this rule.
    getClassName<typeof muiButtonStyles>("MuiButton", "root"),
    getClassName<typeof muiButtonBaseStyles>("MuiButtonBase", "root"),
  ),
  userButtonContents: getClassName<UsersMenuStyles>("UsersMenu", "userButtonContents"),
};
