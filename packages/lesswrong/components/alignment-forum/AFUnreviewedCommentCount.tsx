import React from 'react';
import ContentStyles from '../common/ContentStyles';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const SuggestAlignmentCommentMultiQuery = gql(`
  query multiCommentAFUnreviewedCommentCountQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {
    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...SuggestAlignmentComment
      }
      totalCount
    }
  }
`);

const AFUnreviewedCommentCount = ({ post }: {
  post: PostsBase,
}) => {
  //this gets number of comments submitted by non-members or suggested by members that haven't been processed yet
  const { data, loading } = useQuery(SuggestAlignmentCommentMultiQuery, {
    variables: {
      selector: { alignmentSuggestedComments: { postId: post._id } },
      limit: 10,
      enableTotal: false,
    },
    fetchPolicy: 'cache-and-network',
    notifyOnNetworkStatusChange: true,
  });
  
  const count = data?.comments?.results?.length ?? 0;
  
 if (loading || !count) {
   return null
 } else {
   return (
     <ContentStyles contentType="comment" className="mt-8 flex justify-center font-normal">
       {`There are ${count} comments pending acceptance to the Alignment Forum.`}
       <a href={`https://www.lesswrong.com/posts/${post._id}`} className="ml-1">View them on LessWrong.</a>
     </ContentStyles>
   );
 }
}

export default AFUnreviewedCommentCount;


