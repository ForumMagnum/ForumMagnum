import React, { useState } from 'react';
import classNames from 'classnames';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import DoneIcon from '@/lib/vendor/@material-ui/icons/src/Done';
import ClearIcon from '@/lib/vendor/@material-ui/icons/src/Clear';
import { Link } from '@/lib/reactRouterWrapper';
import { tagGetUrl } from '@/lib/collections/tags/helpers';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import FormatDate from '@/components/common/FormatDate';
import UsersName from '@/components/users/UsersName';
import ContentStyles from '@/components/common/ContentStyles';
import { ContentItemBody } from '@/components/contents/ContentItemBody';
import TagSmallPostLink from '@/components/tagging/TagSmallPostLink';
import Loading from '@/components/vulcan-core/Loading';
import ForumIcon from '@/components/common/ForumIcon';
import KeystrokeDisplay from './KeystrokeDisplay';
import type { InboxAction } from './inboxReducer';
import { useTagReviewActions } from './useTagReviewActions';
import { EMPTY_PANEL_CLASSES, SECTION_TITLE_CLASSES, TOOLBAR_BUTTON_CLASSES, TOOLBAR_BUTTON_ICON_CLASSES } from './supermodClasses';

const TagPostsQuery = gql(`
  query multiTagRelModerationTagViewQuery($selector: TagRelSelector, $limit: Int) {
    tagRels(selector: $selector, limit: $limit) {
      results {
        ...TagRelFragment
      }
    }
  }
`);

const TAG_POSTS_LIMIT = 20;

const ROOT_CLASSES = "flex h-full flex-col overflow-hidden";

const TagPostsList = ({ tagRels }: { tagRels: TagRelFragment[] }) => {
  return <>
    {tagRels.map(tagRel => tagRel.post && <div key={tagRel._id} className="mb-1 type-body2 type-post text-grey-700">
      <TagSmallPostLink post={tagRel.post} />
    </div>)}
  </>;
};

const TagPosts = ({ tag }: { tag: SunshineTagFragment }) => {
  const [showRejected, setShowRejected] = useState(false);
  const { data, loading } = useQuery(TagPostsQuery, {
    variables: {
      selector: { postsWithTag: { tagId: tag._id } },
      limit: TAG_POSTS_LIMIT,
    },
  });
  const tagRels = data?.tagRels?.results;

  if (!tagRels && loading) return <Loading />;
  if (!tagRels?.length) return <div className="text-[14px] text-grey-600">No posts</div>;

  const acceptedTagRels = tagRels.filter(tagRel => !tagRel.post?.rejected);
  const rejectedTagRels = tagRels.filter(tagRel => tagRel.post?.rejected);

  return <>
    <TagPostsList tagRels={acceptedTagRels} />
    {rejectedTagRels.length > 0 && <>
      <div className="mt-2 inline-flex cursor-pointer items-center gap-1 text-[13px] text-grey-600 hover:opacity-70" onClick={() => setShowRejected(!showRejected)}>
        {rejectedTagRels.length} rejected
        <ForumIcon icon={showRejected ? 'ExpandLess' : 'ExpandMore'} className="[--icon-size:14px]" />
      </div>
      {showRejected && <TagPostsList tagRels={rejectedTagRels} />}
    </>}
  </>;
};

const ModerationTagView = ({
  tag,
  currentUser,
  dispatch,
}: {
  tag: SunshineTagFragment | null;
  currentUser: UsersCurrent;
  dispatch: React.Dispatch<InboxAction>;
}) => {
  const { approveTag, deleteTag } = useTagReviewActions(tag, currentUser, dispatch);

  if (!tag) {
    return (
      <div className={ROOT_CLASSES}>
        <div className={EMPTY_PANEL_CLASSES}>
          Select a wikitag to review
        </div>
      </div>
    );
  }

  return (
    <div className={ROOT_CLASSES}>
      <div className="shrink-0 border-b border-grey-alpha/20 bg-paper p-4">
        <div className="flex flex-wrap gap-2">
          <Button onClick={approveTag} className={TOOLBAR_BUTTON_CLASSES}>
            <DoneIcon className={TOOLBAR_BUTTON_ICON_CLASSES} />
            Approve
            <KeystrokeDisplay keystroke="A" withMargin />
          </Button>
          <Button onClick={deleteTag} className={TOOLBAR_BUTTON_CLASSES}>
            <ClearIcon className={TOOLBAR_BUTTON_ICON_CLASSES} />
            Delete
            <KeystrokeDisplay keystroke="D" withMargin />
          </Button>
        </div>
      </div>
      <div className="flex-1 overflow-auto bg-paper p-4" key={tag._id}>
        <Link to={tagGetUrl(tag)} className="mb-2 block font-header text-[32px]">
          {tag.name}
        </Link>
        <div className="mb-4 text-[13px] text-grey-600">
          Created by <UsersName user={tag.user} />, <FormatDate date={tag.createdAt} /> ago
        </div>
        {tag.description?.html
          ? <ContentStyles contentType="tag">
            <ContentItemBody dangerouslySetInnerHTML={{ __html: tag.description.html }} description={`tag ${tag._id}`} />
          </ContentStyles>
          : <div className="text-[14px] text-grey-600">No description</div>
        }
        <div className={classNames("mt-6 mb-2", SECTION_TITLE_CLASSES)}>
          {tag.postCount} {tag.postCount === 1 ? 'post' : 'posts'}
        </div>
        <TagPosts tag={tag} />
      </div>
    </div>
  );
};

export default ModerationTagView;
