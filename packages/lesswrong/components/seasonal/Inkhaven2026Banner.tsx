import React from 'react';
import classNames from 'classnames';
import { AnalyticsContext } from "../../lib/analyticsEvents";
import { defineStyles, useStyles } from '../hooks/useStyles';
import CloudinaryImage2 from "../common/CloudinaryImage2";
import { breakpoints } from "@/lib/breakpoints";

// Frontpage campaign: originally 10 days from 2026-08-28; currently through EOD 2026-10-10 PT.
export const INKHAVEN_RESIDENCY_3_SPOTLIGHT_ID = 'SbqCm443KuNuxoZKt';
export const INKHAVEN_RESIDENCY_3_START = new Date('2026-10-08T00:00:00-07:00');
export const INKHAVEN_RESIDENCY_3_END = new Date('2026-10-11T00:00:00-07:00');
export const INKHAVEN_RESIDENCY_3_EARLY_BIRD_LINE = 'Final Application Deadline is Oct 10';
export const INKHAVEN_RESIDENCY_3_EARLY_BIRD_DESCRIPTION_HTML = '<p>Want to become a great blogger? Join a cohort of ~40 promising writers for an intense month focused on the art and craft of writing, where everyone will publish a blogpost every single day. With 1-1 support from people including Scott Alexander, Max Harms, Scott Sumner, and more. Nov 10–Dec 11, at Lighthaven, CA.</p>';
const INKHAVEN_RESIDENCY_3_BANNER_PUBLIC_ID = 'ChatGPT_Image_Aug_29_2026_09_46_57_AM_uynuti';

const styles = defineStyles("Inkhaven2026Banner", (theme: ThemeType) => ({
  inkhavenBannerText: {
    position: 'absolute',
    right: 16,
    bottom: 88,
    color: theme.palette.greyAlpha(0.87),
    textShadow: `0 0 3px ${theme.palette.background.default}, 0 0 3px ${theme.palette.background.default}`,
    textAlign: 'right',
    width: 500,
    [breakpoints.down(1600)]: {
      width: 400,
    },
    [breakpoints.down(1380)]: {
      width: 360
    },
    [breakpoints.down(1280)]: {
      width: 320,
    },
    pointerEvents: 'auto',
    '& h2': {
      fontSize: 'clamp(2.5rem, 3vw, 4rem)',
      lineHeight: '1.2',
      margin: 0,
      '& a': {
        color: 'inherit',
        textDecoration: 'none',
      }
    },
    '& h3': {
      fontSize: 'clamp(1.5rem, 1.5vw, 2.2rem)',
      margin: 0,
      lineHeight: '1.2',
      marginBottom: 8,
    },
    '& button': {
      fontFamily: "var(--lw-font-sans)",
      backgroundColor: theme.palette.primary.main,
      opacity: 0.9,
      border: 'none',
      color: theme.palette.text.alwaysWhite,
      borderRadius: '3px',
      textAlign: 'center',
      padding: '8px 14px',
      cursor: 'pointer',
      '&:hover': {
        opacity: 1,
      },
      '& a': {
        color: 'inherit',
        textDecoration: 'none',
      },
      fontWeight: '600',
      fontSize: '22px',
    }
  },
}));

export const Inkhaven2026Banner = () => {
  const classes = useStyles(styles);

  return (
    <AnalyticsContext pageSectionContext="inkhaven2026Banner">
      <div className="pointer-events-none absolute inset-x-0 top-0 z-frontpage-splash-image h-screen max-[1200px]:hidden">
        <div className="absolute -top-2.5 right-0 h-screen w-[560px] max-[1200px]:hidden">
          <CloudinaryImage2
            publicId={INKHAVEN_RESIDENCY_3_BANNER_PUBLIC_ID}
            objectFit="contain"
            imgProps={{c: "limit", g: "auto", f: "png"}}
            className={classNames(
              "block h-auto max-h-[96vh] w-full object-contain object-top-right",
              // Wider/shorter asset than the previous plume; keep origin top-right and
              // scale up so the typewriter scene stays a similar size in the gutter.
              "origin-top-right transform-[translate(calc(-110px_+_(0.6_*_clamp(2.5rem,3vw,4rem)_*_1.2)),calc(-2vh_-_10px_-_(1.4_*_clamp(2.5rem,3vw,4rem)_*_1.2)))]",
            )}
          />
        </div>
        <div className={classNames("type-post", classes.inkhavenBannerText)}>
          <h2><a href="https://www.inkhaven.blog">Inkhaven<br /><span className="whitespace-nowrap">Residency #3</span></a></h2>
          <h3>Final Application Deadline is Oct 10</h3>
          <div className="mb-4! ml-auto max-w-[365px] text-right type-comment text-[16px]! not-italic max-[1380px]:max-w-80 max-lg:max-w-[280px]">
            A month-long writing residency. Publish a blogpost every day for 30 days. Nov 10–Dec 11, 2026 in Berkeley, CA. <span className="whitespace-nowrap">Scholarships available.</span>
          </div>
          <div style={{display: 'inline-block', alignItems: 'center'}}>
            <a href="https://www.inkhaven.blog" target="_blank" rel="noopener noreferrer"><button>Apply Now</button></a>
          </div>
        </div>
      </div>
    </AnalyticsContext>
  );
}

export default Inkhaven2026Banner;
