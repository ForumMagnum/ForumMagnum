import React from 'react';
import MetaInfo from "../../common/MetaInfo";
import FormatDate from "../../common/FormatDate";

export const UserReviewMetadata = ({user}: {
  user: SunshineUsersList
}) => {
  return <div className="py-2">
    <MetaInfo>
      {user.email}
    </MetaInfo>
    <MetaInfo>
      <FormatDate date={user.createdAt}/>
    </MetaInfo>
    <MetaInfo>
      { user.karma || 0 } karma
    </MetaInfo>
  </div>
}

export default UserReviewMetadata


