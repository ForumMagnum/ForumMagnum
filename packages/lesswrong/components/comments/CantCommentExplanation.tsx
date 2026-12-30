import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { moderationEmail } from '@/lib/instanceSettings';

const CantCommentExplanation = ({reason}: {
  reason: string,
}) => {
  const { forumType } = useForumType();
  const email = moderationEmail.get(forumType)
  return (
    <div className="i18n-message author_has_banned_you px-0 py-[1em]">
      {reason}{" "}
      { email && <span>
        (Questions? Send an email to <a className="underline! hover:text-dim" href={`mailto:${email}`}>{email}</a>)
      </span> }
    </div>
  );
}

export default CantCommentExplanation;
