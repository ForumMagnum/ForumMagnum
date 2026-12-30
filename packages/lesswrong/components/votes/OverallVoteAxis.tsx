import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { userIsAdmin } from '../../lib/vulcan-users/permissions';
import moment from '../../lib/moment-timezone';
import { useCurrentUser } from '../common/withUser';
import { useVoteButtonsDisabled } from './useVoteButtonsDisabled';
import type { VotingProps } from './votingProps';
import OverallVoteButton from './OverallVoteButton';
import classNames from 'classnames';
import UsersName from "../users/UsersName";
import LWTooltip from "../common/LWTooltip";
import { useMatchSSR } from "../common/DeferRender";

const SECONDARY_SCORE_CLASSES = "mr-3.5 ml-0.5 inline text-[1.1rem]";

const getKarmaQuestion = () => 'How much do you like this overall?'

const OverallVoteAxis = ({
  document,
  voteProps,
  showBox = false,
  verticalArrows,
  largeArrows,
  hideAfScore,
  className,
  voteScoreClassName,
  secondaryScoreClassName,
}: {
  document: VoteableTypeClient,
  voteProps: VotingProps<VoteableTypeClient>,
  showBox?: boolean,
  verticalArrows?: boolean,
  largeArrows?: boolean,
  hideAfScore?: boolean,
  className?: string,
  voteScoreClassName?: string,
  secondaryScoreClassName?: string,
}) => {
  const { isAF } = useForumType();
  const collectionName = voteProps.collectionName;
  const deferButtons = useMatchSSR() && collectionName === "Comments" && verticalArrows && largeArrows;
  const extendedScore = voteProps.document?.extendedScore
  const voteCount = extendedScore && ("approvalVoteCount" in extendedScore)
    ? extendedScore.approvalVoteCount
    : (voteProps.voteCount || 0);
  const karma = voteProps.baseScore;
  const {fail, reason: whyYouCantVote} = useVoteButtonsDisabled();
  const canVote = !fail;

  let documentTypeName = "comment";
  if (collectionName === "Posts") {
    documentTypeName = "post";
  }
  if (collectionName === "Revisions") {
    documentTypeName = "revision";
  }

  const af = (document as any).af;
  const afBaseScore = voteProps.document.afBaseScore;

  const karmaTooltipTitle = React.useMemo(() =>
    <div>This {documentTypeName} has {karma} <b>overall</b> karma ({voteCount} {voteCount === 1 ? "Vote" : "Votes"})</div>
  , [documentTypeName, karma, voteCount])

  const TooltipIfDisabled = React.useMemo(() => canVote
    ? ({children}: {children: React.ReactNode}) => <>{children}</>
    : ({children}: {children: React.ReactNode}) => <LWTooltip
      placement="top"
      popperClassName="-translate-y-2.5"
      title={<>
        <div>{whyYouCantVote}</div>
        <div>{karmaTooltipTitle}</div>
      </>}
    >
      {children}
    </LWTooltip>
  , [canVote, karmaTooltipTitle, whyYouCantVote])
  
  const TooltipIfEnabled = React.useMemo(() => canVote
    ? ({children, ...props}: React.ComponentProps<typeof LWTooltip>) =>
      <LWTooltip {...props} popperClassName="-translate-y-2.5">
        {children}
      </LWTooltip>
    : ({children}: {children: React.ReactNode}) => <>{children}</>
  , [canVote])

  // Moved down here to allow for useMemo hooks
  if (!document) return null;

  const tooltipPlacement = "top"

  return <TooltipIfDisabled>
    <span className="inline-block text-[25px] leading-[0.6] whitespace-nowrap">
      {!!af && !isAF && !hideAfScore &&
        <LWTooltip
          placement={tooltipPlacement}
          popperClassName="-translate-y-2.5"
          title={
            <div>
              <p>AI Alignment Forum Karma</p>
              <MoveToAFInfo collectionName={collectionName} document={document} />
            </div>
          }
        >
          <span className={classNames(SECONDARY_SCORE_CLASSES, secondaryScoreClassName)}>
            <span className="font-sans">Ω</span>
            <span className="ml-[3px]">{afBaseScore || 0}</span>
          </span>
        </LWTooltip>
      }
      {!af && isAF &&
        <LWTooltip
          title="LessWrong Karma"
          placement={tooltipPlacement}
          className="-translate-y-[3px]"
        >
          <span className={classNames(SECONDARY_SCORE_CLASSES, secondaryScoreClassName)}>
            <span className="font-sans">LW</span>
            <span className="ml-[3px]">{document.baseScore || 0}</span>
          </span>
        </LWTooltip>
      }
      {(!isAF || !!af) &&
        <span className={classNames(
          "inline-block h-6 pt-0",
          className,
          showBox && "ml-2 min-w-[60px] rounded-[2px] text-center outline outline-[light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))]",
          deferButtons && "px-3.5",
        )}>
          {!deferButtons && <TooltipIfEnabled
            title={<div><b>Overall Karma: Downvote</b><br />{getKarmaQuestion()}<br /><em>For strong downvote, click-and-hold<br />(Click twice on mobile)</em></div>}
            placement={tooltipPlacement}
          >
            <OverallVoteButton
              orientation={verticalArrows ? "down" : "left"}
              color="error"
              upOrDown="Downvote"
              enabled={canVote}
              largeArrow={largeArrows}
              solidArrow={verticalArrows}
              document={voteProps.document}
              collectionName={voteProps.collectionName}
              vote={voteProps.vote}
            />
          </TooltipIfEnabled>}
          <TooltipIfEnabled title={karmaTooltipTitle} placement={tooltipPlacement}>
            <span className={classNames(
              "mx-1 my-0 align-baseline text-[1.1rem] leading-none",
              verticalArrows && "block",
              voteScoreClassName,
            )}>
              {karma}
            </span>
          </TooltipIfEnabled>
          {!deferButtons && <TooltipIfEnabled
            title={<div><b>Overall Karma: Upvote</b><br />{getKarmaQuestion()}<br /><em>For strong upvote, click-and-hold<br />(Click twice on mobile)</em></div>}
            placement={tooltipPlacement}
          >
            <OverallVoteButton
              orientation={verticalArrows ? "up" : "right"}
              color="secondary"
              upOrDown="Upvote"
              enabled={canVote}
              largeArrow={largeArrows}
              solidArrow={verticalArrows}
              document={voteProps.document}
              collectionName={voteProps.collectionName}
              vote={voteProps.vote}
            />
          </TooltipIfEnabled>}
        </span>
      }
    </span>
  </TooltipIfDisabled>
}

const MoveToAFInfo = ({collectionName, document}: {
  collectionName: CollectionNameString,
  document: VoteableTypeClient,
}) => {
  const currentUser = useCurrentUser();

  let moveToAlignnmentUserId: string | null = "";
  if (collectionName === "Comments") {
    const comment = document as CommentsList
    moveToAlignnmentUserId = comment.moveToAlignmentUserId
  }

  const afDate = (document as any).afDate;

  return userIsAdmin(currentUser) && !!moveToAlignnmentUserId && (
    <div className="text-[1rem] italic">
      <span>Moved to AF by <UsersName documentId={moveToAlignnmentUserId }/> on { afDate && moment(new Date(afDate)).format('YYYY-MM-DD') }</span>
    </div>
  )

}

export default OverallVoteAxis;

