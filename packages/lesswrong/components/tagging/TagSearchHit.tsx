import React from 'react';
import { useHover } from '../common/withHover';
import { useCurrentUser } from '../common/withUser';
import { shouldHideTagForVoting } from '../../lib/collections/tags/permissions';
import { usePostsPageContext } from '../posts/PostsPage/PostsPageContext';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import PopperCard from "../common/PopperCard";
import TagPreview from "./TagPreview";
import Loading from "../vulcan-core/Loading";

const TagPreviewFragmentQuery = gql(`
  query TagSearchHit($documentId: String) {
    tag(input: { selector: { documentId: $documentId } }) {
      result {
        ...TagPreviewFragment
      }
    }
  }
`);

const TagSearchHit = ({hit, onClick, hidePostCount=false, isVotingContext}: {
  hit: any,
  onClick?: (ev: any) => void,
  hidePostCount?: boolean,
  isVotingContext?: boolean,
}) => {
  const { data } = useQuery(TagPreviewFragmentQuery, {
    variables: { documentId: hit._id },
    fetchPolicy: 'cache-first',
  });
  const tag = data?.tag?.result;
  const {eventHandlers, hover, anchorEl} = useHover();
  const currentUser = useCurrentUser();
  const post = usePostsPageContext()?.fullPost ?? null;

  // Some tags are only allowed to be voted on by certain users, ex. mods & admins
  // - in these cases, other users should not be able to find them via search.
  // However, users should still be able to find them in standard search, ex. frontpage filters.
  if (isVotingContext && shouldHideTagForVoting(currentUser, tag ?? hit, post)) {
    return null;
  }

  return (
    <span {...eventHandlers}>
      <PopperCard open={hover} anchorEl={anchorEl} placement="right-start">
        <div
          // No hover-preview on small phone screens
          className="max-sm:hidden"
        >
          {!tag && <Loading/>}
          {tag && <TagPreview tag={tag} postCount={3}/>}
        </div>
      </PopperCard>
      <span className="block cursor-pointer p-2 type-comment text-grey-900 hover:text-lw-tertiary-main" onClick={(e) => onClick?.(e)} >
        {hit.name} {!hidePostCount && <span className="text-[0.85em] text-grey-500">({hit.postCount || 0})</span>}
      </span>
    </span>
  );
}

export default TagSearchHit


