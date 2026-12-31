import React from 'react';
import { useDialog } from '../common/withDialog';
import { useCurrentUser } from '../common/withUser';
import { useMessages } from '../common/withMessages';
import ReportForm from "../sunshineDashboard/ReportForm";
import SingleColumnSection from "../common/SingleColumnSection";

const ReportUserButton = ({user}: {
  user: UsersProfile,
}) => {
  const { openDialog } = useDialog();
  const currentUser = useCurrentUser();
  const { flash } = useMessages()

  const reportUser = () => {
    if (!currentUser) return
    if (!user) return
  
    openDialog({
      name: "ReportForm",
      contents: ({onClose}) => <ReportForm
        onClose={onClose}
        reportedUserId={user._id}
        link={`/users/${user.slug}`}
        onSubmit={() => {
          flash({messageString: "Your report has been sent to the moderators"})
        }}
      />,
    })
  }
  if (currentUser && (currentUser._id !== user._id)) {
    return <SingleColumnSection className="mt-20 text-right">
      <button className="bg-transparent p-0 type-body2 type-comment text-primary-main hover:text-primary-dark" onClick={reportUser}>Report user</button>
    </SingleColumnSection>
  } else {
    return null;
  }
}

export default ReportUserButton;

