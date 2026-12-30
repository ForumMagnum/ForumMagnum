import React from 'react';
import classNames from 'classnames';
import FollowUserButton from "../users/FollowUserButton";
import UserMetaInfo from "../users/UserMetaInfo";
import { Link } from '../../lib/reactRouterWrapper';
import { userGetProfileUrl } from '../../lib/collections/users/helpers';
import FeedContentBody from "./FeedContentBody";

const UltraFeedUserCard = ({ user }: {
  user: UsersMinimumInfo;
}) => {
  if (!user?._id) {
    return <div className="flex w-full flex-col rounded-[8px] bg-panel-default type-post text-[14px] leading-[19.5px] font-[450] text-primary">User not found</div>;
  }

  const { htmlBioExcerpt, displayName } = user;
  const profileUrl = userGetProfileUrl(user);

  return (
    <div className="flex max-h-[600px] w-[400px] flex-col overflow-hidden rounded-[8px] bg-panel-default type-post text-[14px] leading-[19.5px] font-[450] text-primary shadow-lw-tag-hover-over">
      <div className="px-5 pt-4 pb-5">
        <div className={classNames(
          "mb-1 flex min-h-[45px] w-full items-center justify-between gap-4",
          // Normal wrap order for hover card
          "flex-wrap",
        )}>
          <Link
            to={userGetProfileUrl(user)}
            className={classNames(
              "relative top-[0.08em] min-w-0 flex-[1_0_200px] cursor-pointer text-[2.2rem] leading-[1.2] font-normal wrap-anywhere text-inherit no-underline hover:opacity-80",
              // Compensate for descender space (adjust as needed)
              "top-[0.08em]",
            )}
          >
            {displayName}
          </Link>
          <div className="shrink-0">
            <FollowUserButton user={user} styleVariant="ultraFeed" />
          </div>
        </div>
        <div className="flex flex-row items-center justify-between text-[1.1rem] text-grey-600 [&_.UserMetaInfo-info]:mr-4">
          <UserMetaInfo user={user} />
        </div>
        {htmlBioExcerpt && (
          <FeedContentBody
            html={htmlBioExcerpt}
            initialWordCount={250}
            maxWordCount={1000}
            continueReadingUrl={profileUrl}
            className="mt-3 leading-[1.3rem]"
          />
        )}
      </div>
    </div>
  );
};

export default UltraFeedUserCard;
