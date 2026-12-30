import React, { FC, MouseEvent, useCallback, useEffect, useRef, useState } from "react";
import classNames from "classnames";
import { useMutation } from "@apollo/client/react";
import { useQuery } from "@/lib/crud/useQuery"
import { AnalyticsContext } from "../../lib/analyticsEvents";
import CloudinaryImage2 from "../common/CloudinaryImage2";
import { useCurrentUser } from "../common/withUser";
import { useLocation } from "../../lib/routeUtil";
import { REVIEW_YEAR, eligibleToNominate, reviewElectionName } from "../../lib/reviewUtils";
import { TARGET_REVIEW_VOTING_NUM } from '@/lib/collections/reviewVotes/constants';
import { useMessages } from "../common/withMessages";
import DeferRender from "../common/DeferRender";
import LWTooltip from "../common/LWTooltip";
import ForumIcon from "../common/ForumIcon";
import { gql } from "@/lib/generated/gql-codegen";
import type { CloudinaryPropsType } from "../common/cloudinaryHelpers";
import { safeForDarkMode } from '@/components/hooks/defineStyles';

const reviewVoteFragmentMultiQuery = gql(`
  query multiReviewVoteReviewVotingCanvasQuery($selector: ReviewVoteSelector, $limit: Int, $enableTotal: Boolean) {
    reviewVotes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...reviewVoteFragment
      }
      totalCount
    }
  }
`);

export type GivingSeasonHeart = {
  userId: string,
  displayName: string,
  x: number,
  y: number,
  theta: number,
}

const votingPortalSocialImageProps: CloudinaryPropsType = {
  dpr: "auto",
  ar: "16:9",
  w: "1200",
  c: "fill",
  g: "center",
  q: "auto",
  f: "auto",
};


const isValidTarget = (e: EventTarget): e is HTMLDivElement => {
  return "tagName" in e && (e.tagName === "DIV" || e.tagName === "HEADER");
}


const MAX_THETA = 25;

const Heart: FC<{
  heart: GivingSeasonHeart,
  currentUser: UsersCurrent | null,
  removeHeart: () => Promise<void>,
  disabled?: boolean
}> = ({heart: {userId, displayName, x, y, theta}, currentUser, removeHeart, disabled}) => {
  const isCurrentUser = userId === currentUser?._id;
  const title = !isCurrentUser ? `${displayName} voted!` : "You voted! (Click to remove icon)" 
  const onClick = useCallback(() => {
    if (isCurrentUser) {
      void removeHeart();
    }
  }, [isCurrentUser, removeHeart]);
  return (
    <div
      style={{
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        transform: `rotate(${theta}deg)`,
      }}
      className={classNames(
        "absolute z-3 -mt-3 -ml-3",
        disabled ? "text-grey-alpha/25" : safeForDarkMode("text-[rgba(47,108,152,0.5)]"),
        !displayName && "pointer-events-none",
      )}
    >
      <LWTooltip
        title={title}
        placement="bottom"
        popperClassName="bg-panel-tooltip-background2!"
      >
        <ForumIcon icon="VoteBallot" onClick={onClick}/>
        {disabled && <div className="absolute inset-x-1/2 bottom-[calc(-100%_-_15px)] w-[150px] -translate-x-1/2 text-center font-sans">
          {!currentUser && "Log in to vote in the review (with an account created before 2022)"}
          {currentUser && !eligibleToNominate(currentUser) && "You need to have joined before 2022 to vote in the review"}
          {currentUser && eligibleToNominate(currentUser) && "Vote on at least 6 posts in the review to leave your icon"}
        </div>}
      </LWTooltip>
    </div>
  );
}

const ReviewVotingCanvas = () => {
  const { pathname } = useLocation();
  const currentUser = useCurrentUser();
  const showHearts = pathname === "/";

  const {data, refetch} = useQuery(gql(`
    query GivingSeasonHeartsQuery($electionName: String!) {
      GivingSeasonHearts(electionName: $electionName) {
        userId
        displayName
        x
        y
        theta
      }
    }
  `), {
    variables: {
      electionName: reviewElectionName
    },
    skip: !showHearts,
  });
  const [hearts, setHearts] = useState<GivingSeasonHeart[]>(data?.GivingSeasonHearts ?? []);

  useEffect(() => {
    setHearts(data?.GivingSeasonHearts ?? []);
  }, [data?.GivingSeasonHearts]);

  const [rawAddHeart, {loading: isAddingHeart}] = useMutation(
    gql(`
      mutation AddGivingSeasonHeart(
        $electionName: String!,
        $x: Float!,
        $y: Float!,
        $theta: Float!
      ) {
        AddGivingSeasonHeart(
          electionName: $electionName,
          x: $x,
          y: $y,
          theta: $theta
        ) {
          userId
          displayName
          x
          y
          theta
        }
      }
    `),
    {errorPolicy: "all"},
  );

  const [rawRemoveHeart, {loading: isRemovingHeart}] = useMutation(
    gql(`
      mutation RemoveGivingSeasonHeart($electionName: String!) {
        RemoveGivingSeasonHeart(electionName: $electionName) {
          userId
          displayName
          x
          y
          theta
        }
      }
    `),
    {errorPolicy: "all"},
  );

  const headerRef = useRef<HTMLDivElement>(null);

  const normalizeCoords = useCallback((clientX: number, clientY: number) => {
    if (headerRef.current) {
      const bounds = headerRef.current.getBoundingClientRect();
      if (
        clientX > bounds.left &&
        clientX < bounds.right &&
        clientY > bounds.top &&
        clientY < bounds.bottom
      ) {
        return {
          x: (clientX - bounds.left) / bounds.width,
          y: (clientY - bounds.top) / bounds.height,
        };
      }
    }
    return null;
  }, [headerRef]);

  const addHeart = useCallback(async (x: number, y: number, theta: number) => {
    const result = await rawAddHeart({
      variables: {
        electionName: reviewElectionName,
        x,
        y,
        theta,
      },
    });
    void refetch();
    return result;
  }, [rawAddHeart, refetch]);

  const removeHeart = useCallback(async () => {
    const result = await rawRemoveHeart({
      variables: {
        electionName: reviewElectionName,
      }
    });
    const newHearts = result.data?.RemoveGivingSeasonHeart;
    if (Array.isArray(newHearts)) {
      setHearts(newHearts);
    }
    await refetch();
  }, [rawRemoveHeart, refetch]);

  const canAddHeart = !isAddingHeart;
  const [hoverPos, setHoverPos] = useState<{x: number, y: number} | null>(null);

  const onMouseMove = useCallback(({target, clientX, clientY}: MouseEvent) => {
    if (isValidTarget(target)) {
      setHoverPos(normalizeCoords(clientX, clientY));
    } else {
      setHoverPos(null);
    }
  }, [normalizeCoords]);

  const onMouseOut = useCallback(() => {
    setHoverPos(null);
  }, []);

  const { data: dataReviewVoteFragment } = useQuery(reviewVoteFragmentMultiQuery, {
    variables: {
      selector: { reviewVotesFromUser: { userId: currentUser?._id, year: REVIEW_YEAR.toString() } },
      limit: TARGET_REVIEW_VOTING_NUM,
      enableTotal: true,
    },
    skip: !currentUser,
    notifyOnNetworkStatusChange: true,
  });
  const totalCount = dataReviewVoteFragment?.reviewVotes?.totalCount;

  const {flash} = useMessages();
  const userHasVotedEnough = (totalCount || 0) >= TARGET_REVIEW_VOTING_NUM;

  const onClick = useCallback(async ({target, clientX, clientY}: MouseEvent) => {
    if (isValidTarget(target)) {
      const coords = normalizeCoords(clientX, clientY);
      if (coords) {
        if (!userHasVotedEnough) {
          return flash("You need to have voted on at least six posts to place your ballot icon.")
        }
        const theta = Math.round((Math.random() * MAX_THETA * 2) - MAX_THETA);
        const result = await addHeart(coords.x, coords.y, theta);
        const newHearts = result.data?.AddGivingSeasonHeart;
        if (Array.isArray(newHearts)) {
          setHearts(newHearts);
        }
        setHoverPos(null);
      }
    }
  }, [normalizeCoords, addHeart, flash, userHasVotedEnough]);

  return (
    <div className="pointer-events-none absolute top-0 right-0 z-2 h-screen w-[57vw] overflow-hidden max-[1225px]:hidden">
      <div className="pointer-events-none absolute top-0 right-0 h-full w-[57vw] max-md:hidden">
        <CloudinaryImage2 className="absolute -top-[70px] -right-[334px] -ml-[22px] h-auto w-full [-webkit-mask-image:radial-gradient(ellipse_at_center_top,var(--lw-color-always-black)_55%,transparent_70%)] max-[1800px]:right-[calc(((100vw_-_1800px)_*_0.1)_-_334px)] max-[1425px]:-right-[334px]" publicId="uncleOli_inoyl6" darkPublicId="wizardman_otvnpj"/>
      </div>
      <h3 className="pointer-events-auto absolute top-[300px] right-[calc(500px_-_(260px_-_(100vw_-_1800px))_*_0.5)] z-review-voting-canvas w-[300px] text-center font-header text-[30px] font-bold text-grey-alpha/70 max-[1800px]:top-[270px] max-[1800px]:right-[260px] max-[1700px]:right-[220px] max-[1700px]:text-[28px] max-[1600px]:right-[200px] max-[1600px]:w-[250px] max-[1550px]:top-[225px] max-[1550px]:right-[200px] max-[1550px]:w-60 max-[1520px]:top-[225px] max-[1520px]:w-[175px] max-[1475px]:right-[100px] max-[1475px]:w-[250px] max-[1475px]:text-[26px] max-[1350px]:top-[625px] max-[1350px]:w-[225px] max-[1350px]:text-[26px]">LESSWRONG needs YOU to VOTE</h3>

      <AnalyticsContext pageSectionContext="header" siteEvent={reviewElectionName}>
        <div
          {...(canAddHeart ? {onMouseMove, onMouseOut, onClick} : {})}
          ref={headerRef}
          className={classNames(
            "pointer-events-auto absolute top-0 right-0 z-1 h-full w-[calc(100vw_-_1100px)] opacity-0 transition-opacity duration-250 hover:opacity-100 max-[1425px]:w-[calc(100vw_-_914px)]",
            hoverPos && !(isAddingHeart || isRemovingHeart) && "cursor-none!",
            (isAddingHeart || isRemovingHeart) && "cursor-wait!",
          )}
        >
            <div className="relative z-1 h-screen w-[calc(100vw_-_1100px)] max-[1425px]:w-[calc(100vw_-_914px)] max-md:hidden">
              <DeferRender ssr={false}>
                {hearts.map((heart) => (
                  <Heart
                    key={heart.userId}
                    heart={heart}
                    currentUser={currentUser}
                    removeHeart={removeHeart}
                  />
                ))}
                {hoverPos &&
                  <Heart
                    heart={{displayName: "", userId: "", theta: 0, ...hoverPos}}
                    currentUser={currentUser}
                    removeHeart={removeHeart}
                    disabled={!userHasVotedEnough}
                  />
                }
              </DeferRender>
            </div>
        </div>
      </AnalyticsContext>
    </div>
  );
}

export default ReviewVotingCanvas;


