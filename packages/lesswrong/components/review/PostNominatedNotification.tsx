import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { forumTitleSetting } from '../../lib/instanceSettings';
import { getReviewNameInSitu, REVIEW_YEAR } from '../../lib/reviewUtils';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import Loading from "../vulcan-core/Loading";
import PostsTitle from "../posts/PostsTitle";
import ReviewPostButton from "./ReviewPostButton";
import LWTooltip from "../common/LWTooltip";
import ContentStyles from "../common/ContentStyles";

const PostsListQuery = gql(`
  query PostNominatedNotification($documentId: String) {
    post(input: { selector: { documentId: $documentId } }) {
      result {
        ...PostsList
      }
    }
  }
`);

const PostNominatedNotification = ({postId}: {postId: string}) => {
  const { forumType } = useForumType();
  const { loading, data } = useQuery(PostsListQuery, {
    variables: { documentId: postId },
    fetchPolicy: 'cache-first',
  });
  
  const post = data?.post?.result;

  if (loading) return <div className="w-[400px] py-2">
    <Loading/>
  </div>

  if (!post) return <div className="w-[400px] p-3">Error</div>

  return <div className="w-[400px] p-3">
    <PostsTitle post={post}/>
    <ContentStyles contentType="comment">
      <p>Your post has been nominated for the {getReviewNameInSitu()}.</p>
      <p>You're encouraged to write a self-review, exploring how you think about the post today. Do you still endorse it? Have you learned anything new that adds more depth? How might you improve the post? What further work do you think should be done exploring the ideas here?</p>
      <div className="p-2 text-center">
        <ReviewPostButton post={post} year={REVIEW_YEAR+""} reviewMessage={<LWTooltip title={`Write up your thoughts on what was good about a post, how it could be improved, and how you think stands the tests of time as part of the broader ${forumTitleSetting.get(forumType)} conversation`} placement="bottom">
            <div className="p-2 text-center">Write a Review</div>
          </LWTooltip>}/>
      </div>
    </ContentStyles>
  </div>
}

export default PostNominatedNotification;


