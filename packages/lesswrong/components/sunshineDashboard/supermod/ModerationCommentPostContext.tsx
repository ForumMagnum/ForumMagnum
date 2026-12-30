import React from 'react';
import { usePostForTooltip } from '@/components/hooks/usePostForTooltip';
import { useForumType } from '@/components/hooks/useForumType';
import { postGetKarma, postGetPageUrl } from '@/lib/collections/posts/helpers';
import { Link } from '@/lib/reactRouterWrapper';
import ContentStyles from '@/components/common/ContentStyles';
import { ContentItemBody } from '@/components/contents/ContentItemBody';
import PostsUserAndCoauthors from '@/components/posts/PostsUserAndCoauthors';
import FormatDate from '@/components/common/FormatDate';
import Loading from '@/components/vulcan-core/Loading';

const ROOT_CLASSES = "border-b border-grey-alpha/20 bg-panel-darken02 px-4 py-3";

const ModerationCommentPostContext = ({ postId, showOpeningText }: {
  postId: string;
  showOpeningText: boolean;
}) => {
  const { forumType } = useForumType();
  const { loading, data } = usePostForTooltip(postId);
  const post = data?.post?.result;

  if (loading) {
    return <div className={ROOT_CLASSES}><Loading /></div>;
  }
  if (!post) {
    return null;
  }

  const highlight = post.contentsExcerpt?.htmlHighlight;

  return (
    <div className={ROOT_CLASSES}>
      <Link to={postGetPageUrl(post)} className="block text-grey-600">
        {post.title}
      </Link>
      <div className="mt-1 flex flex-wrap items-center gap-2.5 text-[13px] text-grey-600">
        <span>{postGetKarma(post, forumType)} karma</span>
        {post.user && <PostsUserAndCoauthors post={post} />}
        <FormatDate date={post.postedAt} />
      </div>
      {showOpeningText && highlight && (
        <ContentStyles contentType="postHighlight" className="mt-2.5 max-h-60 overflow-y-auto pr-2 font-sans text-[14px] leading-5 wrap-anywhere [&_blockquote]:font-sans! [&_h1]:font-sans! [&_h1]:text-[15px] [&_h2]:font-sans! [&_h2]:text-[15px] [&_h3]:font-sans! [&_h3]:text-[15px] [&_h4]:font-sans! [&_hr]:hidden [&_img]:hidden [&_li]:font-sans! [&_li]:text-[14px]! [&_li]:leading-5! [&_p]:font-sans">
          <ContentItemBody
            dangerouslySetInnerHTML={{ __html: highlight }}
            description={`post ${post._id}`}
          />
          <Link to={postGetPageUrl(post)} className="mt-2 block type-comment text-[13px] text-grey-600">
            Continue reading
          </Link>
        </ContentStyles>
      )}
    </div>
  );
};

export default ModerationCommentPostContext;
