import React from 'react';
import { useVoteButtonsDisabled } from './useVoteButtonsDisabled';
import { VotingProps } from './votingProps';
import classNames from 'classnames';
import VoteAgreementIcon from "./VoteAgreementIcon";
import AxisVoteButton from "./AxisVoteButton";
import LWTooltip from "../common/LWTooltip";
import { useMatchSSR } from "../common/DeferRender";

const AgreementVoteAxis = ({ document, voteProps, agreementScoreClassName, }: {
  document: VoteableTypeClient,
  voteProps: VotingProps<VoteableTypeClient>,
  agreementScoreClassName?: string,
}) => {
  const deferButtons = useMatchSSR() && voteProps.collectionName === "Comments";
  const voteCount = voteProps.document?.extendedScore?.agreementVoteCount || 0;
  const karma = voteProps.document?.extendedScore?.agreement || 0;
  const {fail, reason: whyYouCantVote} = useVoteButtonsDisabled();
  const canVote = !fail;

  let documentTypeName = "comment";
  if (voteProps.collectionName === "Posts") {
    documentTypeName = "post";
  }
  if (voteProps.collectionName === "Revisions") {
    documentTypeName = "revision";
  }
  
  const karmaTooltipTitle = React.useMemo(() =>
    <div>This {documentTypeName} has {karma} <b>agreement</b> karma ({voteCount} {voteCount === 1 ? "Vote" : "Votes"})</div>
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

  const tooltipPlacement = "top";

  return <TooltipIfDisabled>
    <span className={classNames(
      "ml-2 inline-block h-6 min-w-[60px] rounded-[2px] text-center text-[25px] leading-[0.6] whitespace-nowrap",
      deferButtons && "px-[18px]",
    )}>
      {!deferButtons && <TooltipIfEnabled
        title={<div><b>Agreement: Downvote</b><br />How much do you <b>disagree</b> with this, separate from whether you think it's a good comment?<br /><em>For strong downvote, click-and-hold.<br />(Click twice on mobile)</em></div>}
        placement={tooltipPlacement}
      >
        <AxisVoteButton
          VoteIconComponent={VoteAgreementIcon}
          axis="agreement"
          orientation="left" color="error" upOrDown="Downvote"
          enabled={canVote}
          vote={voteProps.vote}
          collectionName={voteProps.collectionName}
          document={voteProps.document}
        />
      </TooltipIfEnabled>}

      <span className={classNames("mx-[3px] my-0 text-[1.1rem] leading-none", agreementScoreClassName)}>
        <TooltipIfEnabled title={karmaTooltipTitle} placement={tooltipPlacement}>
          <span>
            {karma}
          </span>
        </TooltipIfEnabled>
      </span>

      {!deferButtons && <TooltipIfEnabled
        title={<div><b>Agreement: Upvote</b><br />How much do you <b>agree</b> with this, separate from whether you think it's a good comment?<br /><em>For strong upvote, click-and-hold<br />(Click twice on mobile)</em></div>}
        placement={tooltipPlacement}
      >
        <AxisVoteButton
          VoteIconComponent={VoteAgreementIcon}
          axis="agreement"
          orientation="right" color="secondary" upOrDown="Upvote"
          enabled={canVote}
          vote={voteProps.vote}
          collectionName={voteProps.collectionName}
          document={voteProps.document}
        />
      </TooltipIfEnabled>}
    </span>
  </TooltipIfDisabled>
}


export default AgreementVoteAxis;


