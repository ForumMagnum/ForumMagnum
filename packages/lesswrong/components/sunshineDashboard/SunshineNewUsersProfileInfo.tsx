import { userIsApproved } from "@/lib/collections/users/helpers";
import React, { useState } from 'react';
import { useCurrentUser } from '../common/withUser';
import { userIsAdminOrMod } from '../../lib/vulcan-users/permissions';
import DeferRender from '../common/DeferRender';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import SunshineNewUsersInfo from "./SunshineNewUsersInfo";
import SectionButton from "../common/SectionButton";

const SunshineUsersListQuery = gql(`
  query SunshineNewUsersProfileInfo($documentId: String) {
    user(input: { selector: { documentId: $documentId } }) {
      result {
        ...SunshineUsersList
      }
    }
  }
`);

const ROOT_CLASSES = "border border-grey-alpha/10 bg-grey-50 p-3";

const SunshineNewUsersProfileInfo = ({userId, startExpanded = false}: {userId: string, startExpanded?: boolean}) => {
  const currentUser = useCurrentUser()
  if (!currentUser || !userIsAdminOrMod(currentUser)) {
    return null
  }
  
  return <SunshineNewUsersProfileInfoInner userId={userId} startExpanded={startExpanded}/>
}

const SunshineNewUsersProfileInfoInner = ({userId, startExpanded = false}: {userId: string, startExpanded?: boolean}) => {
  const [expanded, setExpanded] = useState(startExpanded);
  const currentUser = useCurrentUser()

  const { refetch, data } = useQuery(SunshineUsersListQuery, {
    variables: { documentId: userId },
  });
  const user = data?.user?.result;
  if (!user) return null
  if (!currentUser) return null;

  if (userIsApproved(user) && !expanded) {
    return <div className={ROOT_CLASSES} onClick={() => setExpanded(true)}>
      <SectionButton>Expand Moderation Tools</SectionButton>
    </div>
  }
  
  return <div className={ROOT_CLASSES}>
    <DeferRender ssr={false}>
      <SunshineNewUsersInfo user={user} currentUser={currentUser} refetch={refetch}/>
    </DeferRender>
  </div>
}

export default SunshineNewUsersProfileInfo;

