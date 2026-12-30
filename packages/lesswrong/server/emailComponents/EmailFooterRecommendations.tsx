import React from 'react';
import { postGetAbsolutePageUrl } from '../../lib/collections/posts/helpers';
import { RecommendationsAlgorithm } from '../../lib/collections/users/recommendationSettings';
import { EmailContextType } from "./emailContext";
import { emailUseQuery } from '../vulcan-lib/query';
import { gql } from '@/lib/generated/gql-codegen';

export const EmailFooterRecommendations = async ({emailContext}: {
  emailContext: EmailContextType
}) => {
  const algorithm: RecommendationsAlgorithm = {
    method: "sample",
    count: 5,
    scoreOffset: 0,
    scoreExponent: 3,
    personalBlogpostModifier: 0,
    includePersonal: false,
    includeMeta: false,
    frontpageModifier: 10,
    curatedModifier: 50,
    onlyUnread: true,
  }
  
  const recommendationsResult = await emailUseQuery(gql(`
    query EmailFooterRecommendationsQuery($count: Int, $algorithm: JSON) {
      Recommendations(count: $count, algorithm: $algorithm) {
        ...PostsListWithVotesAndSequence
      }
    }
  `), {
    variables: {
      count: algorithm.count,
      algorithm: algorithm,
    },
    emailContext
  });
  const recommendations = recommendationsResult?.data?.Recommendations;
  emailContext.footerRecommendationPostIds = recommendations?.map(post => post._id) ?? [];

  return <>
    <h2 className="text-[1rem]">Other Recommended Posts</h2>
    <ul>
      {/* TODO: Watch for this referrer */}
      {recommendations?.map(post => <li key={post._id}><a href={`${postGetAbsolutePageUrl(post, emailContext.resolverContext.forumType)}?referrer=emailfooter`}>{post.title}</a></li>)}
    </ul>
  </>
}

