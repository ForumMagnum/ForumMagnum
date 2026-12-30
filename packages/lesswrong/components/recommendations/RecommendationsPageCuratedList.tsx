import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import {AnalyticsContext} from "../../lib/analyticsEvents";
import { useCurrentUser } from '../common/withUser';
import { hasCuratedPostsSetting } from '../../lib/instanceSettings';
import PostsList2 from "../posts/PostsList2";
import SingleColumnSection from "../common/SingleColumnSection";
import SectionTitle from "../common/SectionTitle";
import SunshineCuratedSuggestionsList from "../sunshineDashboard/SunshineCuratedSuggestionsList";

const RecommendationsPageCuratedList = () => {
  const { forumType } = useForumType();
  const currentUser = useCurrentUser()

  return (
    <div>
      <AnalyticsContext pageContext={"curatedPage"}>
        {hasCuratedPostsSetting.get(forumType) && <SingleColumnSection>
          <AnalyticsContext pageSectionContext={"curatedPosts"} capturePostItemOnMount>
            <SectionTitle title="Curated Posts"/>
            <PostsList2
              terms={{view:"curated", limit: 12}}
              showNoResults={false}
              boxShadow={false}
              curatedIconLeft={true}
            />
          </AnalyticsContext>
        </SingleColumnSection>}
        {hasCuratedPostsSetting.get(forumType) && currentUser?.isAdmin && <div className="absolute top-[65px] right-0 w-[210px] max-lg:hidden">
          <SunshineCuratedSuggestionsList limit={50}/>
        </div>}
      </AnalyticsContext>
    </div>
  )
};

export default RecommendationsPageCuratedList


