'use client';

import React, { useState } from 'react';
import classNames from 'classnames';
import { truncate } from '@/lib/editor/ellipsize';

const DEFAULT_BIO_WORDCOUNT = 250;
const MAX_BIO_WORDCOUNT = 10000;

const ModerationUserBioColumn = ({
  user,
}: {
  user: SunshineUsersList;
}) => {
  const [bioWordcount, setBioWordcount] = useState(DEFAULT_BIO_WORDCOUNT);

  const truncatedHtml = truncate(user.htmlBio, bioWordcount, 'words');
  const bioNeedsTruncation = user.htmlBio && user.htmlBio.length > truncatedHtml.length;

  if (!user.htmlBio && !user.website) {
    return null;
  }

  return (
    <div className={classNames(
      "mt-2 flex min-w-0 flex-initial flex-col gap-2",
      // Keep a few lines of bio visible when the sections above are tall
      "min-h-[140px]",
    )}>
      <div className="tracking-[0.5px] text-grey-600 uppercase">Bio</div>
      {user.htmlBio && (
        <>
          <div
            className="min-h-0 overflow-auto text-[13px] leading-[1.6] text-grey-700 [&_a]:text-primary-main [&_img]:max-w-full"
            dangerouslySetInnerHTML={{ __html: truncatedHtml }}
            onClick={() => bioNeedsTruncation && setBioWordcount(MAX_BIO_WORDCOUNT)}
          />
          {bioNeedsTruncation && bioWordcount < MAX_BIO_WORDCOUNT && (
            <div
              className="mt-2 cursor-pointer text-[13px] text-primary-main hover:underline"
              onClick={() => setBioWordcount(MAX_BIO_WORDCOUNT)}
            >
              Show more
            </div>
          )}
        </>
      )}
      {user.website && (
        <a
          href={`https://${user.website}`}
          target="_blank"
          rel="noopener noreferrer"
          className="block text-[13px] text-primary-main"
        >
          {user.website}
        </a>
      )}
    </div>
  );
};

export default ModerationUserBioColumn;
