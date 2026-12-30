import React from "react";
import type { UsePostsItem } from "./usePostsItem";
import ArchiveIcon from "@/lib/vendor/@material-ui/icons/src/Archive";
import UnarchiveIcon from "@/lib/vendor/@material-ui/icons/src/Unarchive";
import CloseIcon from "@/lib/vendor/@material-ui/icons/src/Close";
import { useCurrentUser } from "../common/withUser";
import LWTooltip from "../common/LWTooltip";
import PostActionsButton from "../dropdowns/posts/PostActionsButton";

const dismissRecommendationTooltip = "Don't remind me to finish reading this sequence unless I visit it again";
const archiveDraftTooltip = "Archive this draft (hide from list)";
const restoreDraftTooltip = "Restore this draft (include in your main draft list)";

type PostsItemTrailingButtonsProps = Pick<
  UsePostsItem,
  "post" |
  "showTrailingButtons" |
  "showMostValuableCheckbox" |
  "showDismissButton" |
  "showArchiveButton" |
  "resumeReading" |
  "onDismiss" |
  "onArchive"
>;

export const DismissButton = ({ onDismiss }: {
  onDismiss: () => void
}) => {
  return <LWTooltip title={dismissRecommendationTooltip} placement="right">
    <CloseIcon className="cursor-pointer" onClick={onDismiss} />
  </LWTooltip>
};

const PostsItemTrailingButtons = ({
  post,
  showTrailingButtons,
  showMostValuableCheckbox,
  showDismissButton,
  showArchiveButton,
  resumeReading,
  onDismiss,
  onArchive,
}: PostsItemTrailingButtonsProps) => {
  const currentUser = useCurrentUser()
  if (!showTrailingButtons || showMostValuableCheckbox) {
    return null;
  }
  return (
    <>
      <div className="PostsItemTrailingButtons-actions absolute top-0 -right-6 flex h-full w-[18px] items-center justify-center opacity-0 max-md:hidden">
        {showDismissButton && <DismissButton {...{showDismissButton, onDismiss}} />}
        {!resumeReading && currentUser && <PostActionsButton post={post} vertical autoPlace />}
      </div>
      {showArchiveButton && <div className="PostsItemTrailingButtons-archiveButton absolute top-px -right-[54px] flex h-full w-[18px] cursor-pointer items-center justify-center opacity-0 max-md:hidden">
        { post.deletedDraft ?
            <LWTooltip title={restoreDraftTooltip} placement="right">
              <UnarchiveIcon onClick={onArchive} />
            </LWTooltip> :
            <LWTooltip title={archiveDraftTooltip} placement="right">
              <ArchiveIcon onClick={onArchive} />
            </LWTooltip>
        }
      </div>}
    </>
  );
}

export default PostsItemTrailingButtons;
