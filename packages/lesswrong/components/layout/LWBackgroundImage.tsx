import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { registerComponent } from '@/lib/vulcan-lib/components';
import CloudinaryImage2 from "@/components/common/CloudinaryImage2";
import { isHomeRoute, isRouteWithLeftNavigationColumn } from '@/lib/routeChecks';
import { useCookiesWithConsent } from '../hooks/useCookiesWithConsent';
import { HIDE_SOLSTICE_GLOBE_COOKIE } from '@/lib/cookies/cookies';
import { Inkhaven2026Banner, INKHAVEN_RESIDENCY_3_END, INKHAVEN_RESIDENCY_3_START } from '../seasonal/Inkhaven2026Banner';
import { LessOnline2026Banner } from '../seasonal/LessOnline2026Banner';
import withErrorBoundary from '@/components/common/withErrorBoundary';
import { getReviewPhase, reviewResultsPostPath } from '@/lib/reviewUtils';
import { useCurrentTime } from '@/lib/utils/timeUtil';
import { Link } from '@/lib/reactRouterWrapper';
import { usePrerenderablePathname } from '../next/usePrerenderablePathname';
import { useIsPetrovDayRitualActive } from '../seasonal/petrovDay/petrov-day-story/useIsPetrovDayRitualActive';
import dynamic from 'next/dynamic';

const PetrovDayStory = dynamic(() => import('../seasonal/petrovDay/petrov-day-story/PetrovDayStory'), { loading: () => null });

function useIsInkhaven2026Active(): boolean {
  const now = useCurrentTime();
  return now >= INKHAVEN_RESIDENCY_3_START && now < INKHAVEN_RESIDENCY_3_END;
}

// LessOnline 2026 banner active period
const LESSONLINE_2026_START = new Date('2026-03-17T00:00:00-07:00');
const LESSONLINE_2026_EARLY_BIRD_END = new Date('2026-04-08T00:00:00-07:00');
const LESSONLINE_2026_END = new Date('2026-03-26T00:00:00-07:00');

function useIsLessOnline2026Active(): { active: boolean; earlyBirdEndDate: Date } {
  const now = useCurrentTime();
  return {
    active: now >= LESSONLINE_2026_START && now < LESSONLINE_2026_END,
    earlyBirdEndDate: LESSONLINE_2026_EARLY_BIRD_END,
  };
}

const backgroundImageWidth = '57vw';
const backgroundImageMaxWidth = '1000px';
const backgroundImageResponsive = { widths: [1000, 1600], sizes: `min(${backgroundImageWidth}, ${backgroundImageMaxWidth})` };

const BACKGROUND_IMAGE_CLASSES = "absolute -top-[70px] -right-[334px] w-[57vw] max-w-[1000px] [-webkit-mask-image:radial-gradient(ellipse_at_center_top,var(--lw-color-always-black)_55%,transparent_70%)] min-[2000px]:right-0";
const IMAGE_COLUMN_CLASSES = "absolute top-0 right-0 h-screen w-[57vw] overflow-x-clip max-md:hidden";

export const LWBackgroundImage = () => {
  const { forumType } = useForumType();
  const pathname = usePrerenderablePathname();
  const isHomePage = isHomeRoute(pathname, forumType);

  const [cookies, setCookie] = useCookiesWithConsent([HIDE_SOLSTICE_GLOBE_COOKIE]);
  const hideGlobeCookie = cookies[HIDE_SOLSTICE_GLOBE_COOKIE] === "true";

  const standaloneNavigation = isRouteWithLeftNavigationColumn(pathname);
  const defaultImage = standaloneNavigation ? <div className={IMAGE_COLUMN_CLASSES}>
    {/* Background image shown in the top-right corner of LW. The
    * loading="lazy" prevents downloading the image if the
    * screen-size is such that the image will be hidden by a
    * breakpoint. */}
    <CloudinaryImage2
      loading="lazy"
      responsive={backgroundImageResponsive}
      className={BACKGROUND_IMAGE_CLASSES}
      publicId="ohabryka_Topographic_aquarelle_book_cover_by_Thomas_W._Schaller_f9c9dbbe-4880-4f12-8ebb-b8f0b900abc1_m4k6dy_734413"
      darkPublicId={"ohabryka_Topographic_aquarelle_book_cover_by_Thomas_W._Schaller_f9c9dbbe-4880-4f12-8ebb-b8f0b900abc1_m4k6dy_734413_copy_lnopmw"}
    />
  </div> : null

  // TODO: clean up related code in FundraisingThermometer when we disable/remove solstice season.
  // let homePageImage = (standaloneNavigation && isHomePage && !hideGlobeCookie) ? <SolsticeSeasonBanner /> : defaultImage
  
  // Show event banners on homepage during active periods. Petrov Day takes precedence over LessOnline, which takes precedence over Inkhaven.
  let homePageImage = defaultImage;
  const inkhaven2026Active = useIsInkhaven2026Active();
  const lessOnline2026 = useIsLessOnline2026Active();
  const petrovDayRitualActive = useIsPetrovDayRitualActive();
  if (standaloneNavigation && isHomePage) {
    if (petrovDayRitualActive) {
      homePageImage = <PetrovDayStory variant="sidebar"/>;
    } else if (lessOnline2026.active) {
      homePageImage = <LessOnline2026Banner earlyBirdEndDate={lessOnline2026.earlyBirdEndDate} />;
    } else if (inkhaven2026Active) {
      homePageImage = <Inkhaven2026Banner />;
    }
  }

  // const showSolsticeButton = standaloneNavigation && isHomePage && hideGlobeCookie

  // if (reviewIsActive() && getReviewPhase() === 'VOTING' && isHomePage && standaloneNavigation) {
  //   homePageImage = <ReviewVotingCanvas />
  // }

  const reviewCompleteImage = <div className={IMAGE_COLUMN_CLASSES}>
    <Link className="absolute top-[715px] right-[250px] z-review-voting-canvas block w-[200px] text-center opacity-60 hover:opacity-40 max-[1600px]:top-[690px] max-[1600px]:right-[100px] max-[1400px]:top-[650px] max-[1400px]:right-[35px] [&_h1]:mt-5 [&_h1]:mb-0 [&_h1]:font-header [&_h1]:text-[2.8rem] [&_h1]:leading-[2.6rem] [&_h1]:font-semibold [&_h3]:mt-4 [&_h3]:mb-1.5 [&_h3]:text-[1.4rem] [&_h3]:leading-[1.2] [&_h3]:italic [&_h3]:opacity-50" to={reviewResultsPostPath}>
      <h1>Thank YOU for Voting!</h1>
      <h3>View Results</h3>
    </Link>
    <CloudinaryImage2
      loading="lazy"
      responsive={backgroundImageResponsive}
      className={BACKGROUND_IMAGE_CLASSES}
      publicId="happyWizard_mmmnjx"
      darkPublicId={"happyWizard_mmmnjx"}
    />
  </div>;

  if (getReviewPhase() === 'RESULTS' && isHomePage && standaloneNavigation) {
    homePageImage = reviewCompleteImage;
  }

  return <div className="absolute top-0 right-0">
    {homePageImage}
    {/* {showSolsticeButton && (
      <button
        className={classes.showSolsticeButton}
        onClick={() => setCookie(HIDE_SOLSTICE_GLOBE_COOKIE, "false")}
      >
        Show Solstice Season
      </button>
    )} */}
  </div>;
}

export default registerComponent('LWBackgroundImage', LWBackgroundImage, {
  areEqual: "auto",
  hocs: [withErrorBoundary],
});


