import { useForumType } from '@/components/hooks/useForumType';
import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { lightconeFundraiserPostId, lightconeFundraiserThermometerBgUrl, lightconeFundraiserThermometerGoalAmount, lightconeFundraiserThermometerGoal2Amount, lightconeFundraiserThermometerGoal3Amount } from '@/lib/instanceSettings';
import { Link } from '@/lib/reactRouterWrapper';
import { useFundraiserProgress } from '@/lib/lightconeFundraiser';
import classNames from 'classnames';
import { useCurrentTime } from '@/lib/utils/timeUtil';
import DeferRender from './DeferRender';
import { isClient } from '@/lib/executionEnvironment';
import Confetti from 'react-confetti';
import LWTooltip from "./LWTooltip";

// Second thermometer background image:
const lightconeFundraiserThermometerBgUrl2 =
  'https://res.cloudinary.com/lesswrong-2-0/image/upload/f_auto,q_auto,w_1920/v1766549552/image_10_xzmrxb.webp';

// Third thermometer background image:
const lightconeFundraiserThermometerBgUrl3 =
  'https://res.cloudinary.com/lesswrong-2-0/image/upload/v1768345544/science-mice_o0jbr4.png';

interface FundraisingThermometerProps {
  onPost?: boolean;
}

/*
 * Each "blur overlay" covers some portion of the container from the right to the left.
 * By adjusting "width" (and anchoring to right: 0),
 * we reveal the unblurred background from the left.
 */
const BLURRED_OVERLAY_CLASSES = "absolute inset-y-0 right-0 backdrop-blur-[10px]";

const HEADER_CLASSES = "my-0 font-header text-[1.6rem] transition-[color] duration-200 ease-in-out group-hover/fundraising-thermometer:text-review-winner group-hover/fundraising-thermometer:text-shadow-[0px_0px_1px_var(--lw-color-review-winner)]";

const BACKGROUND_IMAGE_CLASSES = classNames(
  "h-full bg-cover bg-center bg-no-repeat",
  // each segment is one-third of the slider
  "w-[33.333%]",
);

const FundraisingThermometer: React.FC<
  FundraisingThermometerProps
> = ({ onPost = false }) => {
  const { forumType } = useForumType();

  // First, second, and third goal amounts
  const goal1 = lightconeFundraiserThermometerGoalAmount.get(forumType);
  const goal2 = lightconeFundraiserThermometerGoal2Amount.get(forumType);
  const goal3 = lightconeFundraiserThermometerGoal3Amount.get(forumType);

  // Use the main fundraiser progress hook for the overall amount
  const [percentage, currentAmount] = useFundraiserProgress(goal3);

  // Fraction calculations for 3 stages
  const finalPct1 = Math.min((currentAmount / goal1) * 100, 100);
  const finalPct2 =
    currentAmount > goal1
      ? Math.min(((currentAmount - goal1) / (goal2 - goal1)) * 100, 100)
      : 0;
  const finalPct3 =
    currentAmount > goal2
      ? Math.min(((currentAmount - goal2) / (goal3 - goal2)) * 100, 100)
      : 0;

  const displayGoal = currentAmount < goal1 ? goal1 : currentAmount < goal2 ? goal2 : goal3;
  const displayedStageNumber = currentAmount < goal1 ? 1 : currentAmount < goal2 ? 2 : 3;

  // End at 23:59 AoE (UTC-12) on Jan 13th
  const fundraiserEndDate = new Date('2026-01-14T11:59:00Z');
  const currentTime = useCurrentTime();
  const timeRemainingMs = fundraiserEndDate.getTime() - currentTime.getTime();
  const fundraiserEnded = timeRemainingMs <= 0;

  // Display days/hours if not ended
  const remainingDays = Math.ceil(timeRemainingMs / (1000 * 60 * 60 * 24));
  const remainingHours = Math.ceil(timeRemainingMs / (1000 * 60 * 60));
  const timeRemainingText = remainingHours <= 72 
    ? `${remainingHours} hours remaining`
    : `${remainingDays} days remaining`;
  // State for final push countdown and—for after the fundraiser—confetti
  const [showCountdown, setShowCountdown] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  let hoverTimer: ReturnType<typeof setTimeout>;

  const handleMouseEnter = () => {
    if (fundraiserEnded) {
      // Show confetti if hovered while fundraiser is over
      setShowConfetti(true);
      return;
    }
    // If not ended, show the final push countdown if < 72h remain
    if (remainingHours <= 72) {
      hoverTimer = setTimeout(() => {
        setShowCountdown(true);
      }, 2000);
    }
  };

  const handleMouseLeave = () => {
    clearTimeout(hoverTimer);
    setShowCountdown(false);
    setShowConfetti(false);
  };

  // Stage overlay widths: blur covers `(100 - finalPctX)%` from the right
  const stage1Width = 100 - finalPct1;
  const stage2Width = 100 - finalPct2;
  const stage3Width = 100 - finalPct3;

  return (
    <>
      <div className={classNames("group/fundraising-thermometer", onPost && "-mt-3")}>
        <div className="flex w-full items-end justify-between pb-1.5 text-[1.2rem] backdrop-blur-[3px] max-sm:flex-col max-sm:items-start">
          {onPost ? (
            <span
              className={classNames(HEADER_CLASSES, onPost && "max-sm:hidden")}
            >
              Fundraiser Progress
            </span>
          ) : (
            <LWTooltip title="12,000 words about why you should give us money" placement="top-start">
              <Link
                className={classNames(
                  HEADER_CLASSES,
                  "after:relative after:-top-[7px] after:ml-0.5 after:inline-block after:size-1 after:rounded-full after:border after:border-grey-800 after:bg-default group-hover/fundraising-thermometer:after:border-review-winner",
                )}
                to={`/posts/${lightconeFundraiserPostId.get(forumType)}`}
              >
                Lightcone Infrastructure Fundraiser
              </Link>
            </LWTooltip>
          )}
          <span>
            {/* If fundraiser ended, show 'Total raised'; otherwise still show 'Goal' */}
            <span className="mr-1.5 font-header font-bold">
              {fundraiserEnded ? 'Total raised:' : `Goal ${displayedStageNumber}:`}
            </span>
            <span className="text-review-winner">
              ${Math.round(currentAmount).toLocaleString()}
            </span>{" "}
            {!fundraiserEnded && `of ${displayGoal.toLocaleString()}`}
          </span>
        </div>

        <div
          /*
           * A fixed-aspect container for the background thermometer,
           * with a single background-image and a pair of overlay divs on top.
           */
          className="relative aspect-765/100 w-full overflow-hidden rounded-[5px] bg-cover bg-center bg-no-repeat [--stage1Overlay:100] [--stage2Overlay:100] [--stage3Overlay:100] max-sm:aspect-300/40"
          style={{
            ['--stage1Overlay' as any]: stage1Width,
            ['--stage2Overlay' as any]: stage2Width,
            ['--stage3Overlay' as any]: stage3Width,
          }}
        >
          <div className={classNames(
            "absolute top-0 left-0 flex h-full w-[300%]",
            currentAmount > goal1 && "animate-[fundraiserSlideBackgrounds_3.9s_ease_forwards]",
          )}>
            <div
              className={BACKGROUND_IMAGE_CLASSES}
              style={{ backgroundImage: `url(${lightconeFundraiserThermometerBgUrl.get(forumType)})` }}
            />
            <div
              className={BACKGROUND_IMAGE_CLASSES}
              style={{ backgroundImage: `url(${lightconeFundraiserThermometerBgUrl2})` }}
            />
            <div
              className={BACKGROUND_IMAGE_CLASSES}
              style={{ backgroundImage: `url(${lightconeFundraiserThermometerBgUrl3})` }}
            />
          </div>

          {/* Fundraiser header with a button (either "Donate" or "Fundraiser over") */}
          <div className={classNames(
            "relative z-10 flex h-full w-full items-center justify-end px-6 py-0 text-grey-0",
            // keep this above the blur to allow clicking
            "pointer-events-auto",
          )}>
            <Link
              className="hover:no-underline hover:opacity-100"
              to={'https://lightconeinfrastructure.com/donate'}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
            >
              <div className="mr-[3px] rounded-[5px] px-5 py-2.5 text-center font-header text-[1.6rem] font-bold text-always-white transition-[background-color,color] duration-200 ease-in-out text-shadow-[1px_1px_15px_var(--lw-color-always-black)] hover:bg-inverse-grey-alpha/80! hover:shadow-[0_0_10px_--alpha(var(--lw-color-inverse-grey-alpha)/50%)]">
                {fundraiserEnded ? 'Fundraiser over' : 'Donate'}
                <div className="font-sans text-[0.8rem] text-always-white">{fundraiserEnded ? '(You can still donate though)' : timeRemainingText}</div>
              </div>
            </Link>
          </div>

          {/* Stage 1 overlay */}
          {finalPct1 > 0 && (
            <div className={classNames(
              BLURRED_OVERLAY_CLASSES,
              "w-full animate-[fundraiserFillStage1_1.3s_ease_forwards]",
            )} />
          )}

          {/* Stage 2 overlay */}
          {finalPct2 > 0 && (
            <div className={classNames(
              BLURRED_OVERLAY_CLASSES,
              "w-full opacity-0",
              // start 1.3s after stage1
              "animate-[fundraiserFillStage2_1.3s_ease_forwards_1.3s]",
            )} />
          )}

          {/* Stage 3 overlay */}
          {finalPct3 > 0 && (
            <div className={classNames(
              BLURRED_OVERLAY_CLASSES,
              "w-full opacity-0",
              // start 2.6s after stage1
              "animate-[fundraiserFillStage3_1.3s_ease_forwards_2.6s]",
            )} />
          )}
        </div>
      </div>

      <DeferRender ssr={false}>
        {isClient && !fundraiserEnded && ReactDOM.createPortal(
          <div
            className={classNames(
              "pointer-events-none fixed top-0 left-0 z-9999 flex h-screen w-screen flex-col items-center justify-center bg-always-black text-always-white transition-[opacity,visibility] duration-1000 ease-in-out",
              showCountdown ? "visible opacity-100" : "invisible opacity-0",
            )}
            // On mobile we can occasionally paint before the JSS style node is inserted (maybe itself a bug),
            // which causes a brief flash of unstyled text which fades out. This ensures it starts hidden
            // even if the stylesheet isn't attached yet.
            style={{
              opacity: showCountdown ? 1 : 0,
              visibility: showCountdown ? 'visible' : 'hidden',
            }}
          >
            <div className="text-center font-header text-[4rem] [&>div]:first:mb-[1rem] [&>div]:first:text-[2.5rem] [&>div]:last:text-[3rem] [&>div]:last:text-error-main">
              <div>Dawn of</div>
              <div>The Final Push</div>
              <div>-{remainingHours} Hours Remain-</div>
            </div>
          </div>,
          document.body
        )}
      </DeferRender>

      {/* If the fundraiser is over and user hovers, show confetti */}
      {isClient && fundraiserEnded && showConfetti && (
        <Confetti
          style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%' }}
          numberOfPieces={250}
          gravity={0.25}
        />
      )}
    </>
  );
};

export default FundraisingThermometer;
