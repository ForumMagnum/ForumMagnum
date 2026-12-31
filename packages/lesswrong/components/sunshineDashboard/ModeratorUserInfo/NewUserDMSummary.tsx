import React from 'react';
import EmailIcon from '@/lib/vendor/@material-ui/icons/src/Email';
import LWTooltip from "../../common/LWTooltip";

export const NewUserDMSummary = ({user}: {
  user: SunshineUsersList,
}) => {
  if (!user.usersContactedBeforeReview?.length) return null
  
  return <div className="type-body2 text-grey-600">
    <LWTooltip title={'Number of users DMed'}>
      {user.usersContactedBeforeReview.length} <EmailIcon className="relative top-px size-[13px]"/>
    </LWTooltip>
  </div>
}

export default NewUserDMSummary;


