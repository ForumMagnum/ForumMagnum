import React from 'react';
import PostsPageWrapper from '@/components/posts/PostsPage/PostsPageWrapper';
import { CurationNoticesForm } from '@/components/admin/CurationNoticesForm';
import { CurationNoticesItem } from '@/components/admin/CurationNoticesItem';
import BasicFormStyles from '@/components/form-components/BasicFormStyles';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen/gql';
import Loading from '@/components/vulcan-core/Loading';
import { EMPTY_PANEL_CLASSES } from './supermodClasses';

const ROOT_CLASSES = "flex h-full flex-col overflow-hidden";

const CurationPostView = ({post, currentUser}: {
  post: SunshineCurationPostsListItem | null;
  currentUser: UsersCurrent;
}) => {
  const {data, loading, refetch} = useQuery(gql(`
    query CurationPostViewQuery($postId: String!) {
      curationNotices(selector: { curationNoticesPostView: { postId: $postId } }) {
        results {
          ...CurationNoticesFragment
        }
      }
    }
  `), {
    variables: { postId: post?._id ?? '' },
    skip: !post?._id,
  });

  if (!post) {
    return (
      <div className={ROOT_CLASSES}>
        <div className={EMPTY_PANEL_CLASSES}>Select a post to review</div>
      </div>
    );
  }

  const curationNotices = data?.curationNotices?.results ?? [];

  return (
    <div className={ROOT_CLASSES}>
      <div className="max-h-1/2 shrink-0 overflow-auto border-b border-grey-alpha/20 bg-paper px-4 pt-3.5 pb-2.5">
        <div className="mx-auto w-[680px] max-w-full">
          {loading && <Loading/>}
          {curationNotices.map(notice => (
            <CurationNoticesItem key={notice._id} curationNotice={notice} />
          ))}
          <div className="text-[12px] font-semibold text-grey-600 uppercase">
            {curationNotices.length > 0 ? 'New Curation Notice' : 'Write Curation Notice'}
          </div>
          <BasicFormStyles>
            <CurationNoticesForm currentUser={currentUser} postId={post._id} onSuccess={async () => {
              await refetch();
            }} />
          </BasicFormStyles>
        </div>
      </div>
      <div className="flex-1 overflow-auto bg-page-active-area-background pt-12" key={post._id}>
        {/* Paging through posts to moderate them is not reading them: don't mark them read for the moderator. */}
        <PostsPageWrapper documentId={post._id} sequenceId={null} embedded recordView={false} />
      </div>
    </div>
  );
};

export default CurationPostView;
