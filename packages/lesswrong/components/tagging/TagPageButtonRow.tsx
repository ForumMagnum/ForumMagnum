import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { useDialog } from '../common/withDialog';
import { subscriptionTypes } from '../../lib/collections/subscriptions/helpers'
import { useCurrentUser } from '../common/withUser';
import { Link } from '../../lib/reactRouterWrapper';
import HistoryIcon from '@/lib/vendor/@material-ui/icons/src/History';
import EditOutlinedIcon from '@/lib/vendor/@material-ui/icons/src/EditOutlined';
import LockIcon from '@/lib/vendor/@material-ui/icons/src/Lock';
import { userHasNewTagSubscriptions } from '../../lib/betas';
import classNames from 'classnames';
import { useTagBySlug } from './useTag';
import { tagGetHistoryUrl, getTagMinimumKarmaPermissions, tagUserHasSufficientKarma, isTagAllowedType3Audio } from '../../lib/collections/tags/helpers';
import type { TagLens } from '@/lib/arbital/useTagLenses';
import { AnalyticsContext, useTracking } from '@/lib/analyticsEvents';
import LoginPopup from "../users/LoginPopup";
import NewLensDialog from "./lenses/NewLensDialog";
import LWTooltip from "../common/LWTooltip";
import NotifyMeButton from "../notifications/NotifyMeButton";
import TagDiscussionButton from "./TagDiscussionButton";
import { ContentItemBody } from "../contents/ContentItemBody";
import ForumIcon from "../common/ForumIcon";
import { TagOrLensLikeButton } from "./lenses/LensTab";
import { TagPageActionsMenuButton } from "./TagPageActionsMenu";

const LOCK_ICON_CLASSES = "flex items-center hover:opacity-100 [&_svg]:text-grey-600!";

/**
 * Returns whether the current user can edit the tag, and if not, why not.
 * 
 * IMPORTANT: this does not return false if the user is logged out.  You need to check that separately.
 */
export function useTagEditingRestricted(tag: TagPageWithRevisionFragment | TagPageFragment | null, alreadyEditing: boolean, currentUser: UsersCurrent | null) {
  const { forumType } = useForumType();
  if (!tag) return { canEdit: false, noEditNotAuthor: false, noEditKarmaTooLow: false };

  const restricted = tag.canEditUserIds && tag.canEditUserIds.length > 0;
  const noEditNotAuthor = restricted && (!currentUser || (!currentUser.isAdmin && !tag.canEditUserIds?.includes(currentUser._id)));
  const noEditKarmaTooLow = !restricted && currentUser && !tagUserHasSufficientKarma(currentUser, "edit", forumType);
  const canEdit = !alreadyEditing && !noEditKarmaTooLow && !noEditNotAuthor;

  return { canEdit, noEditNotAuthor, noEditKarmaTooLow };
}
const TagPageButtonRow = ({tag, selectedLens, editing, setEditing, hideLabels = false, className, refetchTag, updateSelectedLens, toggleEmbeddedPlayer, showEmbeddedPlayer}: {
  tag: TagPageWithRevisionFragment | TagPageFragment | TagPageWithArbitalContentFragment;
  selectedLens?: TagLens;
  editing: boolean;
  setEditing: (editing: boolean) => void;
  hideLabels?: boolean;
  className?: string;
  refetchTag?: () => Promise<AnyBecauseHard>;
  updateSelectedLens?: (lensId: string) => void;
  toggleEmbeddedPlayer?: () => void;
  showEmbeddedPlayer?: boolean;
}) => {
  const { forumType } = useForumType();
  const { openDialog } = useDialog();
  const currentUser = useCurrentUser();
  const { tag: beginnersGuideContentTag } = useTagBySlug("tag-cta-popup", "TagFragment");

  const { captureEvent } = useTracking();

  const numFlags = tag.tagFlagsIds?.length

  function handleNewLensClick() {
    captureEvent('tagPageButtonRowNewLensClick');
    if (!currentUser) {
      openDialog({
        name: "LoginPopup",
        contents: ({onClose}) => <LoginPopup onClose={onClose} />
      });
      return;
    }

    if (!refetchTag || !updateSelectedLens) return;
    openDialog({
      name: "NewLensDialog",
      contents: ({onClose}) => <NewLensDialog
        onClose={onClose}
        tag={tag}
        refetchTag={refetchTag}
        updateSelectedLens={updateSelectedLens}
      />
    });
  }

  function handleEditClick(e: React.MouseEvent<HTMLAnchorElement>) {
    captureEvent('tagPageButtonRowEditClick');
    if (currentUser) {
      setEditing(true)
    } else {
      openDialog({
        name: "LoginPopup",
        contents: ({onClose}) => <LoginPopup onClose={onClose} />
      });
      e.preventDefault();
    }
  }

  const { canEdit, noEditNotAuthor, noEditKarmaTooLow } = useTagEditingRestricted(tag, editing, currentUser);
  
  const undeletedLensCount = 'lenses' in tag ? tag.lenses.filter(lens => !lens.deleted).length : 0;
  const canCreateLens = !editing
    && canEdit
    && (!!refetchTag && !!updateSelectedLens)
    && (undeletedLensCount < 5);

  const editTooltipHasContent = noEditNotAuthor || noEditKarmaTooLow || beginnersGuideContentTag
  const editTooltip = editTooltipHasContent && <>
    {noEditNotAuthor && <>
      <div>
      This article can only be edited by the authors, please comment in the discussion to suggest changes
    </div>
    <br />
    </>}
    {noEditKarmaTooLow && <>
      <div>
      You must have at least {getTagMinimumKarmaPermissions(forumType).edit} karma to edit this topic
    </div>
    <br />
    </>}

    <ContentItemBody
      dangerouslySetInnerHTML={{ __html: beginnersGuideContentTag?.description?.html || "" }}
      description={`tag ${tag?.name}`}
    />
  </>;

  // Audio toggle element
  const audioToggle = isTagAllowedType3Audio(tag, forumType) && toggleEmbeddedPlayer && (
    <LWTooltip title={'Listen to this page'} className="h-5 self-center text-grey-600">
      <a href="#" onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleEmbeddedPlayer();
      }}>
        <ForumIcon 
          icon="VolumeUp" 
          className={classNames(
            "-mr-[3px] size-[26px]! -translate-y-[3px] p-[3px]",
            showEmbeddedPlayer && "rounded-sm bg-grey-alpha/8",
          )}
        />
        <span className="max-md:hidden">
          {!hideLabels && "Listen"}
        </span>
      </a>
    </LWTooltip>
  );

  return <AnalyticsContext pageSectionContext="tagPageButtonRow">
    <div className={classNames(
      "flex flex-wrap gap-x-4 type-body2 text-grey-700 print:hidden [&_svg]:size-5 [&_svg]:cursor-pointer [&_svg]:text-grey-700",
      // JP it's fine, stop adjusting single pixels
      "[&_svg]:mb-px",
      className,
    )}>
      {audioToggle}
      {!editing && <LWTooltip
        className="flex! items-center"
        title={editTooltip}
      >
        {canEdit ? (<a className="flex items-center" onClick={handleEditClick}>
          <EditOutlinedIcon />
          <span className="max-md:hidden">
            {!hideLabels && "Edit"}
          </span>
        </a>) : (<a className={LOCK_ICON_CLASSES} onClick={() => {}}><LockIcon className={LOCK_ICON_CLASSES}/>
          <span className="max-md:hidden">
            {!hideLabels && "Edit"}
          </span>
        </a>)}
      </LWTooltip>}
      <Link
        className="flex items-center"
        to={tagGetHistoryUrl(tag)}
      >
        <HistoryIcon /><span className="max-md:hidden">
          {!hideLabels && "History"}
        </span>
      </Link>
      {!userHasNewTagSubscriptions(currentUser) && !tag.wikiOnly && !editing && <LWTooltip title="Get notifications when posts are added to this tag." className="-mr-[5px] -ml-0.5 flex! [&_.MuiListItemIcon-root]:mr-0!">
        <NotifyMeButton
          document={tag}
          showIcon
          hideLabel={hideLabels}
          hideLabelOnMobile
          subscribeMessage="Subscribe"
          unsubscribeMessage="Unsubscribe"
          subscriptionType={subscriptionTypes.newTagPosts}
        />
      </LWTooltip>}
      <div className="flex items-center"><TagDiscussionButton tag={tag} hideLabel={hideLabels} hideLabelOnMobile hideParens /></div>
      {selectedLens && <div className="text-[12px]">
        <TagOrLensLikeButton lens={selectedLens} isSelected={true} stylingVariant="buttonRow" />
      </div>}
      {!userHasNewTagSubscriptions(currentUser) && !hideLabels && <LWTooltip
        className="ml-auto text-grey-700 italic max-md:hidden"
        title={editTooltip}
      >
        <a onClick={handleEditClick}>
          Help improve this page {!!numFlags && <>({numFlags} flag{numFlags > 1 ? "s" : ""})</>}
        </a>
      </LWTooltip>}
      
      <TagPageActionsMenuButton
        tagOrLens={selectedLens}
        createLens={canCreateLens ? handleNewLensClick : null}
        handleEditClick={!editing && canEdit ? handleEditClick : null}
      />
    </div>
  </AnalyticsContext>
}

export default TagPageButtonRow


