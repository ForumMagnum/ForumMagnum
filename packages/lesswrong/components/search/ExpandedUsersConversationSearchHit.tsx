import React from 'react';
import type { Hit } from 'react-instantsearch-core';
import { Snippet } from 'react-instantsearch-dom';
import classNames from 'classnames';
import {isFriendlyUI} from '../../themes/forumTheme.ts'
import FormatDate from "../common/FormatDate";
import UsersProfileImage from "../users/UsersProfileImage";
import ForumIcon from "../common/ForumIcon";
import SearchHighlight from "./SearchHighlight";

const SNIPPET_CLASSES = "mt-[5px] font-sans text-[14px] leading-[21px] wrap-anywhere text-grey-700";

const ExpandedUsersConversationSearchHit = ({hit, currentUser, onClose, onSelect, isModInbox = false, className}: {
  hit: Hit<any>;
  currentUser: UsersCurrent;
  onClose: () => void;
  onSelect: (userId: Hit<any>) => void;
  isModInbox?: boolean;
  className?: string;
}) => {
  const user = hit as SearchUser;

  return (
    <div className={classNames("mb-[18px] max-w-[600px] py-0.5", className)}>
      <div onClick={() => onSelect(user)} className="flex cursor-pointer gap-x-3.5 hover:opacity-80">
        {isFriendlyUI() && (
          <div className="flex-none">
            <UsersProfileImage user={user} size={36} />
          </div>
        )}
        <div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-[3px] text-[12px] text-grey-600">
            <span className="text-[18px] font-semibold text-grey-800"><SearchHighlight hit={hit} attribute="displayName">{user.displayName}</SearchHighlight></span>
            <FormatDate date={user.createdAt} />
            <span className="flex items-center gap-x-[3px]">
              <ForumIcon icon="Star" className="text-grey-500 [--icon-size:12px]" /> {user.karma}
            </span>
          </div>
          {(user.jobTitle || user.organization) && (
            <div className="mt-[3px] text-[12px] text-grey-600">
              {user.jobTitle} {user.organization ? `@ ${user.organization}` : ""}
            </div>
          )}
          <div className={SNIPPET_CLASSES}>
            <Snippet className={SNIPPET_CLASSES} attribute="bio" hit={user} tagName="mark" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExpandedUsersConversationSearchHit;


