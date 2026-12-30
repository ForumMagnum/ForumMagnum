import React from 'react';
import classNames from 'classnames';
import { AnalyticsContext } from "../../lib/analyticsEvents";
import { defineStyles, useStyles } from '../hooks/useStyles';
import CloudinaryImage2 from "../common/CloudinaryImage2";
import { useCurrentTime } from '@/lib/utils/timeUtil';
import { breakpoints } from '@/lib/breakpoints';

const styles = defineStyles("LessOnline2025Banner", (theme: ThemeType) => ({
  lessOnlineBannerText: {
    position: 'fixed',
    right: 16,
    bottom: 80,
    color: theme.palette.greyAlpha(0.87),
    textShadow: `0 0 3px ${theme.palette.background.default}, 0 0 3px ${theme.palette.background.default}`,
    textAlign: 'right',
    width: 500,
    [breakpoints.down(1450)]: {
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
      fontSize: 'clamp(1.5rem, 1.5vw, 2.2rem)',
      margin: 0,
      lineHeight: '1.2',
      marginBottom: 8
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

export const LessOnline2025Banner = ({priceIncreaseDate}: {priceIncreaseDate: Date}) => {
  const classes = useStyles(styles);
  const now = useCurrentTime();
  const timeRemaining = priceIncreaseDate.getTime() - now.getTime();
  const daysRemaining = Math.ceil(timeRemaining / (1000 * 60 * 60 * 24));

  const countdownText = daysRemaining > 0 
    ? `in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}` 
    : 'tomorrow';

  return (
    <AnalyticsContext pageSectionContext="lessOnline2025Banner">
      <div className="pointer-events-none fixed inset-x-0 top-0 z-frontpage-splash-image max-[1200px]:hidden">
        <div className="absolute top-0 right-0 h-screen w-[34vw] max-[1001px]:hidden">
            <CloudinaryImage2
              loading="lazy"
              className="h-[80vh] w-full object-cover object-right"
              publicId="ChatGPT_Image_Mar_27_2025_07_12_57_PM_yngfv5.png"
            />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,transparent_35%,var(--lw-background-color-default)_63%)]" />
        </div>
        <div className={classNames("type-post", classes.lessOnlineBannerText)}>
          <h2><a href="http://less.online">LessOnline 2025</a></h2>
          <h3>Ticket prices increase {countdownText}</h3>
          <div className="mb-4! ml-auto max-w-[300px] text-right type-comment text-[16px]! not-italic">Join our Festival of Blogging and Truthseeking from May 30 - Jun 1, Berkeley, CA</div>
          <a href="http://less.online/" target="_blank" rel="noopener noreferrer"><button>Buy Tickets</button></a>
        </div>
      </div>
    </AnalyticsContext>
  );
}

export default LessOnline2025Banner;



