import { useForumType } from '@/components/hooks/useForumType';
import React, { useEffect, useState} from 'react';
import { useDialog } from '../common/withDialog';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import classNames from 'classnames';
import { useMutationNoCache } from '@/lib/crud/useMutationNoCache';
import { useQuery } from "@/lib/crud/useQuery"
import { useTracking } from '../../lib/analyticsEvents';
import { useCurrentUser } from '../common/withUser';
import { tagUserHasSufficientKarma } from '../../lib/collections/tags/helpers';
import { gql } from "@/lib/generated/gql-codegen";
import LWDialog from "../common/LWDialog";
import Loading from "../vulcan-core/Loading";
import { ContentItemBody } from "../contents/ContentItemBody";
import FormatDate from "../common/FormatDate";
import LoadMore from "../common/LoadMore";
import ChangeMetricsDisplay from "../tagging/ChangeMetricsDisplay";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import ContentStyles, { useCommentBodyClassName } from '@/components/common/ContentStyles';

const RevisionMetadataWithChangeMetricsMultiQuery = gql(`
  query multiRevisionTagVersionHistoryQuery($selector: RevisionSelector, $limit: Int, $enableTotal: Boolean) {
    revisions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...RevisionMetadataWithChangeMetrics
      }
      totalCount
    }
  }
`);

const RevisionDisplayQuery = gql(`
  query TagVersionHistory($documentId: String) {
    revision(input: { selector: { documentId: $documentId } }) {
      result {
        ...RevisionDisplay
      }
    }
  }
`);

const TagVersionHistoryButton = ({tagId}: {
  tagId: string,
}) => {
  const { openDialog } = useDialog();
  const { captureEvent } = useTracking()

  return <Button
    onClick={() => {
      captureEvent("tagVersionHistoryButtonClicked", {tagId})
      openDialog({
        name: "TagVersionHistory",
        contents: ({onClose}) => <TagVersionHistory
          onClose={onClose}
          tagId={tagId}
        />
      })
    }}
  >
    Revert To Previous Version
  </Button>
}

const TagVersionHistory = ({tagId, onClose}: {
  tagId: string,
  onClose: () => void,
}) => {
  const { forumType } = useForumType();
  const commentBodyClassName = useCommentBodyClassName();
  const currentUser = useCurrentUser();
  const [selectedRevisionId,setSelectedRevisionId] = useState<string|null>(null);
  const [revertInProgress,setRevertInProgress] = useState(false);
  // We need the $contributorsLimit arg to satisfy the fragment, other graphql complains, even though we don't use any results that come back.
  const [revertMutation] = useMutationNoCache(gql(`
    mutation revertToRevision($tagId: String!, $revertToRevisionId: String!, $contributorsLimit: Int) {
      revertTagToRevision(tagId: $tagId, revertToRevisionId: $revertToRevisionId) {
        ...TagPageFragment
      }
    }
  `));
  const [revertLoading, setRevertLoading] = useState(false);
  const canRevert = tagUserHasSufficientKarma(currentUser, 'edit', forumType);

  const { data: dataRevisions, loading: loadingRevisions, loadMoreProps } = useQueryWithLoadMore(RevisionMetadataWithChangeMetricsMultiQuery, {
    variables: {
      selector: { revisionsOnDocument: { documentId: tagId, fieldName: "description" } },
      limit: 10,
      enableTotal: false,
    },
    fetchPolicy: "cache-and-network",
  });

  const revisions = dataRevisions?.revisions?.results;

  useEffect(() => {
    revisions && revisions.length > 0 && setSelectedRevisionId(revisions[0]._id)
  }, [revisions])
  
  const { data } = useQuery(RevisionDisplayQuery, {
    variables: { documentId: selectedRevisionId||"" },
    skip: !selectedRevisionId,
    fetchPolicy: "cache-first",
  });
  const revision = data?.revision?.result;

  const { captureEvent } = useTracking()
  
  return <LWDialog open={true} maxWidth={false} onClose={onClose}>
    <div className={classNames(
      "flex justify-between p-6",
      //should import post
      "w-[906px]",
    )}>
      <div className={commentBodyClassName}>
        {loadingRevisions && <Loading/>}
        {revisions && revisions.map(rev =>
          <div key={rev._id}
            className={classNames("cursor-pointer p-3", rev._id===selectedRevisionId && "bg-grey-200")}
            onClick={() => setSelectedRevisionId(rev._id)}
          >
            <span className="mr-2 text-grey-900">{rev.version}</span>
            <ChangeMetricsDisplay changeMetrics={rev.changeMetrics}/>
            <span className="ml-2 text-grey-600"><FormatDate date={rev.editedAt}/></span>
          </div>
        )}
        <div className="pl-3">
          <LoadMore {...loadMoreProps}/>
        </div>
      </div>
      <ContentStyles contentType="post" className="w-post-column">
        {revision && canRevert && selectedRevisionId && <div className="mt-4 mb-8 pr-[100px] text-center">
          {revertLoading
            ? <Loading/>
            : <Button variant="contained" color="primary" onClick={async () => {
                captureEvent("restoreTagVersionClicked", {tagId, revisionId: selectedRevisionId})
                setRevertInProgress(true);
                await revertMutation({
                  variables: {
                    tagId: tagId,
                    revertToRevisionId: selectedRevisionId,
                  },
                });
                // Hard-refresh the page to get things back in sync
                location.reload();
              }}
            >
              RESTORE THIS VERSION{" "}
              {revertInProgress && <Loading/>}
            </Button>
          }
        </div>}
        {revision && <ContentItemBody
          dangerouslySetInnerHTML={{__html: revision.html ?? ''}}
          description="TagVersionHistory revision"
        />}
      </ContentStyles>
    </div>
  </LWDialog>
}

export default TagVersionHistoryButton;


