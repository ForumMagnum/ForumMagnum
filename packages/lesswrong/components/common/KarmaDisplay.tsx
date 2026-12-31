import { useForumType } from '@/components/hooks/useForumType';
import { getForumKarma } from '@/lib/voting/forumKarma';
import React from "react";
import type { TooltipPlacement } from "@/components/common/TooltipGroup";
import LWTooltip from "./LWTooltip";

const KarmaDisplay = ({document, placement="left", linkItem}: {
  document: Pick<VoteableType, "baseScore"|"afBaseScore"|"af"|"voteCount">,
  placement?: TooltipPlacement,
  linkItem?: React.ReactNode,
}) => {
  const { isAF, forumType } = useForumType();
  const baseScore = getForumKarma(document, forumType);
  const afBaseScore = !isAF && document.af
    ? document.afBaseScore
    : null;
  return (
    <LWTooltip
      placement={placement}
      clickable={!!linkItem}
      title={
        <div>
          <div>{baseScore} karma</div>
          <div>({document.voteCount} votes)</div>
          {linkItem}
          {afBaseScore &&
            <div><em>({afBaseScore} karma on AlignmentForum.org)</em></div>
          }
        </div>
      }
    >
      {baseScore}
    </LWTooltip>
  );
};

export default KarmaDisplay;


