import React from 'react';
import { useCurrentUser } from '../common/withUser';
import { userGetAnalyticsUrl } from '../../lib/collections/users/helpers';
import PermanentRedirect from "../common/PermanentRedirect";
import CenteredLoginForm from "../users/CenteredLoginForm";

const MyAnalyticsPage = () => {
  const currentUser = useCurrentUser();

  if (!currentUser) {
    return <CenteredLoginForm />;
  }

  return <PermanentRedirect status={302} url={userGetAnalyticsUrl(currentUser)}/>
}

export default MyAnalyticsPage;


