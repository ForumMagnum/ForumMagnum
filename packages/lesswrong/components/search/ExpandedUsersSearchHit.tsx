import { userGetProfileUrl } from '../../lib/collections/users/helpers';
import React from 'react';
import type { Hit } from 'react-instantsearch-core';
import FormatDate from "../common/FormatDate";
import ForumIcon from "../common/ForumIcon";
import SearchResultRow from "./SearchResultRow";
import SearchHighlight, { SearchSnippet } from "./SearchHighlight";

const SNIPPET_CLASSES = "mt-[5px] font-sans text-[14px] leading-[21px] wrap-anywhere text-grey-700";

const ExpandedUsersSearchHit = ({hit, icon, compact}: {
  hit: Hit<any>,
  icon?: React.ReactNode,
  compact?: boolean,
}) => {
  const user = hit as SearchUser;

  return <SearchResultRow href={userGetProfileUrl(user)} label={user.displayName} icon={icon} compact={compact} className="max-w-[600px] py-0.5 pr-11">
    <div className="flex gap-x-3.5">
      <div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-[3px] font-sans text-[13px] text-grey-600">
          <span className="text-[16px] font-semibold text-grey-800">
            <SearchHighlight hit={hit} attribute="displayName">{user.displayName}</SearchHighlight>
          </span>
          <FormatDate date={user.createdAt} />
          <span className="flex items-center gap-x-[3px]">
            <ForumIcon icon="Star" className="text-grey-500 [--icon-size:12px]" /> {user.karma}
          </span>
        </div>
        {(user.jobTitle || user.organization) && <div className="mt-[3px] font-sans text-[13px] text-grey-600">
          {user.jobTitle} {user.organization ? `@ ${user.organization}` : ''}
        </div>}
        <div className={SNIPPET_CLASSES}>
          <SearchSnippet className={SNIPPET_CLASSES} attribute="bio" hit={hit} />
        </div>
      </div>
    </div>
  </SearchResultRow>
}

export default ExpandedUsersSearchHit


