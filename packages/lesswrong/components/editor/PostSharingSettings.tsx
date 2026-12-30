import classNames from 'classnames';
import { useForumType } from '@/components/hooks/useForumType';
import React, {FC, useCallback, useState} from 'react';
import { useDialog } from '../common/withDialog';
import { useMessages } from '../common/withMessages';
import { userCanUseSharing } from '../../lib/betas';
import { useCurrentUser } from '../common/withUser';
import { SharingSettings, defaultSharingSettings } from '../../lib/collections/posts/collabEditingPermissions';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import Select from '@/lib/vendor/@material-ui/core/src/Select';
import { CopyToClipboard } from 'react-copy-to-clipboard';
import PersonAddIcon from '@/lib/vendor/@material-ui/icons/src/PersonAdd';
import { moderationEmail } from '@/lib/instanceSettings';
import { EditablePost, PostSubmitMeta, postGetAbsoluteEditUrl } from '../../lib/collections/posts/helpers';
import { TypedFieldApi } from '@/components/tanstack-form-components/BaseAppForm';
import LWTooltip from "../common/LWTooltip";
import EAButton from "../ea-forum/EAButton";
import { EditableUsersList } from "./EditableUsersList";
import LWDialog from "../common/LWDialog";
import { MenuItem } from "../common/Menus";

const PostSharingIcon: FC<{
  className?: string,
  onClick?: () => void,
}> = (props) => {
  return <PersonAddIcon {...props} />;
}

const noSharePermissionTooltip = "You need to be logged in to share";

interface PostSharingSettingsProps {
  field: TypedFieldApi<SharingSettings, EditablePost, PostSubmitMeta>;
  post: EditablePost;
  formType: "new" | "edit";
  editorType?: string;
  iconOnly?: boolean;
}

export const PostSharingSettings = ({ field, post, formType, editorType, iconOnly }: PostSharingSettingsProps) => {
  const value = field.state.value;

  const {openDialog, closeDialog} = useDialog();
  const currentUser = useCurrentUser();
  const initialSharingSettings = value || defaultSharingSettings;
  const { flash } = useMessages();
  
  const onClickShare = useCallback(() => {
    if (!post.title || !post.title.length) {
      flash("Please give this post a title before sharing.");
      return;
    }
    
    // Check whether we're using CkEditor, or something else.
    // HACK: This isn't stored in a reliable place, until you edit.
    // EditorFormComponent tries to put it in the parent form's state for us on edit, but if the
    // contents haven't been edited yet it's not there. So we check
    // originalContents.type, which, if it's an edit form (as opposed to a new
    // form) will have the contents as they were on load. If it's not there
    // either, it's a new, not-yet-edited post, and we have a separate error
    // message for that.
    // See also EditorFormComponent.
    const derivedEditorType = editorType || post.contents?.originalContents?.type;
    if (!derivedEditorType) {
      flash("Edit the document first to enable sharing");
      return;
    } else if (derivedEditorType !== "ckEditorMarkup" && derivedEditorType !== "lexical") {
      flash(`Change the editor type to LessWrong Docs to enable sharing`);
      return;
    }
    
    openDialog({
      name: "PostSharingSettingsDialog",
      contents: ({onClose}) => <PostSharingSettingsDialog
        onClose={onClose}
        post={post}
        linkSharingKey={post.linkSharingKey ?? undefined}
        initialSharingSettings={initialSharingSettings}
        onConfirm={async (newSharingSettings: SharingSettings, newSharedUsers: string[], isChanged: boolean) => {
          if (isChanged || formType==="new") {
            field.handleChange(newSharingSettings);
            field.form.setFieldValue('shareWithUsers', newSharedUsers);
            
            // If this is an unbacked post (ie a new-post form,
            // no corresponding document ID yet), we're going to
            // mark it as a draft, then submit the form.
            if (formType==="new") {
              field.form.setFieldValue('draft', true);
            }
            // Otherwise we're going to leave whether-this-is-a-draft
            // unchanged, and subimt the form.
            await field.form.handleSubmit({ redirectToEditor: true })
          }
          closeDialog();
        }}
        initialShareWithUsers={post.shareWithUsers || []}
      />
    });
  }, [openDialog, closeDialog, formType, post, field, initialSharingSettings, flash, editorType]);
  const canUseSharing = userCanUseSharing(currentUser)

  const tooltipTitle = !canUseSharing
    ? noSharePermissionTooltip
    : iconOnly
      ? "Share"
      : undefined;

  return <LWTooltip title={tooltipTitle}>
      <EAButton
        className="bg-transparent px-3 py-0.5! text-grey-900 hover:bg-grey-200! disabled:bg-transparent disabled:text-grey-900 disabled:opacity-50"
        onClick={userCanUseSharing(currentUser) ? onClickShare : undefined}
        disabled={!canUseSharing}
      >
        <PostSharingIcon className={classNames(!iconOnly && "mr-1.5 w-5")} />
        {!iconOnly && <>Share {post.draft ? " this draft" : ""}</>}
      </EAButton>
    </LWTooltip>
}

const PostSharingSettingsDialog = ({post, linkSharingKey, initialSharingSettings, initialShareWithUsers, onClose, onConfirm}: {
  post: EditablePost,
  // linkSharingKey is only marked nullable for security-mindset reasons; in practice it's filled in by a callback and shouldn't be missing
  linkSharingKey?: string,
  initialSharingSettings: SharingSettings,
  initialShareWithUsers: string[],
  onClose: () => void,
  onConfirm: (newSharingSettings: SharingSettings, newSharedUsers: string[], isChanged: boolean) => void
}) => {
  const { forumType } = useForumType();
  const [sharingSettings, setSharingSettingsState] = useState({...initialSharingSettings});
  const [shareWithUsers, setShareWithUsersState] = useState(initialShareWithUsers);
  const [isChanged, setIsChanged] = useState(false);
  const { flash } = useMessages();
  
  const updateSharingSettings = (newSettings: SharingSettings) => {
    setSharingSettingsState(newSettings);
    setIsChanged(true);
  };
  const updateSharedUsers = (newSharedUsers: string[]) => {
    setShareWithUsersState(newSharedUsers);
    setIsChanged(true);
  };
  
  const collabEditorLink = postGetAbsoluteEditUrl(post._id, forumType, linkSharingKey)
  
  const commentingTooltip = "(suggest changes requires edit permission)"

  return <LWDialog open={true}>
    <div className="w-[500px] p-4 text-normal">
      <h2>Sharing Settings</h2>

      
      <p>Shared With Users:</p>
      <EditableUsersList
        value={shareWithUsers}
        setValue={(newUsers: string[]) => {
          updateSharedUsers(newUsers);
        }}
        label="Shared with these users"
      />
      
      <div>
        <span className="inline-block min-w-[150px]">Explicitly shared users can:</span>
        <Select
          className="min-w-[100px]"
          value={sharingSettings.explicitlySharedUsersCan}
          onChange={(e) => {
            updateSharingSettings({...sharingSettings, explicitlySharedUsersCan: e.target.value as any});
          }}
        >
          <MenuItem value="none" disabled={!!post.collabEditorDialogue}>None</MenuItem>
          <MenuItem value="read">Read</MenuItem>
          {/* TODO: Figure out how to wrap a menu item in a tooltip without breaking the Select dropdown */}
          <MenuItem value="comment">
            <LWTooltip placement="right" title={commentingTooltip}>
              <div className="mr-4">Comment</div>
            </LWTooltip>
          </MenuItem>
          <MenuItem value="edit">Edit</MenuItem>
        </Select>
      </div>
      
      <div>
        <span className="inline-block min-w-[150px]">Anyone with the link can:</span>
        <Select
          className="min-w-[100px]"
          value={sharingSettings.anyoneWithLinkCan}
          onChange={(e) => {
            updateSharingSettings({...sharingSettings, anyoneWithLinkCan: e.target.value as any});
          }}
        >
          <MenuItem value="none">None</MenuItem>
          <MenuItem  value="read">Read</MenuItem>
          <MenuItem value="comment">
            <LWTooltip placement="right" title={commentingTooltip}>
              <div className="mr-4">Comment</div>
            </LWTooltip>
          </MenuItem>
          <MenuItem value="edit">Edit</MenuItem>
        </Select>
      </div>
      
      <p className="text-error-main">
        Collaborative Editing features are in beta. Message us on Intercom or email us at{' '}
        {moderationEmail.get(forumType)} if you experience issues
      </p>

      <div className="mt-4 ml-auto flex">
        {(sharingSettings.anyoneWithLinkCan!=="none" && post._id)
          ? <CopyToClipboard
              text={collabEditorLink}
              onCopy={(_text, _result) => {
                flash("Link copied");
              }}
            >
              <Button>Copy link</Button>
            </CopyToClipboard>
          : <LWTooltip title="Enable link-sharing permission and confirm sharing settings first">
              <Button disabled={true}>Copy link</Button>
            </LWTooltip>
        }
        
        <span className="grow"/>
        
        <Button
          onClick={()=>onClose()}
        >
          Cancel
        </Button>
        <Button variant="contained" color="primary"
          onClick={() => onConfirm(sharingSettings, shareWithUsers, isChanged)}
        >
          Confirm
        </Button>
      </div>
    </div>
  </LWDialog>
}
