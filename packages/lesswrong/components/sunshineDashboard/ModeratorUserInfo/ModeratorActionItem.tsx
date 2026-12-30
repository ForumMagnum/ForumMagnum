import moment from 'moment';
import React, { useState } from 'react';
import { isLowAverageKarmaContent } from '../../../lib/collections/moderatorActions/helpers';
import { LOW_AVERAGE_KARMA_COMMENT_ALERT, LOW_AVERAGE_KARMA_POST_ALERT, MODERATOR_ACTION_TYPES } from "@/lib/collections/moderatorActions/constants";
import sortBy from 'lodash/sortBy';
import Input from '@/lib/vendor/@material-ui/core/src/Input';
import DoneIcon from '@/lib/vendor/@material-ui/icons/src/Done'
import ClearIcon from '@/lib/vendor/@material-ui/icons/src/Clear'
import MetaInfo from "../../common/MetaInfo";
import LWTooltip from "../../common/LWTooltip";
import { withDateFields } from '@/lib/utils/dateUtils';
import { useMutation } from "@apollo/client/react";
import { gql } from "@/lib/generated/gql-codegen";
import FormatDate from '@/components/common/FormatDate';

const ModeratorActionDisplayUpdateMutation = gql(`
  mutation updateModeratorActionModeratorActionItem($selector: SelectorInput!, $data: UpdateModeratorActionDataInput!) {
    updateModeratorAction(selector: $selector, data: $data) {
      data {
        ...ModeratorActionDisplay
      }
    }
  }
`);

export const ModeratorActionItem = ({user, moderatorAction, comments, posts}: {
  user: SunshineUsersList,
  moderatorAction: ModeratorActionDisplay,
  comments: Array<CommentsListWithParentMetadata>|undefined,
  posts: Array<SunshinePostsList>|undefined
}) => {
  const endedAtDate = moment(moderatorAction.endedAt)
  const today = moment(new Date())
  const existingEndedAtDays = endedAtDate.diff(today, "days")

  const [editing, setEditing] = useState<boolean>(false)
  const [endsAfterDays, setEndsAfterDays] = useState<number | undefined>(existingEndedAtDays)

  const getNewEndsInDays = () => {
    if (endsAfterDays) {
      const today = moment(new Date())
      return today.add(endsAfterDays, 'days').toDate()
    } else {
      return null
    }
  }

  const changeEndAfterDays = (ev: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const newValue = ev.target.value;
    if (!newValue.length) {
      setEndsAfterDays(undefined);
    } else {
      const days = parseInt(ev.target.value);
      setEndsAfterDays(days);  
    }
  };

  const [updateModeratorAction] = useMutation(ModeratorActionDisplayUpdateMutation);

  const handleUpdateEndAfterDays = async () => {
    await updateModeratorAction({
      variables: {
        selector: { _id: moderatorAction._id },
        data: { endedAt: getNewEndsInDays() }
      }
    })
    setEditing(false)
  }

  const handleEndModerationAction = async () => {
    await updateModeratorAction({
      variables: {
        selector: { _id: moderatorAction._id },
        data: { endedAt: new Date() }
      }
    })
    setEditing(false)
  }

  const sortableComments = (comments ?? []).map(c => withDateFields(c, ['postedAt']));
  const sortablePosts = (posts ?? []).map(p => withDateFields(p, ['postedAt']));
  
  let averageContentKarma: number | undefined;
  if (moderatorAction.type === LOW_AVERAGE_KARMA_COMMENT_ALERT) {
    const mostRecentComments = sortBy(sortableComments, 'postedAt').reverse();
    ({ averageContentKarma } = isLowAverageKarmaContent(mostRecentComments ?? [], 'comment'));
  } else if (moderatorAction.type === LOW_AVERAGE_KARMA_POST_ALERT) {
    const mostRecentPosts = sortBy(sortablePosts, 'postedAt').reverse();
    ({ averageContentKarma } = isLowAverageKarmaContent(mostRecentPosts ?? [], 'post'));
  }

  const suffix = typeof averageContentKarma === 'number' ? ` (${averageContentKarma})` : '';

  const endedAtEditForm = <>
    <span className="mr-2.5">
      <Input type="number" value={endsAfterDays} onChange={changeEndAfterDays}/> days 
    </span>
    <LWTooltip title="Edit end date">
      <DoneIcon className="mr-2.5 size-3 cursor-pointer opacity-50 hover:opacity-100" onClick={handleUpdateEndAfterDays}/>
    </LWTooltip>
  </>

  const endedAt = <LWTooltip title="Edit duration">
    <span className="cursor-pointer" onClick={() => setEditing(true)}>
      {moderatorAction.endedAt && <MetaInfo>{endsAfterDays} days</MetaInfo>}
    </span>
  </LWTooltip>

  return <div key={`${user._id}_${moderatorAction.type}`} className="group/moderator-action-item flex items-center gap-1.5">
    <FormatDate date={moderatorAction.createdAt} />{" "}
    {`${MODERATOR_ACTION_TYPES[moderatorAction.type]}${suffix}`}{" "}
    <MetaInfo className="ml-2.5 flex! items-center [&_input]:w-10 [&_input]:text-center">
      {editing 
        ? endedAtEditForm
        : endedAt
      }
    </MetaInfo>
    <LWTooltip title="Remove this mod-action">
      <ClearIcon className="mr-2.5 -mb-0.5 size-3 cursor-pointer opacity-10 group-hover/moderator-action-item:opacity-50" onClick={handleEndModerationAction}/>
    </LWTooltip>
  </div>;
}

export default ModeratorActionItem


