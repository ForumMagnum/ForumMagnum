import React from 'react';
import classNames from 'classnames';
import { postGetPageUrl } from '../../lib/collections/posts/helpers';
import { getReviewPhase, REVIEW_YEAR } from '../../lib/reviewUtils';
import { POSTS_PAGE_TITLE_CLASSES } from '../posts/PostsPage/PostsPageTitle';
import { Link } from '../../lib/reactRouterWrapper';
import KeyboardBackspaceIcon from '@/lib/vendor/@material-ui/icons/src/KeyboardBackspace';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import ReviewPostComments from "./ReviewPostComments";
import PostsHighlight from "../posts/PostsHighlight";
import PingbacksList from "../posts/PingbacksList";
import Loading from "../vulcan-core/Loading";

const PostsListQuery = gql(`
  query ReviewVotingExpandedPost($documentId: String) {
    post(input: { selector: { documentId: $documentId } }) {
      result {
        ...PostsList
      }
    }
  }
`);

const ReviewVotingExpandedPost = ({post, setExpandedPost}: {
  post?: PostsReviewVotingList|null,
  setExpandedPost: (post: PostsReviewVotingList|null) => void
}) => {
  const { loading, data } = useQuery(PostsListQuery, {
    variables: { documentId: post?._id },
    fetchPolicy: "cache-first",
  });
  const postWithContents = data?.post?.result;

  const newPost = post || postWithContents

  if (!newPost) return null

  return <div className="mx-auto my-0 max-w-post-column">
    <div className="mb-[30px] flex cursor-pointer items-center type-body2 text-grey-400 hover:opacity-50" onClick={() => setExpandedPost(null)}>
      Back <KeyboardBackspaceIcon className="ml-3 rotate-180"/>
    </div>
    <Link to={postGetPageUrl(newPost)}  className={classNames(
      POSTS_PAGE_TITLE_CLASSES,
      "type-display3 mb-9! block font-header",
    )}>
      {newPost.title}
    </Link>
    {postWithContents && <PostsHighlight post={postWithContents} maxLengthWords={200} forceSeeMore />}
    {loading && <Loading/>}

    <div>
      <PingbacksList postId={newPost._id} limit={3}/>
      {(getReviewPhase() !== "VOTING") && <ReviewPostComments
        title="Review"
        terms={{
          view: "reviews",
          reviewYear: REVIEW_YEAR, 
          postId: newPost._id,
        }}
        post={newPost}
      />}
      <ReviewPostComments
        title="Recent Comment"
        terms={{
          view: "postsItemComments", 
          postId: newPost._id,
          limit:7
        }}
        post={newPost}
      />
    </div>
  </div>
}

export default ReviewVotingExpandedPost;


