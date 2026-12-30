import React, { useCallback, useState } from 'react';
import { useMutation } from "@apollo/client/react";
import { gql } from '@/lib/generated/gql-codegen';
import { AnalyticsContext, useTracking } from "../../lib/analyticsEvents";
import { useCaptureSearchStateChange, useCaptureSearchResultSelected } from '../search/useSearchAnalytics';
import AddBoxIcon from '@/lib/vendor/@material-ui/icons/src/AddBox';
import classNames from 'classnames';
import { useMessages } from '../common/withMessages';
import { SearchBox, Configure } from 'react-instantsearch-dom';
import { getSearchIndexName, getSearchClient } from '../../lib/search/searchUtil';
import { useCurrentUser } from '../common/withUser';
import { useDialog } from '../common/withDialog';
import CloseIcon from '@/lib/vendor/@material-ui/icons/src/Close';
import { formatFacetFilters } from '../search/SearchAutoComplete';
import { Hits, InstantSearch } from '../../lib/utils/componentsWithChildren';
import LoginPopup from "../users/LoginPopup";
import SearchPagination from "../search/SearchPagination";
import PostsListEditorSearchHit from "../search/PostsListEditorSearchHit";

const AddPostsToTag = ({tag}: {
  tag: TagPreviewFragment
}) => {
  const [isAwaiting, setIsAwaiting] = useState(false);
  const { captureEvent } = useTracking()
  const { flash } = useMessages()
  const [ searchOpen, setSearchOpen ] = useState(false)
  const currentUser = useCurrentUser();
  const { openDialog } = useDialog();
  const indexName = getSearchIndexName("Posts");
  const captureSearchState = useCaptureSearchStateChange("addPostsToTag", "Posts", indexName);
  const captureResultSelected = useCaptureSearchResultSelected();
  const [mutate] = useMutation(gql(`
    mutation addPostsToTag($tagId: String, $postId: String) {
      addOrUpvoteTag(tagId: $tagId, postId: $postId) {
        ...TagRelCreationFragment
      }
    }
  `));

  const onPostSelected = useCallback(async (postId: string) => {
    if (!currentUser) {
      openDialog({
        name: "LoginPopup",
        contents: ({onClose}) => <LoginPopup onClose={onClose} />
      });
      return
    }
    captureResultSelected({
      resultId: postId,
      resultType: "Posts",
      indexName,
      context: "addPostsToTag",
    });
    flash({messageString: `Tagged post with '${tag.name}'`, type: "success"})
    setIsAwaiting(true)
    await mutate({
      variables: {
        tagId: tag._id,
        postId: postId,
      },
    });
    setIsAwaiting(false)
    captureEvent("tagAddedToItem", {tagId: tag._id, tagName: tag.name})
  }, [mutate, flash, tag._id, tag.name, captureEvent, captureResultSelected, openDialog, currentUser, indexName]);
  return <AnalyticsContext pageElementContext="addPostsToTag">
  <div className={classNames(
    "flex print:hidden",
    searchOpen ? "w-full bg-panel-default p-2 [&_input]:w-[calc(100%_-_15px)] [&_input]:cursor-[unset]" : "[&_input]:w-[70px] [&_input]:cursor-pointer",
  )}>
    {!searchOpen && !isAwaiting && <span
      onClick={() => setSearchOpen(true)}
      className="flex cursor-pointer items-center text-dim60"
    >
      <AddBoxIcon className="mt-0.5 mr-[3px] h-[18px] text-grey-500"/> {"Add Posts"}
    </span> }
    {searchOpen && <div className="flex w-full flex-col">
      <InstantSearch
        indexName={indexName}
        searchClient={getSearchClient()}
        onSearchStateChange={captureSearchState}
      >
        <div className={classNames(
          "flex justify-between",
          // For some reason the pagination current page item is misaligned when we don't do it.
          // Maybe worth looking into why this is the case some other time.
          "[&_.ais-Pagination-item--selected.ais-Pagination-item--page]:relative [&_.ais-Pagination-item--selected.ais-Pagination-item--page]:bottom-[3px]",
        )}>
          <div className="flex items-center gap-2.5 pl-2">
            {/* Ignored because SearchBox is incorrectly annotated as not taking null for its reset prop, when
              * null is the only option that actually suppresses the extra X button.
            // @ts-ignore */}
            <SearchBox focusShortcuts={[]} autoFocus={true} reset={null} className="[&_form]:flex [&_form]:gap-1.5 [&_input]:rounded-sm [&_input]:bg-grey-55 [&_input]:p-1.5 [&_svg]:fill-grey-1000" />
            <CloseIcon className="cursor-pointer text-[16px] text-max-intensity" onClick={() => setSearchOpen(false)}/>
          </div>
          <SearchPagination />
        </div>
        <Configure
          facetFilters={formatFacetFilters({tags: `-${tag._id}`})}
          hitsPerPage={10}
        />
        <Hits hitComponent={({hit}: {hit: any}) => <span className="cursor-pointer" onClick={() => onPostSelected(hit._id)}>
          <PostsListEditorSearchHit hit={hit} />
        </span>} />
      </InstantSearch>
    </div>}
  </div>
  </AnalyticsContext>
}

export default AddPostsToTag


