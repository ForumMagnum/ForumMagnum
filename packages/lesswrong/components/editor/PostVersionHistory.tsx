import React, {useCallback, useEffect, useState} from 'react';
import classNames from 'classnames';
import { useMutation } from "@apollo/client/react";
import { useQuery } from "@/lib/crud/useQuery"
import { useTracking } from '../../lib/analyticsEvents';
import { useCurrentUser } from '../common/withUser';
import { canUserEditPostMetadata, postGetEditUrl, isCollaborative, editorTypeHasCollaboration, EditablePost } from '@/lib/collections/posts/helpers';
import { useOnNavigate } from '../hooks/useOnNavigate';
import { useLocation, useNavigate } from "../../lib/routeUtil";
import { gql } from "@/lib/generated/gql-codegen";
import EAButton from "../ea-forum/EAButton";
import LWDialog from "../common/LWDialog";
import Loading from "../vulcan-core/Loading";
import { ContentItemBody } from "../contents/ContentItemBody";
import FormatDate from "../common/FormatDate";
import LoadMore from "../common/LoadMore";
import ChangeMetricsDisplay from "../tagging/ChangeMetricsDisplay";
import LWTooltip from "../common/LWTooltip";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { disconnectCollaborationForPost } from "../lexical/collaboration";
import ContentStyles, { useCommentBodyClassName } from '@/components/common/ContentStyles';

const RevisionMetadataWithChangeMetricsMultiQuery = gql(`
  query multiRevisionPostVersionHistoryQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {
    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...RevisionMetadataWithChangeMetrics
      }
      totalCount
    }
  }
`);


const RevisionDisplayQuery = gql(`
  query PostVersionHistory($documentId: String) {
    revision(input: { selector: { documentId: $documentId } }) {
      result {
        ...RevisionDisplay
        ...RevisionMetadata
      }
    }
  }
`);

const LIVE_REVISION_TOOLTIP = "This version is currently live"
const LOAD_VERSION_TOOLTIP = "Load this version into the editor (you will then need to publish it to update the live post)"
const RESTORE_VERSION_TOOLTIP = "Update the live post to use this version"

export const PostVersionHistoryDialog = ({post, postId, onClose}: {
  post: EditablePost,
  postId: string,
  onClose: () => void,
}) => {
  const commentBodyClassName = useCommentBodyClassName();
  const currentUser = useCurrentUser();
  const { captureEvent } = useTracking()
  const location = useLocation();
  const navigate = useNavigate();
  const normalizedPost = {
    ...post,
    userId: post.userId ?? null,
    shareWithUsers: post.shareWithUsers ?? null,
    sharingSettings: post.sharingSettings ?? null,
    collabEditorDialogue: post.collabEditorDialogue ?? false,
  };

  const editorType = post.contents?.originalContents.type;
  const isCollabEditor = isCollaborative(normalizedPost, "contents") && !!editorType && editorTypeHasCollaboration(editorType);

  const { query } = location;
  const loadedVersion = query.version;

  const [selectedRevisionId,setSelectedRevisionId] = useState<string|null>(null);
  const [revertInProgress,setRevertInProgress] = useState(false);

  const [revertMutation] = useMutation(gql(`
    mutation revertPostToRevision($postId: String!, $revisionId: String!) {
      revertPostToRevision(postId: $postId, revisionId: $revisionId) {
        ...PostsEdit
      }
    }
  `));
  const canRevert = canUserEditPostMetadata(currentUser, normalizedPost);

  const { data, loadMoreProps } = useQueryWithLoadMore(RevisionMetadataWithChangeMetricsMultiQuery, {
    variables: {
      selector: { revisionsOnDocument: { documentId: postId, fieldName: "contents" } },
      limit: 10,
      enableTotal: false,
    },
    fetchPolicy: "cache-and-network" as any,
  });

  const revisions = data?.revisions?.results;

  useEffect(() => {
    if (!(revisions && revisions.length > 0)) return

    // If the the loaded version in behind a "Load more" this will fall back to the first revision
    const defaultRev = (loadedVersion && revisions.find((r) => r.version === loadedVersion)?._id) ?? revisions[0]._id;
    setSelectedRevisionId(defaultRev)
  }, [loadedVersion, revisions])

  const restoreVersion = useCallback(async () => {
    if (!selectedRevisionId) {
      return;
    }
    captureEvent("restoreVersionClicked", {postId, revisionId: selectedRevisionId})
    setRevertInProgress(true);

    // Always disconnect local Lexical collaboration providers (if any) before
    // restore. This is a safe no-op when no provider exists, and prevents
    // stale local Yjs state from being re-synced right after server reset.
    await disconnectCollaborationForPost(postId);

    await revertMutation({
      variables: {
        postId: postId,
        revisionId: selectedRevisionId,
      },
    });
    // Hard-refresh the page to get things back in sync
    window.location.reload();
  }, [captureEvent, postId, revertMutation, selectedRevisionId])

  const loadVersion = useCallback(async (version: string) => {
    captureEvent("loadVersionClicked", {postId, revisionId: selectedRevisionId})

    if (location.pathname.startsWith('/editPost')) {
      const queryParams = new URLSearchParams(query);
      queryParams.set('version', version);
      const newSearchString = queryParams.toString();

      navigate({ ...location.location, search: `?${newSearchString}`});
    } else {
      void navigate(postGetEditUrl(postId, post.linkSharingKey ?? undefined, version));
    }

    onClose();
  }, [captureEvent, location.location, location.pathname, navigate, onClose, post.linkSharingKey, postId, query, selectedRevisionId])

  useOnNavigate(() => {
    onClose();
  })

  const { loading: revisionLoading, data: dataRevisionDisplayQuery } = useQuery(RevisionDisplayQuery, {
    variables: { documentId: selectedRevisionId||"" },
    skip: !selectedRevisionId,
    fetchPolicy: "cache-first",
  });
  const revision = dataRevisionDisplayQuery?.revision?.result;

  const isLive = (r: {_id: string}) => r._id === post.contents_latest

  return (
    <LWDialog open={true} maxWidth={false} onClose={onClose}>
      <div className="flex max-w-[calc(--theme(--container-post-column)+160px+64px)] justify-between gap-8 p-6">
        <div className={commentBodyClassName}>
          {revisions &&
            revisions.map((rev) => (
              <div
                key={rev._id}
                className={classNames(
                  "cursor-pointer p-3 whitespace-nowrap",
                  rev._id === selectedRevisionId && "bg-grey-200",
                )}
                onClick={() => setSelectedRevisionId(rev._id)}
              >
                <LWTooltip title={isLive(rev) ? LIVE_REVISION_TOOLTIP : undefined} placement="top" popperClassName="mb-1">
                  <span
                    className={classNames("mr-2 text-grey-900", isLive(rev) && "font-bold")}
                  >
                    {rev.version}
                  </span>
                </LWTooltip>
                <ChangeMetricsDisplay changeMetrics={rev.changeMetrics} />
                <span className="ml-2 text-grey-600">
                  <FormatDate date={rev.editedAt} />
                </span>
              </div>
            ))}
          <div className="pl-3">
            <LoadMore {...loadMoreProps} />
          </div>
        </div>
        <ContentStyles contentType="post" className="w-post-column">
          {revisionLoading && <Loading />}
          {revision && (
            <>
              {canRevert && (
                <div className="mb-3 border-b border-grey-200">
                  <div className="flex flex-wrap items-center justify-end gap-4 py-3">
                    <div className="mr-auto font-sans text-[20px] font-semibold">
                      v{revision.version}
                      {isLive(revision) ? " (Live version)" : ""}
                    </div>
                    {!isCollabEditor && <LWTooltip title={LOAD_VERSION_TOOLTIP} placement="top"  popperClassName="mb-1">
                      <EAButton
                        variant="outlined"
                        className="whitespace-nowrap"
                        onClick={() => loadVersion(revision.version)}
                      >
                        Load into editor
                      </EAButton>
                    </LWTooltip>}
                    <LWTooltip title={RESTORE_VERSION_TOOLTIP} placement="top" popperClassName="mb-1">
                      <EAButton variant="contained" className="whitespace-nowrap" onClick={restoreVersion}>
                        {revertInProgress ? <Loading /> : "Restore"}
                      </EAButton>
                    </LWTooltip>
                  </div>
                  <div className="mb-1.5 text-[12px] leading-4 italic">{revision.commitMessage}</div>
                </div>
              )}
              <ContentItemBody
                dangerouslySetInnerHTML={{ __html: revision.html ?? '' }}
                description="PostVersionHistory revision"
              />
            </>
          )}
        </ContentStyles>
      </div>
    </LWDialog>
  );
}
