import React from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import withErrorBoundary from '../common/withErrorBoundary';
import LinearProgress from '@/lib/vendor/@material-ui/core/src/LinearProgress';
import { Link } from '../../lib/reactRouterWrapper';
import { useUpdateCurrentUser } from '../hooks/useUpdateCurrentUser';
import { useCurrentUser } from '../common/withUser';
import { useDialog } from '../common/withDialog';
import { useMessages } from '../common/withMessages';
import LoginPopup from "../users/LoginPopup";
import LWTooltip from "../common/LWTooltip";
import PostsItem2MetaInfo from "../posts/PostsItem2MetaInfo";
import SeparatorBullet from "../common/SeparatorBullet";

const TagProgressBar = () => {
  const currentUser = useCurrentUser();
  const updateCurrentUser = useUpdateCurrentUser();
  const { openDialog } = useDialog();
  const { flash } = useMessages();

  const hideClickHandler = async () => {
    if (currentUser) {
      await updateCurrentUser({
        hideTaggingProgressBar: true
      })
      flash({
        messageString: "Hid tagging progress bar from the frontpage",
        type: "success",
        action: () => void updateCurrentUser({
          hideTaggingProgressBar: false
        })
      })
    } else {
      openDialog({
        name: "LoginPopup",
        contents: ({onClose}) => <LoginPopup onClose={onClose} />
      });
    }
  }

  const allPostsTooltip = `All tags and wiki pages from the LW Wiki import have been processed!`

  return <div className="bg-panel-default px-3 py-2.5 type-post text-[1.3rem] shadow-default">
    <div className="w-full">
      <div className="mb-1 flex items-center justify-between">
        <Link className="mr-auto grow basis-px" to={"/posts/ELN6FpRLoeLJPgx8z/importing-the-old-lw-wiki-help-wanted"}>
          LW 1.0 Wiki Import Progress
          </Link>
        <PostsItem2MetaInfo>
          <Link className="text-primary-main" to={"/posts/ELN6FpRLoeLJPgx8z/importing-the-old-lw-wiki-help-wanted"}>
            What's the Import?
            </Link>
          <SeparatorBullet />
          <Link className="text-primary-main" to={`/w/dashboard`}>
            Help Process Pages
          </Link>
        </PostsItem2MetaInfo>
        <LWTooltip title={<div>
          <div>View all completely untagged posts, sorted by karma</div>
          <div><em>(Click through to read posts, and then tag them)</em></div>
        </div>}>
        </LWTooltip>
      </div>
      {
        <LWTooltip className="block!" title={allPostsTooltip}>
          <LinearProgress
            classes={{ root: "mb-[5px]" }}
            variant="determinate"
            value={100}
          />
        </LWTooltip>
      }
      <div className="mt-2 flex justify-between font-sans text-[1rem] text-dim55">
        <div>
          <span className="text-primary-main"> All pages from the LW 1.0 Wiki have been processed!{" "} </span>
        </div>
        <LWTooltip title={"Hide this progress bar from the frontpage"}>
          <a
            onClick={hideClickHandler}
          >
            Hide
            </a>
        </LWTooltip>
      </div>
    </div>
  </div>
}

export default registerComponent("TagProgressBar", TagProgressBar, { hocs: [withErrorBoundary] });


