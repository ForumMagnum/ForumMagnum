import React from 'react';
import classNames from 'classnames';
import UserNameDeleted from "../../users/UserNameDeleted";
import UsersName from "../../users/UsersName";
import UsersNameWithModal from "../../ultraFeed/UsersNameWithModal";
import ForumIcon from "../../common/ForumIcon";
import type { Placement as PopperPlacementType } from "popper.js";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const PROFILE_IMAGE_SIZE = 20;

const styles = defineStyles("CommentUserName", () => ({
  author: {
    fontWeight: 600,
  },
}), {stylePriority: 100});

export type CommentUserNameStyles = typeof styles;

const CommentUserName = ({
  comment,
  simple = false,
  className,
  useUltraFeedModal = false,
  tooltipPlacement,
}: {
  comment: CommentsList,
  simple?: boolean,
  className?: string,
  useUltraFeedModal?: boolean,
  tooltipPlacement?: PopperPlacementType,
}) => {
  const classes = useStyles(styles);
  const author = comment.user;

  const UserNameComponent = useUltraFeedModal ? UsersNameWithModal : UsersName;

  if (comment.deleted) {
    return <span className={className}>[comment deleted]</span>
  } else if (comment.hideAuthor || !author || author.deleted) {
    return <span className={className}>
      <UserNameDeleted userShownToAdmins={author} />
    </span>
  } else if (comment.answer) {
    return (
      <span className={classNames(
        "type-body2 font-serif font-semibold [&_a]:bg-none [&_a]:text-shadow-none",
        className,
      )}>
        Answer by <UserNameComponent 
          user={author} 
          simple={simple}
          tooltipPlacement={tooltipPlacement}
        />
      </span>
    );
  }

  if (comment.llmRunId) {
    return (
      <span className={classNames(
        classes.author,
        "inline-flex items-center gap-1 type-body2 font-[family-name:'cronos-pro',serif] [font-variant:small-caps]",
        className,
      )}>
        <ForumIcon icon="Sparkles" className="shrink-0 [--icon-size:1em]" />
        <UserNameComponent
          user={author}
          simple={simple}
          tooltipPlacement={tooltipPlacement ?? "bottom-start"}
        />
      </span>
    );
  }

  return (
    <UserNameComponent
      user={author}
      simple={simple}
      className={classNames(className, "type-body2", classes.author)}
      tooltipPlacement={tooltipPlacement ?? "bottom-start"}
    />
  );
}

export default CommentUserName;


