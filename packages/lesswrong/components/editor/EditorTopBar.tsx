import React from 'react';
import classNames from 'classnames';
import { CollaborativeEditingAccessLevel, accessLevelCan } from '../../lib/collections/posts/collabEditingPermissions';
import {useCurrentUser} from '../common/withUser';
import Select from '@/lib/vendor/@material-ui/core/src/Select';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import type { ConnectedUserInfo } from './CKPostEditor';
import PresenceList from "./PresenceList";
import LWTooltip from "../common/LWTooltip";
import { MenuItem } from "../common/Menus";

export type CollaborationMode = "Viewing"|"Commenting"|"Editing"|"Editing (override)";

const EditorTopBar = ({accessLevel, collaborationMode, setCollaborationMode, post, connectedUsers}: {
  accessLevel: CollaborativeEditingAccessLevel,
  collaborationMode: CollaborationMode,
  setCollaborationMode: (mode: CollaborationMode) => void,
  post: PostsEdit,
  connectedUsers: ConnectedUserInfo[],
}) => {
  const currentUser = useCurrentUser();
  
  const isAdmin = !!currentUser && currentUser.isAdmin;
  const canComment = accessLevelCan(accessLevel, "comment") || isAdmin;
  const canEdit = accessLevelCan(accessLevel, "edit") || isAdmin;
  
  const canCommentOnlyBecauseAdmin = isAdmin && !accessLevelCan(accessLevel, "comment");
  const canEditOnlyBecauseAdmin = isAdmin && !accessLevelCan(accessLevel, "edit");
  const alwaysShownUserIds = [post.userId ?? '', ...post.coauthorUserIds]

  return <div className="mb-4 flex w-full bg-grey-60 py-1 pr-1 pl-4 print:hidden">
    <div className={classNames(
      "z-1 flex grow items-center",
      //create stacking context
      "relative",
    )}>
      <PresenceList connectedUsers={connectedUsers} alwaysShownUserIds={alwaysShownUserIds}/>
    </div>
    <span>
      <Select disableUnderline
        value={collaborationMode}
        onChange={(e) => {
          const newMode = e.target.value as CollaborationMode;
          setCollaborationMode(newMode);
        }}
      >
        <MenuItem value="Viewing" key="Viewing">
          Viewing
        </MenuItem>
        <MenuItem value="Commenting" key="Commenting"
          disabled={!canComment}
        >
          {/* TODO: Figure out how to wrap tooltip properly around MenuItem without breaking select */}
          <LWTooltip placement="right" title="To suggest changes, you must be in edit mode">
            <div className="mr-4">
              Commenting
              {canCommentOnlyBecauseAdmin && " (admin override)"}
            </div>
          </LWTooltip>
        </MenuItem>
        <MenuItem value="Editing" key="Editing"
          disabled={!canEdit}
        >
          Editing
          {canEditOnlyBecauseAdmin && " (admin override)"}
        </MenuItem>
        {post.collabEditorDialogue && <MenuItem value="Editing (override)" key="Editing (override)"
          disabled={!canEdit}
        >
          Editing (override)
          {canEditOnlyBecauseAdmin && " (admin override)"}
        </MenuItem>}
      </Select>
      <LWTooltip title="Collaborative docs automatically save all changes">
        <Button className="hover:bg-transparent max-sm:hidden">
          Auto-Saved
          {/*TODO: Make this track offline status etc*/}
        </Button>
      </LWTooltip>
    </span>
  </div>
}

export default EditorTopBar;


