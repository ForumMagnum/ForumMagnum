import React from 'react';
import { RecommendationsAlgorithm } from '../../lib/collections/users/recommendationSettings';
import { Link } from '../../lib/reactRouterWrapper';
import { ReviewYear, REVIEW_YEAR } from '../../lib/reviewUtils';
import SingleColumnSection from '../common/SingleColumnSection';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import SectionTitle from "../common/SectionTitle";
import RecommendationsList from "../recommendations/RecommendationsList";
import PostsItem from "../posts/PostsItem";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const PostsListWithVotesQuery = gql(`
  query FrontpageBestOfLWWidget($documentId: String) {
    post(input: { selector: { documentId: $documentId } }) {
      result {
        ...PostsListWithVotes
      }
    }
  }
`);

const styles = defineStyles('FrontpageBestOfLWWidget', () => ({
  title: {
    // This is how much text-shadow you need in order to have the black text reliably show up against complex dark backgrounds
    textShadow: Array.from({ length: 16 }, (_, i) => "0 0 35px rgb(250 255 250)").join(", ")
  },
}), { allowNonThemeColors: true });

export const recommendationsAlgorithm: RecommendationsAlgorithm = {
  method: 'sample',
  count: 2,
  scoreOffset: 0,
  scoreExponent: 0,
  personalBlogpostModifier: 0,
  frontpageModifier: 0,
  curatedModifier: 0,
  includePersonal: true,
  includeMeta: true,
  reviewFinal: REVIEW_YEAR,
  onlyUnread: false,
  excludeDefaultRecommendations: true
}

export const FrontpageBestOfLWWidget = ({reviewYear}: {
  reviewYear: ReviewYear
}) => {
  const classes = useStyles(styles);
  const { data } = useQuery(PostsListWithVotesQuery, {
    variables: { documentId: "zajNa9fdr8JYJpxrG" },
  });
  const postVoting = data?.post?.result;
  
  return <div className="relative z-frontpage-splash-image mx-auto mt-[200px] mb-5 max-w-section">
    <Link className="hover:opacity-100!" to="/posts/zajNa9fdr8JYJpxrG/voting-results-for-the-2021-review"><img className="absolute -top-[245px] left-1/2 z-frontpage-splash-image max-w-[115%] -translate-x-1/2 translate-y-0 max-md:-top-[145px] max-md:w-full" src={"https://res.cloudinary.com/lesswrong-2-0/image/upload/v1644368355/enlarge_books-8_bk0yj6_eoige0_gpqvvr.webp"}/></Link>
    <SingleColumnSection>
      <div className={classes.title}><SectionTitle title={`Best of LessWrong ${reviewYear}`}>
      </SectionTitle></div>
      {postVoting && <PostsItem post={postVoting} translucentBackground forceSticky />}
      <RecommendationsList algorithm={recommendationsAlgorithm} translucentBackground/>
    </SingleColumnSection>
  </div>;
}

export default FrontpageBestOfLWWidget;


