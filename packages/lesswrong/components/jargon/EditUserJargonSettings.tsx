import React from 'react';
import { useUpdateCurrentUser } from '../hooks/useUpdateCurrentUser';
import { useCurrentUser } from '../common/withUser';
import Checkbox from '@/lib/vendor/@material-ui/core/src/Checkbox';
import { JARGON_LLM_MODEL } from '@/lib/collections/jargonTerms/constants';
import LWTooltip from "../common/LWTooltip";
import MetaInfo from "../common/MetaInfo";

export const EditUserJargonSettings = () => {
  const currentUser = useCurrentUser();
  const updateCurrentUser = useUpdateCurrentUser();
  return <>
      <LWTooltip title={<div><div>Automatically generate jargon for all your drafts, by default</div>
      <em>(i.e. send your drafts to {JARGON_LLM_MODEL} every ~5 minutes)</em></div>}>
        <div className="flex items-center">
          <Checkbox
            className="mr-0.5 p-2"
            checked={currentUser?.generateJargonForDrafts ?? undefined}
            onChange={(e) => updateCurrentUser({generateJargonForDrafts: e.target.checked})}
          />
          <MetaInfo>Autogen for all my drafts</MetaInfo>
        </div>
      </LWTooltip>
      <LWTooltip title="Automatically query jargon for all published posts">
        <div className="flex items-center">
          <Checkbox
            className="mr-0.5 p-2"
            checked={currentUser?.generateJargonForPublishedPosts ?? undefined}
            onChange={(e) => updateCurrentUser({generateJargonForPublishedPosts: e.target.checked})}
          />
          <MetaInfo>Autogen for all my published posts</MetaInfo>
        </div>
      </LWTooltip>
  </>;
}

export default EditUserJargonSettings;


