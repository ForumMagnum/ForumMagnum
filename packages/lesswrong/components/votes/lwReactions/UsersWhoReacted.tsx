import React from 'react';
import type { UserReactInfo } from '../../../lib/voting/namesAttachedReactions';
import classNames from 'classnames';
import LWTooltip from "../../common/LWTooltip";

const UsersWhoReacted = ({reactions, wrap=false, showTooltip=true}: {
  reactions: UserReactInfo[],
  wrap?: boolean,
  showTooltip?: boolean,
}) => {
  if (reactions.length === 0) return null;

  const usersWhoProReacted = reactions.filter(r=>r.reactType!=="disagreed")
  const usersWhoAntiReacted = reactions.filter(r=>r.reactType==="disagreed")

  const tooltip = <div>
    <p>Users Who Reacted:</p>
    <ul>{usersWhoProReacted.map(r => <li key={r.userId}>{r.displayName}</li>)}</ul>
    {usersWhoAntiReacted.length > 0 && <>
      <p>Users Who Anti-reacted:</p>
      <ul>{usersWhoAntiReacted.map(r => <li key={r.userId}>{r.displayName}</li>)}</ul>
    </>}
  </div>

  const component = <div className="flex max-w-[205px] text-grey-600">
    <div className={classNames("text-[12px]", wrap && "overflow-hidden text-ellipsis [white-space:unset]")}>
      {usersWhoProReacted.length > 0 && <>
        {usersWhoProReacted.map((userReactInfo,i) =>
          <span key={userReactInfo.userId}>
            {(i>0) && ", "}
            {userReactInfo.displayName}
          </span>
        )}
      </>}
      {usersWhoProReacted.length > 0 && usersWhoAntiReacted.length > 0 && ", "}
      {usersWhoAntiReacted.length > 0 && <>
        {usersWhoAntiReacted.map((userReactInfo,i) =>
          <span key={userReactInfo.userId} className="text-error-main opacity-60">
            {(i>0) && ", "}
            {userReactInfo.displayName}
          </span>
        )}
      </>}
    </div>
  </div>

  if (showTooltip) {
    return <LWTooltip title={tooltip}>
      {component}
    </LWTooltip>
  } else {
    return component
  }
}

export default UsersWhoReacted;


