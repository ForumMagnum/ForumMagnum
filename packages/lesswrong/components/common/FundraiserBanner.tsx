'use client';

import React, { useCallback, useState } from "react";
import { useCookiesWithConsent } from "../hooks/useCookiesWithConsent";
import moment from "moment";
import { HIDE_FUNDRAISER_BANNER_COOKIE } from "@/lib/cookies/cookies";
import ForumIcon from "./ForumIcon";
import { useTracking } from "../../lib/analyticsEvents";
import { Link } from "@/lib/reactRouterWrapper";
import classNames from "classnames";

const FUNDRAISER_LINK = "https://www.every.org/lightcone-infrastructure/f/2026-fundraiser";
const FUNDRAISER_GOAL = 2_000_000;

const FundraiserBanner = () => {
  const [cookies, setCookie] = useCookiesWithConsent([HIDE_FUNDRAISER_BANNER_COOKIE]);
  const { captureEvent } = useTracking();
  const [hoveringInteractive, setHoveringInteractive] = useState(false);

  const hideBanner = useCallback(() => {
    setCookie(HIDE_FUNDRAISER_BANNER_COOKIE, "true", {
      expires: moment().add(6, "months").toDate(),
      path: "/",
    });
  }, [setCookie]);

  const onDismissBanner = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    hideBanner();
    captureEvent("fundraiser_banner_dismissed");
  }, [hideBanner, captureEvent]);

  const onClickBanner = useCallback(() => {
    captureEvent("fundraiser_banner_clicked");
  }, [captureEvent]);

  if (cookies[HIDE_FUNDRAISER_BANNER_COOKIE] === "true") {
    return null;
  }

  const formattedGoal = `$${(FUNDRAISER_GOAL / 1_000_000).toFixed(0)}M`;

  return (
    <Link 
      to={FUNDRAISER_LINK}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClickBanner}
      className={classNames(
        "relative block h-[34px] cursor-pointer overflow-hidden no-underline opacity-100 hover:no-underline hover:opacity-100 max-md:h-8",
        !hoveringInteractive && "group/root-hoverable",
      )}
    >
      <div className="absolute inset-0 bg-[url(https://res.cloudinary.com/lesswrong-2-0/image/upload/v1764741742/habryka_Art_nouveau_cityscape_sci-fi_victorian_solarpunk_citysc_efcc5189-1666-4dd3-b487-2bdaae4cddb2_e86mhl.png)] bg-cover bg-position-[center_40%] brightness-80 transition-[filter] duration-200 group-hover/root-hoverable:brightness-90" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,color-mix(in_srgb,var(--lw-color-always-black)_50%,transparent)_0%,color-mix(in_srgb,var(--lw-color-always-black)_25%,transparent)_60%,color-mix(in_srgb,var(--lw-color-always-black)_40%,transparent)_100%)] transition-[background-color] duration-200 group-hover/root-hoverable:bg-[linear-gradient(90deg,color-mix(in_srgb,var(--lw-color-always-black)_40%,transparent)_0%,color-mix(in_srgb,var(--lw-color-always-black)_15%,transparent)_60%,color-mix(in_srgb,var(--lw-color-always-black)_30%,transparent)_100%)]" />
      <div className="relative flex h-full items-center justify-between px-7 py-0 max-md:px-4">
        <div className="flex items-baseline gap-[5px]">
          <span className="text-[13px] font-medium text-always-white text-shadow-[0_1px_3px_color-mix(in_srgb,var(--lw-color-always-black)_60%,transparent)] max-md:text-[12px]">
            LessWrong & Lighthaven are fundraising for 2026
          </span>
          <span className="text-[12px] font-normal text-always-white/92 text-shadow-[0_1px_3px_color-mix(in_srgb,var(--lw-color-always-black)_60%,transparent)] max-sm:hidden">
            – our goal is to raise {formattedGoal} for the next year
          </span>
        </div>

        <div 
          className="flex items-center gap-2.5 max-md:gap-1.5"
          onMouseEnter={() => setHoveringInteractive(true)}
          onMouseLeave={() => setHoveringInteractive(false)}
        >
          <span className="rounded-sm border border-inverse-grey-alpha/25 bg-inverse-grey-alpha/15 px-2.5 py-[3px] text-[12px] font-medium text-always-white no-underline transition-[background-color,border-color] duration-150 text-shadow-[0_1px_2px_color-mix(in_srgb,var(--lw-color-always-black)_40%,transparent)] hover:border-inverse-grey-alpha/40 hover:bg-inverse-grey-alpha/25 max-md:px-2 max-md:py-0.5 max-md:text-[11px]">
            Donate
          </span>
          <ForumIcon
            icon="Close"
            onClick={onDismissBanner}
            className="cursor-pointer rounded-sm p-0.5 text-inverse-grey-alpha/60 transition-[color,background-color] duration-150 [--icon-size:16px] hover:bg-inverse-grey-alpha/10 hover:text-inverse-grey-alpha/90"
          />
        </div>
      </div>
    </Link>
  );
};

export default FundraiserBanner;
