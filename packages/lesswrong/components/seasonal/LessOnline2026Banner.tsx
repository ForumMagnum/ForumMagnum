import React from 'react';
import classNames from 'classnames';
import { AnalyticsContext } from "../../lib/analyticsEvents";
import { defineStyles, useStyles } from '../hooks/useStyles';
import CloudinaryImage2 from "../common/CloudinaryImage2";
import { useCurrentTime } from '@/lib/utils/timeUtil';
import { breakpoints } from '@/lib/breakpoints';

const styles = defineStyles("LessOnline2026Banner", (theme: ThemeType) => {
  return {
    bannerText: {
      position: 'absolute',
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
        [breakpoints.down(1450)]: {
          fontSize: 'clamp(2.05rem, 2.4vw, 3.1rem)',
        },
        [breakpoints.down(1380)]: {
          fontSize: 'clamp(1.75rem, 2.05vw, 2.6rem)',
        },
        '& a': {
          color: 'inherit',
          textDecoration: 'none',
        }
      },
      '& h3': {
        fontSize: 'clamp(1.5rem, 1.5vw, 2.2rem)',
        margin: 0,
        lineHeight: '1.2',
        textWrap: 'balance',
        marginBottom: 8
      },
      '& button': {
        fontFamily: "var(--lw-font-sans)",
        backgroundColor: '#5f6d42',
        opacity: 0.8,
        border: 0,
        color: theme.palette.text.alwaysWhite,
        borderRadius: '3px',
        textAlign: 'center',
        padding: '5px 10px',
        cursor: 'pointer',
        '& a': {
          color: 'inherit',
          textDecoration: 'none',
        },
        fontWeight: '600',
        fontSize: '17px',
      }
    },
  };
}, { allowNonThemeColors: true });

export const LessOnline2026Banner = ({earlyBirdEndDate}: {earlyBirdEndDate: Date}) => {
  const classes = useStyles(styles);
  const now = useCurrentTime();
  const timeRemaining = earlyBirdEndDate.getTime() - now.getTime();
  const daysRemaining = Math.ceil(timeRemaining / (1000 * 60 * 60 * 24));
  const earlyBirdActive = timeRemaining > 0;

  const countdownText = daysRemaining > 0
    ? `in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}`
    : daysRemaining === 0
    ? 'today'
    : null;
  const buttonPrice = earlyBirdActive ? '$550' : '$675';

  return (
    <AnalyticsContext pageSectionContext="lessOnline2026Banner">
      <div className="pointer-events-none absolute inset-x-0 top-0 z-frontpage-splash-image h-screen max-[1200px]:hidden">
        <div className="absolute top-0 right-0 h-[110vh] w-[40vw] mask-[linear-gradient(to_bottom,light-dark(#000,#fff)_18%,light-dark(rgba(0,0,0,.82),rgba(255,255,255,.82))_31%,light-dark(rgba(0,0,0,.48),rgba(255,255,255,.48))_50%,light-dark(rgba(0,0,0,.22),rgba(255,255,255,.22))_66%,light-dark(transparent,transparent)_83%)] max-[1001px]:hidden">
          <CloudinaryImage2
            loading="lazy"
            className="block h-[110vh] w-full object-cover object-right"
            publicId="v1774048559/0_3_zotdzx.png"
          />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,light-dark(#f8f4ee,#262626)_0%,light-dark(rgba(255,255,255,.75),rgba(0,0,0,.75))_22%,light-dark(rgba(255,255,255,.5),rgba(0,0,0,.5))_42%,light-dark(transparent,transparent)_67%)]" />
        </div>
        <div className={classNames("type-post", classes.bannerText)}>
          <h2><a href="http://less.online?ref=lwb">LessOnline 2026</a></h2>
          {countdownText && <h3>Early bird prices end {countdownText}</h3>}
          <div className="mb-4! ml-auto max-w-[300px] text-right type-comment text-[16px]! not-italic">Join our Festival of Blogging and Truthseeking from Jun 5 - Jun 7, Berkeley, CA</div>
          <a href="http://less.online?ref=lwb" target="_blank" rel="noopener noreferrer"><button>Buy Tickets — {buttonPrice}</button></a>
        </div>
      </div>
    </AnalyticsContext>
  );
}

export default LessOnline2026Banner;
