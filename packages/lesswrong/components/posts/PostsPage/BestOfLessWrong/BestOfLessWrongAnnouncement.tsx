import React from 'react';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import groupBy from 'lodash/groupBy';
import { REVIEW_YEAR } from '@/lib/reviewUtils';
import { Link } from '@/lib/reactRouterWrapper';
import { postGetPageUrl } from '@/lib/collections/posts/helpers';
import SingleColumnSection from "../../../common/SingleColumnSection";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

// allowNonThemeColors

const ReviewWinnerAnnouncementMultiQuery = gql(`
  query multiReviewWinnerBestOfLessWrongAnnouncementQuery($selector: ReviewWinnerSelector, $limit: Int, $enableTotal: Boolean) {
    reviewWinners(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...ReviewWinnerAnnouncement
      }
      totalCount
    }
  }
`);

const BestOfLessWrongAnnouncement = () => {
  const { data } = useQuery(ReviewWinnerAnnouncementMultiQuery, {
    variables: {
      selector: { bestOfLessWrongAnnouncement: {} },
      limit: 18,
      enableTotal: false,
    },
    notifyOnNetworkStatusChange: true,
  });

  const results = data?.reviewWinners?.results;

  const topPerCategory = groupBy(results, 'category');
  const sections = {
    'Rationality': {
      img: 'https://res.cloudinary.com/lesswrong-2-0/image/upload/c_crop,w_0.15,x_0.29,y_-0.05,h_1/dpr_2.0,w_1080/f_auto,q_auto/v1708753260/ohabryka_Aquarelle_sketch_by_Thomas_W._Schaller_inspired_by_top_09275054-eb84-43c4-9cfa-4a05e1818c9e_rmov5i.png',
      topThree: topPerCategory['rationality']?.slice(0, 3),
    },
    'Modeling': {
      img: 'https://res.cloudinary.com/lesswrong-2-0/image/upload/a_hflip/c_crop,w_1,x_0,y_0.05,h_1/dpr_2.0,w_1080/f_auto,q_auto/v1708753450/ohabryka_Aquarelle_sketch_by_Thomas_W._Schaller_inspired_by_top_15ba02c3-b268-45f1-a780-322bbaa6fc22_eu9l0l.png',
      topThree: topPerCategory['modeling']?.slice(0, 3),
    },
    'Optimization': {
      img: 'https://res.cloudinary.com/lesswrong-2-0/image/upload/c_crop,a_hflip,w_0.99,x_-0.35,y_0.2,h_1/dpr_2.0,w_1080/f_auto,q_auto/v1708753382/ohabryka_Aquarelle_sketch_by_Thomas_W._Schaller_inspired_by_top_242eda7f-95a9-4c3b-8090-991a1b11286f_xcjhxq.png',
      topThree: topPerCategory['optimization']?.slice(0, 3),
    },
    'AI Safety': {
      img: 'https://res.cloudinary.com/lesswrong-2-0/image/upload/c_crop,w_0.801,x_0.6,y_0.4,h_1/dpr_2.0,w_1080/f_auto,fl_progressive,q_auto/v1708570131/lwbot_topographic_watercolor_artwork_of_a_giant_robot_hand_gent_e4e9f305-9611-4787-8768-d7af3d702ed4_ta2ii9.png',
      topThree: topPerCategory['ai safety']?.slice(0, 3),
    },
    'AI Strategy': {
      img: 'https://res.cloudinary.com/lesswrong-2-0/image/upload/c_crop,w_0.99,x_0,y_0,h_1/dpr_2.0,w_1080/f_auto,q_auto/v1708753570/ohabryka_Aquarelle_sketch_by_Thomas_W._Schaller_inspired_by_top_8dda30ee-71d6-4b24-80c7-a8499a5b25c6_uacvgk.png',
      topThree: topPerCategory['ai strategy']?.slice(0, 3),
    },
    'Practical': {
      img: 'https://res.cloudinary.com/lesswrong-2-0/image/upload/c_crop,w_0.651,x_0.32,y_0.05,h_1/dpr_2.0,w_1080/f_auto,q_auto/v1708974564/ohabryka_Aquarelle_sketch_by_Thomas_W._Schaller_inspired_by_top_4f6449e2-569b-48a3-b878-a400315b3ef0_hqutxe.png',
      topThree: topPerCategory['practical']?.slice(0, 3),
    },
  }

  return (
    <AnalyticsContext pageSectionContext="bestOfLessWrongAnnouncement">
      <SingleColumnSection>
        <div className="flex items-center justify-between">
          <Link to={`/posts/sHvByGZRCsFuxtTKr/voting-results-for-the-2023-review`} className="mt-3 type-title mb-4 block text-[40px] text-balance text-grey-800 max-md:text-[40px] max-sm:mt-2 max-sm:mb-2.5 max-sm:text-[32px]">
            Best of LessWrong {REVIEW_YEAR}
          </Link>
          <Link to={`/bestoflesswrong`} className="relative top-0.5 type-body1 type-comment text-[1.1rem] text-[#616161] uppercase max-md:hidden">
            View All 
          </Link>
        </div>
        <div className="group/categories-container flex flex-row flex-wrap justify-between max-sm:-mb-4">
          {Object.keys(sections).map(category => {
            const section = sections[category as keyof typeof sections];
            return <div className="relative mb-2 w-[calc(16.6%_-_3px)] cursor-pointer overflow-hidden hover:opacity-100 max-md:w-[calc(33.3%_-_3px)]" key={category}>
              <div className="relative h-[360px] w-full overflow-hidden max-md:h-[180px]">
                <Link to={`/bestoflesswrong?category=${category.toLowerCase()}#year-category-section`} className="absolute top-0 left-0 z-1 h-full w-full md:hidden"/>
                <img src={section.img} className="h-[360px] w-full rounded-[2px] object-cover object-center filter-[brightness(0.85)_saturate(1)] transition-opacity duration-200 ease-in-out max-md:h-[180px] md:group-hover/categories-container:filter-[brightness(0.5)_saturate(.5)]"/>
                <div className="absolute top-0 left-0 flex h-full w-full flex-col max-md:hidden">
                  {section.topThree?.map(({post, _id}, index) => {
                    if (!post) return null;
                    return <Link key={_id} to={postGetPageUrl(post)} className="group/winner-item relative z-1 mb-px h-[120px] w-full cursor-pointer overflow-hidden border-b border-grey-alpha/10 md:group-hover/categories-container:border-[#eee] md:group-hover/categories-container:opacity-100 md:group-hover/categories-container:last:border-b-0">
                      <div className="absolute top-0 left-0 z-1 h-full w-full bg-paper opacity-0 group-hover/winner-item:opacity-20" />
                      <div className="absolute inset-x-2 top-2 type-body2 text-[13px] leading-[1.2] text-[#e0e0e0] opacity-0 transition-opacity duration-200 ease-in-out text-shadow-[0px_0px_3px_var(--lw-color-always-black),0_0_5px_var(--lw-color-always-black)] group-hover/winner-item:text-[#f5f5f5] md:group-hover/categories-container:opacity-100">
                        {post?.title}
                      </div>
                      <div className="absolute bottom-2 left-2 type-body2 text-[0.9rem] leading-[1.2] text-[#9e9e9e] opacity-0 transition-opacity duration-100 ease-in-out text-shadow-[0_0_4px_rgba(0,0,0,0.8)] group-hover/winner-item:text-[#e0e0e0] max-md:hidden md:group-hover/categories-container:opacity-100">#{index + 1} in {category}</div>
                    </Link>
                  })}
                </div>
              </div>
              <div className="absolute top-[48%] left-1/2 mt-3 -translate-1/2 text-center type-body1 font-header text-[18px] leading-[1.2] font-semibold whitespace-nowrap text-always-white backdrop-blur-[1px] text-shadow-[0_0_4px_rgba(0,0,0,0.8),0_0_8px_rgba(0,0,0,0.2)] md:group-hover/categories-container:opacity-0">
                {category}
              </div>
            </div>
            })}
        </div>
      </SingleColumnSection>
    </AnalyticsContext>
  )
}

export default BestOfLessWrongAnnouncement;
