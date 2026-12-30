import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { isTagAllowedType3Audio } from '../../lib/collections/tags/helpers';
import T3AudioPlayer from "../posts/PostsPage/T3AudioPlayer";

export const TagAudioPlayerWrapper = ({tag, showEmbeddedPlayer}: {
  tag: TagPageFragment,
  showEmbeddedPlayer: boolean,
}) => {
  const { forumType } = useForumType();

  return (
    <>
      {isTagAllowedType3Audio(tag, forumType) &&
        <T3AudioPlayer 
          showEmbeddedPlayer={!!showEmbeddedPlayer} 
          documentId={tag._id}
          collectionName="Tags"
        />}
    </>
  );
}

export default TagAudioPlayerWrapper;

 
