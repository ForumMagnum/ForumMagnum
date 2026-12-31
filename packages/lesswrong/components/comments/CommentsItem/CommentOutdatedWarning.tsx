import React from 'react';
import { extractVersionsFromSemver } from '../../../lib/editor/utils';
import HistoryIcon from '@/lib/vendor/@material-ui/icons/src/History';
import { Link } from '../../../lib/reactRouterWrapper';
import { postGetPageUrl } from '@/lib/collections/posts/helpers';
import LWTooltip from "../../common/LWTooltip";

interface PostWithVersion {
  contentsExcerpt: {
    version: string
  }
}

function postHadMajorRevision(comment: CommentsList, post: PostsMinimumInfo|PostWithVersion) {
  if (!comment?.postVersion || !(post as PostWithVersion)?.contentsExcerpt?.version) {
    return false
  }
  const { major: origMajorPostVer } = extractVersionsFromSemver(comment.postVersion)
  const { major: currentMajorPostVer } = extractVersionsFromSemver((post as PostWithVersion).contentsExcerpt.version)

  if (origMajorPostVer === 0) {
    return currentMajorPostVer > 1;
  } else {
    return origMajorPostVer < currentMajorPostVer
  }
}

const CommentOutdatedWarning = ({comment, post}: {
  comment: CommentsList,
  post: PostsMinimumInfo,
}) => {
  if (!postHadMajorRevision(comment, post))
    return null;
  return <CommentOutdatedWarningIcon comment={comment} post={post}/>
};

const CommentOutdatedWarningIcon = ({comment, post}: {
  comment: CommentsList,
  post: PostsMinimumInfo,
}) => {
  const postUrlAtCommentTime = `${postGetPageUrl(post)}?revision=${comment.postVersion}`;
  return <span className="relative float-right max-sm:float-none max-sm:block">
    <LWTooltip title="The top-level post had major updates since this comment was created. Click to see post at time of creation.">
      <Link to={postUrlAtCommentTime}><HistoryIcon className="relative top-0.5 [font-size:inherit]"/> Response to previous version </Link>
    </LWTooltip>
  </span>;
}

export default CommentOutdatedWarning;
