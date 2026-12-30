import React from 'react';
import { useSubtitlePortal } from '@/components/layout/SubtitlePortalContext';
import { useForumType } from '@/components/hooks/useForumType';
import { Link } from '@/lib/reactRouterWrapper';
import { useIsPetrovDayRitualActive } from '../seasonal/petrovDay/petrov-day-story/useIsPetrovDayRitualActive';

export const HEADER_SUBTITLE_CLASSES = "HeaderSubtitle-subtitle ml-[1em] border-l border-grey-400 pl-[1em] text-header uppercase";

const HeaderSubtitle = () => {
  const { containerRef, hasSubtitleContent } = useSubtitlePortal();
  const { isLW } = useForumType();
  const petrovDayRitualActive = useIsPetrovDayRitualActive();

  return <div className="shrink overflow-hidden whitespace-nowrap">
    <span ref={containerRef} />
    {isLW && petrovDayRitualActive && !hasSubtitleContent && <span className={HEADER_SUBTITLE_CLASSES}>
      <Link to="/petrov/ceremony">Petrov Day</Link>
    </span>}
  </div>
}

export default HeaderSubtitle;
