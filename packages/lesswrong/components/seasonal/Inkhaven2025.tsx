import React from 'react';
import classNames from 'classnames';
import { AnalyticsContext } from "../../lib/analyticsEvents";
import { defineStyles, useStyles } from '../hooks/useStyles';
import CloudinaryImage2 from "../common/CloudinaryImage2";
import { breakpoints } from "@/lib/breakpoints";

const styles = defineStyles("Inkhaven2025Banner", (theme: ThemeType) => ({
  inkhavenBannerText: {
    position: 'absolute',
    right: 16,
    bottom: 80,
    color: theme.palette.greyAlpha(0.87),
    textShadow: `0 0 3px ${theme.palette.background.default}, 0 0 3px ${theme.palette.background.default}`,
    textAlign: 'right',
    width: 500,
    [breakpoints.down(1600)]: {
      width: 300,
    },
    [breakpoints.down(1380)]: {
      width: 200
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
      fontSize: 'clamp(1.5rem, 1.5vw, 2rem)',
      margin: 0,
      lineHeight: '1.2',
      marginTop: 0,
      marginBottom: 32
    },
    '& button': {
      fontFamily: "var(--lw-font-sans)",
      backgroundColor: theme.palette.primary.main,
      opacity: 0.8,
      border: 'none',
      color: theme.palette.text.alwaysWhite,
      borderRadius: '3px',
      textAlign: 'center',
      padding: '8px 14px',
      cursor: 'pointer',
      '& a': {
        color: 'inherit',
        textDecoration: 'none',
      },
      fontWeight: '600',
      fontSize: '22px',
    }
  },
}));

export const Inkhaven2025Banner = () => {
  const classes = useStyles(styles);

  return (
    <AnalyticsContext pageSectionContext="inkhaven2025Banner">
      <div className="pointer-events-none absolute inset-x-0 top-0 z-frontpage-splash-image h-screen max-[1200px]:hidden">
        <div className="absolute top-0 right-0 h-screen w-[640px] max-[1651px]:-right-[100px] max-[1551px]:-right-[250px] max-[1451px]:-right-[350px] max-[1001px]:hidden">
          <CloudinaryImage2
            loading="lazy"
            className="relative -right-[27px] h-[90vh] w-full object-cover object-right"
            publicId="cottage_nqt3ca"
            darkPublicId={"6708cdec-a442-4f75-b633-c9f8ff5d0aa0_sa5hlr"}
          />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,transparent_50%,var(--lw-background-color-default)_90%)]" />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_left,transparent_50%,var(--lw-background-color-default)_95%)]" />
        </div>
        <div className={classNames("type-post", classes.inkhavenBannerText)}>
          <h2><a href="https://www.lesswrong.com/posts/CA6XfmzYoGFWNhH8e/whence-the-inkhaven-residency">Inkhaven</a></h2>
          <h3>Apply by Sept 30th</h3>
          <div className="mb-4! ml-auto max-w-[300px] text-right type-comment text-[16px]! not-italic">Want to become a great internet writer? Join us for an intense month of daily blogging.          </div>
          <div style={{display: 'inline-block', alignItems: 'center'}}>
            <a href="https://www.inkhaven.blog" target="_blank" rel="noopener noreferrer"><button>Apply Now</button></a>
          </div>
        </div>
      </div>
    </AnalyticsContext>
  );
}

export default Inkhaven2025Banner;
