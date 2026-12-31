"use client";

import React, { useMemo, useState } from 'react';
import { userCanDo } from '../../lib/vulcan-users/permissions';
import { useCurrentUser } from '../common/withUser';
import { useLocation } from '../../lib/routeUtil';
import { SpotlightItem, getSpotlightDisplayTitle } from './SpotlightItem';
import { SpotlightForm } from './SpotlightForm';
import Loading from "../vulcan-core/Loading";
import SectionTitle from "../common/SectionTitle";
import SingleColumnSection from "../common/SingleColumnSection";
import ErrorAccessDenied from "../common/ErrorAccessDenied";
import SpotlightEditorStyles from "./SpotlightEditorStyles";
import ToCColumn from "../posts/TableOfContents/ToCColumn";
import TableOfContents from "../posts/TableOfContents/TableOfContents";
import LoadMore from "../common/LoadMore";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { gql } from "@/lib/generated/gql-codegen";

const SpotlightDisplayMultiQuery = gql(`
  query multiSpotlightSpotlightsPageQuery($selector: SpotlightSelector, $limit: Int, $enableTotal: Boolean) {
    spotlights(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...SpotlightDisplay
      }
      totalCount
    }
  }
`);

export const SpotlightsPage = () => {
  const currentUser = useCurrentUser();
  const [sortBy, setSortBy] = useState<'upcoming' | 'past'>('upcoming');

  const { query } = useLocation();
  const onlyDrafts = query.drafts === 'true';
  const noDrafts = query.drafts === 'false';

  const { view, limit, ...selectorTerms } = {
    view: onlyDrafts ? "spotlightsPageDraft" : "spotlightsPage",
    limit: 500
  };
  const { data, loading, refetch, loadMoreProps } = useQueryWithLoadMore(SpotlightDisplayMultiQuery, {
    variables: {
      selector: { [view]: selectorTerms },
      limit: 500,
      enableTotal: true,
    },
    fetchPolicy: 'network-only',
    nextFetchPolicy: 'network-only',
  });

  const spotlights = useMemo(() => data?.spotlights?.results ?? [], [data?.spotlights?.results]);

  const allNonDraftSpotlights = useMemo(() => spotlights.filter(spotlight => !spotlight.draft), [spotlights]);
  
  // Find the current spotlight (most recently promoted)
  const currentSpotlight = useMemo(() => {
    return [...allNonDraftSpotlights].sort((a, b) => {
      const aTime = new Date(a.lastPromotedAt).getTime();
      const bTime = new Date(b.lastPromotedAt).getTime();
      return bTime - aTime;
    })[0];
  }, [allNonDraftSpotlights]);

  // Upcoming: current + higher positions, sorted by position ascending (next to appear first)
  const upcomingSpotlights = useMemo(() => {
    if (!currentSpotlight) {
      return [...allNonDraftSpotlights].sort((a, b) => a.position - b.position);
    }
    const upcoming = allNonDraftSpotlights.filter(s => s.position >= currentSpotlight.position);
    return upcoming.sort((a, b) => a.position - b.position);
  }, [allNonDraftSpotlights, currentSpotlight]);

  // Past: previous spotlights, sorted by lastPromotedAt descending (most recently shown first)
  const pastSpotlights = useMemo(() => {
    if (!currentSpotlight) return [];
    const past = allNonDraftSpotlights.filter(s => s.position < currentSpotlight.position);
    return past.sort((a, b) => {
      const aTime = new Date(a.lastPromotedAt).getTime();
      const bTime = new Date(b.lastPromotedAt).getTime();
      return bTime - aTime;
    });
  }, [allNonDraftSpotlights, currentSpotlight]);

  const displayedSpotlights = sortBy === 'upcoming' ? upcomingSpotlights : pastSpotlights;
  
  const draftSpotlights = spotlights.filter(spotlight => spotlight.draft)
  const uniqueDocumentIds = [...new Set(draftSpotlights.map(spotlight => spotlight.documentId))];

  if (!userCanDo(currentUser, 'spotlights.edit.all')) {
    return <SingleColumnSection>
      <ErrorAccessDenied/>
    </SingleColumnSection>;
  }

  const totalDisplayedDuration = Math.round(displayedSpotlights.reduce((total, spotlight) => total + spotlight.duration, 0));

  const totalDraftDuration = draftSpotlights.reduce((total, spotlight) => total + spotlight.duration, 0);

  const sectionTitle = sortBy === 'upcoming' ? 'Upcoming Spotlights' : 'Past Spotlights';

  const sectionData = {
    html: "",
    sections: [
      ...(noDrafts ? [] : [
        {
          title: "Draft Spotlights",
          anchor: "draft-spotlights",
          level: 1
        },
        ...draftSpotlights.map(spotlight => ({
          title: getSpotlightDisplayTitle(spotlight),
          anchor: spotlight._id,
          level: 2
        }))
      ]),
      {
        title: sectionTitle,
        anchor: "spotlights",
        level: 1
      },
      ...displayedSpotlights.map(spotlight => ({
        title: getSpotlightDisplayTitle(spotlight),
        anchor: spotlight._id,
        level: 2
      })),
    ],
  }

  return <ToCColumn tableOfContents={<TableOfContents
    sectionData={sectionData}
    title={"Spotlights"}
  />}>
    <SingleColumnSection>
      <SectionTitle title={'New Spotlight'} />
      <div className="mb-4 bg-page-active-area-background p-4 shadow-[0_4px_4px_--alpha(var(--lw-color-grey-alpha)/7%)]">
        <SpotlightEditorStyles>
          <SpotlightForm
            onSuccess={() => refetch()}
          />
        </SpotlightEditorStyles>
      </div>
      {loading && !onlyDrafts && <Loading/>}
      {!noDrafts && <div>
        <SectionTitle title="Draft Spotlights">
          <div>Total: {totalDraftDuration} days, {uniqueDocumentIds.length} spotlights</div>
        </SectionTitle>
        {draftSpotlights.map(spotlight => <SpotlightItem key={`spotlightpage${spotlight._id}`} spotlight={spotlight} refetchAllSpotlights={refetch} showAdminInfo isDraftProcessing={onlyDrafts}/>)}
        <LoadMore {...loadMoreProps} />
      </div>}
      <SectionTitle title={sectionTitle}>
        <div className="flex items-center">
          <div>Total: {totalDisplayedDuration} days, {displayedSpotlights.length} spotlights</div>
          <div className="ml-4 flex cursor-pointer items-center gap-2 select-none max-md:ml-2">
            <span className="text-[14px] font-semibold text-grey-700">Sort by:</span>
            <select 
              className="cursor-pointer rounded-[4px] border border-grey-300 bg-paper px-2 py-1 text-[14px] text-grey-700 hover:border-grey-400"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'upcoming' | 'past')}
            >
              <option value="upcoming">Upcoming</option>
              <option value="past">Past</option>
            </select>
          </div>
        </div>
      </SectionTitle>
      {displayedSpotlights.map(spotlight => <SpotlightItem key={`spotlightpage${spotlight._id}`} spotlight={spotlight} refetchAllSpotlights={refetch} showAdminInfo/>)}
      <LoadMore {...loadMoreProps} />
    </SingleColumnSection>
  </ToCColumn>
}

export default SpotlightsPage


