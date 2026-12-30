import React from 'react';
import type { ConnectedUserInfo } from "./CKPostEditor";
import keyBy from 'lodash/keyBy';
import classNames from 'classnames';
import CloudOff from "@/lib/vendor/@material-ui/icons/src/CloudOff";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import UsersName from "../users/UsersName";

const UsersMinimumInfoQuery = gql(`
  query PresenceList($documentId: String) {
    user(input: { selector: { documentId: $documentId } }) {
      result {
        ...UsersMinimumInfo
      }
    }
  }
`);

/**
 * UI for displaying who's currently connected, in the collaborative editor.
 * This is used inside fo EditorTopBar. If alwaysShownUserIds is provided, those
 * users will be shown even if they're not connected (but grayed out).
 */
const PresenceList = ({connectedUsers, alwaysShownUserIds}: {
  connectedUsers: ConnectedUserInfo[],
  alwaysShownUserIds?: string[],
}) => {
  const connectedUsersById = keyBy(connectedUsers, u=>u._id);
  const disconnectedUserIds: string[] = alwaysShownUserIds
    ? alwaysShownUserIds.filter(userId => !connectedUsersById[userId])
    : [];

  return <div>
    {connectedUsers.map(u => <PresenceListUser
      key={u._id}
      connected={true}
      userId={u._id}
      isLoggedOutUser={u.name==="Anonymous"}
    />)}
    {disconnectedUserIds.map(userId => <PresenceListUser
      key={userId}
      connected={false}
      userId={userId}
      isLoggedOutUser={false}
    />)}
  </div>
}

const PresenceListUser = ({userId, isLoggedOutUser, connected}: {
  userId: string,
  isLoggedOutUser: boolean,
  connected: boolean,
}) => {
  const { loading, data } = useQuery(UsersMinimumInfoQuery, {
    variables: { documentId: userId },
    skip: isLoggedOutUser,
  });
  const user = data?.user?.result;

  if (loading) {
    return <span/>
  }
  return <span className={classNames("mr-2 type-body2", !connected && "text-dim40")}>
    <div className={classNames(
      "mr-1 ml-[9px] size-[7px] rounded-full bg-secondary-light shadow-[0_0_5px_var(--lw-color-secondary-light),0_0_8px_var(--lw-color-secondary-light)]",
      connected ? "inline-block" : "hidden",
    )}>
    </div>
    <span className="relative top-0.5 mr-0.5 [&_svg]:text-[13px]">{!connected && <CloudOff/>}</span>
    {user && <UsersName user={user}/>}
    {isLoggedOutUser && <>Anonymous</>}
  </span>
}

export default PresenceList;


