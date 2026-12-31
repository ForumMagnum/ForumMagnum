import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import Info from '@/lib/vendor/@material-ui/icons/src/Info';
import { siteNameWithArticleSetting } from '../../../lib/instanceSettings';
import { useCurrentUser } from '../../common/withUser';
import { getReviewPhase, postEligibleForReview, reviewIsActive } from '../../../lib/reviewUtils';
import { Link } from '../../../lib/reactRouterWrapper';
import { isFriendlyUI } from '../../../themes/forumTheme';
import UsersNameDisplay from "../../users/UsersNameDisplay";
import AlignmentPendingApprovalMessage from "../../alignment-forum/AlignmentPendingApprovalMessage";
import LinkPostMessage from "../LinkPostMessage";
import PostsRevisionMessage from "./PostsRevisionMessage";
import LWTooltip from "../../common/LWTooltip";
import PostPageReviewButton from "./PostPageReviewButton";
import RejectionNotice from "./RejectionNotice";
import { BOOKUI_LINKPOST_WORDCOUNT_THRESHOLD } from '@/components/posts/PostsPage/constants';

const getShortformDraftMessage = () => isFriendlyUI()
  ? "This is a special post that holds your quick takes. Because it's marked as a draft, your quick takes will not be displayed. To un-draft it, pick Edit from the menu above, then click Publish."
  : "This is a special post that holds your short-form writing. Because it's marked as a draft, your short-form posts will not be displayed. To un-draft it, pick Edit from the menu above, then click Publish.";

const newUserProcessingTimeHours = 72;

const PostBodyPrefix = ({post, revision}: {
  post: PostsWithNavigation|PostsWithNavigationAndRevision|PostsList|SunshinePostsList,
  revision?: string,
}) => {
  const { forumType } = useForumType();
  const currentUser = useCurrentUser();

  return <>
    {reviewIsActive() && postEligibleForReview(post) && getReviewPhase() !== "RESULTS" && <PostPageReviewButton post={post}/>}

    <AlignmentPendingApprovalMessage post={post} />

    {post.shortform && post.draft && <div className="type-content-notice max-w-[600px] type-post">
      {getShortformDraftMessage()}
    </div>}
    {post.shortform && !post.draft && <div className="type-content-notice max-w-[600px] type-post">
      <>
        This is a special post for quick takes by <UsersNameDisplay user={post.user}/>. Only they can create top-level comments. Comments here also appear on the <Link to="/quicktakes">Quick Takes page</Link> and <Link to="/allPosts">All Posts page</Link>.
      </>
    </div>}

    {post.rejected && <RejectionNotice rejectedReason={post.rejectedReason}/>}
    {!post.rejected && post.authorIsUnreviewed && !post.draft && <div className="type-content-notice max-w-[600px] type-post">
      {currentUser?._id === post.userId
        ? "Because this is your first post, this post is awaiting moderator approval."
        : "This post is unlisted and is still awaiting moderation.\nUsers' first posts need to be approved by a moderator."
      }
      <LWTooltip title={<p>
        New users' first posts on {siteNameWithArticleSetting.get(forumType)} are checked by moderators before they appear on the site.
        Most posts will be approved within {newUserProcessingTimeHours} hours; posts that are spam or that don't meet site
        standards will be deleted. After you've had a post approved, future posts will appear
        immediately without waiting for review.
      </p>}>
        <Info className="ml-2 size-4 align-top text-grey-alpha/40"/>
      </LWTooltip>
    </div>}
    {(isFriendlyUI() || ((post.contentsExcerpt?.wordCount ?? 0) < BOOKUI_LINKPOST_WORDCOUNT_THRESHOLD)) && <LinkPostMessage post={post} negativeTopMargin={isFriendlyUI()} />}
    {revision && post.contentsExcerpt && <PostsRevisionMessage post={post} />}
  </>;
}

export default PostBodyPrefix;


