"use client";
import React, { useState, useMemo } from 'react';
import { AnalyticsContext, useTracking } from "../../lib/analyticsEvents";
import { useLocation } from '../../lib/routeUtil';
import { defineStyles, useStyles } from '../hooks/useStyles';
import SearchIcon from '@/lib/vendor/@material-ui/icons/src/Search';
import { InstantSearch } from '../../lib/utils/componentsWithChildren';
import { Configure, SearchBox, connectStateResults } from 'react-instantsearch-dom';
import { getSearchIndexName, getSearchClient } from '../../lib/search/searchUtil';
import { useCaptureSearchStateChange } from '../search/useSearchAnalytics';
import { ArbitalLogo } from '../icons/ArbitalLogo';
import { filterNonnull } from '@/lib/utils/typeGuardUtils';
import { gql } from "@/lib/generated/gql-codegen";
import { useQuery } from "@/lib/crud/useQuery";
import Loading from "../vulcan-core/Loading";
import WikiTagGroup from "./WikiTagGroup";
import NewWikiTagButton from "./NewWikiTagButton";
import HoverPreviewLink from '../linkPreview/HoverPreviewLink';


const styles = defineStyles("AllWikiTagsPage", (theme: ThemeType) => ({
  searchInputArea: {
    display: "block",
    position: "relative",
    width: "100%",
    height: 48,
    marginBottom: 24,

    "& .ais-SearchBox": {
      display: 'inline-block',
      position: 'relative',
      width: '100%',
      height: 46,
      whiteSpace: 'nowrap',
      boxSizing: 'border-box',
      fontSize: 14,
    },
    "& .ais-SearchBox-form": {
      height: '100%'
    },
    "& .ais-SearchBox-submit": {
      display: "none"
    },
    "& .ais-SearchBox-reset": {
      position: "absolute",
      top: "50%",
      right: 12,
      transform: "translateY(-50%)",
      border: "none",
      background: "none",
      cursor: "pointer",
      opacity: 0.8,
      padding: 4,
      "&:hover": {
        color: theme.palette.grey[700]
      }
    },
    "& .ais-SearchBox-input": {
      height: "100%",
      width: "100%",
      padding: "12px 48px",
      paddingRight: 40,
      verticalAlign: "bottom",
      borderStyle: "none",
      boxShadow: "none",
      backgroundColor: theme.palette.panelBackground.default,
      fontSize: '1.4rem',
      "-webkit-appearance": "none",
      cursor: "text",
      borderRadius: 12,
    },
  },
}))


// Create the artificial "Uncategorized" tags
const uncategorizedRootTag = {
  _id: 'uncategorized-root',
  core: true,
  name: 'Uncategorized',
  slug: 'uncategorized-root',
  oldSlugs: [],
  description: {
    _id: 'uncategorized-root',
    wordCount: 0,
  },
  postCount: 0,
  baseScore: 0,
  maxScore: 0,
  usersWhoLiked: [],
  coreTagId: null,
  parentTagId: null,
  isArbitalImport: false,
  wikiOnly: true,
};

// TODO: we really need to figure out a better way to handle this than slugs, especially with the merged rationality page
const prioritySlugs = [
  'rationality', 'rationality-1', 'ai', 'world-modeling', 
  'world-optimization', 'practical', 'community', 'site-meta'
];

const ArbitalRedirectNotice = ({ onDismiss }: {
  onDismiss: () => void,
}) => {
  const redirectHtml = <div>
    <h2>You have been redirected from Arbital.com</h2>
    <p>Following the end of the <HoverPreviewLink href="/posts/kAgJJa3HLSZxsuSrf/arbital-postmortem">Arbital project</HoverPreviewLink>, the site's content has been integrated into the LessWrong wiki system, ensuring it is preserved for posterity.</p>
    <p>Among other goals, Arbital aimed to the best place on the Internet for explanations. It spawned a great number or excellent pages on AI Alignment and math. Some of the best pages of Arbital include: <HoverPreviewLink href="/w/bayes-rule?lens=bayes_rule_guide">Bayes's Rule Guide</HoverPreviewLink>, <a href="/w/logarithm-1">Logarithm Guide</a>, and many <HoverPreviewLink href="/w/eliezer-s-lost-alignment-articles-the-arbital-sequence">AI alignment pages</HoverPreviewLink> by Eliezer.</p>
    <p>Arbital content is indicated with the Arbital theme color and logo.</p>
  </div>


  return (
    <div className="mb-6 flex flex-row items-center gap-4 rounded-[12px] bg-arbital-green p-4 text-always-white [&_a]:text-always-white [&_a]:underline [&_a]:decoration-dotted [&_h2]:mt-[0rem] [&_h2]:mb-[0.5rem] [&_h2]:text-[1.7rem] [&_h2]:font-medium">
      <ArbitalLogo className="w-[100px] overflow-visible p-2" />
      <div>
        {redirectHtml}
      </div>
      <div className="flex flex-col items-start self-stretch">
        <button className="cursor-pointer border-none bg-transparent text-[2rem] text-always-white hover:text-always-light-grey focus:outline-none" onClick={onDismiss}>×</button>
      </div>
    </div>
  );
}

const TagsQuery = gql(`
  query AllWikiTagsPageQuery($slugs: [String!]!) {
    tags(selector: { tagsBySlugs: { slugs: $slugs } }) {
      results {
        ...ConceptItemFragment
      }
    }
  }
`)

const AllWikiTagsPage = () => {
  const classes = useStyles(styles);
  const { captureEvent } = useTracking();
  const captureSearchState = useCaptureSearchStateChange('allWikiTagsPage', 'Tags', getSearchIndexName('Tags'));
  const { query } = useLocation();
  const isArbitalRedirect = query.ref === 'arbital';

  const { data: tagsData } = useQuery(TagsQuery, {
    variables: {
      slugs: prioritySlugs
    },
    fetchPolicy: 'cache-and-network',
    ssr: true
  });

  const priorityTagsRaw = tagsData?.tags?.results;

  // const { results: priorityTagsRaw } = useMulti({
  //   collectionName: "Tags",
  //   fragmentName: "ConceptItemFragment",
  //   terms: { 
  //     view: "tagsBySlugs",
  //     slugs: [...prioritySlugs]
  //   },
  //   fetchPolicy: 'cache-and-network',
  //   ssr: true,
  // });

  const priorityTags = useMemo(() => {
    if (!priorityTagsRaw) return [];
    const tags = filterNonnull(priorityTagsRaw);
    if (!tags.length) return [];
    
    return [...tags].sort((a: ConceptItemFragment, b: ConceptItemFragment) => {
      const indexA = prioritySlugs.indexOf(a.slug as typeof prioritySlugs[number]);
      const indexB = prioritySlugs.indexOf(b.slug as typeof prioritySlugs[number]);
      return indexA - indexB;
    });
  }, [priorityTagsRaw]);

  const [currentQuery, setCurrentQuery] = useState('');
  const [showArbitalRedirectNotice, setShowArbitalRedirectNotice] = useState(isArbitalRedirect);

  // Function to handle search state changes
  const handleSearchStateChange = (searchState: { query?: string }) => {
    setCurrentQuery(searchState.query || '');
    captureEvent('searchQueryUpdated', { query: searchState.query });
    captureSearchState(searchState);
  };

  const CustomStateResults = useMemo(() => connectStateResults(({ searchResults, isSearchStalled }) => {
    const hits = (searchResults && searchResults.hits) || [];
    const tagIds = hits.map(hit => hit.objectID);

    if (!priorityTags) return null;

    if (isSearchStalled) {
      return <Loading />;
    }

    return (
      <AnalyticsContext searchQuery={currentQuery}>
      <div className="flex w-full grow flex-col gap-8">
        {priorityTags.map((tag: ConceptItemFragment) => (
          tag && <WikiTagGroup
            key={tag._id}
            coreTag={tag}
            searchTagIds={currentQuery ? tagIds : null}
            showArbitalIcons={isArbitalRedirect}
          />
        ))}
        <WikiTagGroup
          coreTag={uncategorizedRootTag}
          searchTagIds={currentQuery ? tagIds : null}
          showArbitalIcons={isArbitalRedirect}
          noLinkOrHoverOnTitle
        />
      </div>
      </AnalyticsContext>
    );
  }), [currentQuery, priorityTags, isArbitalRedirect]);

  return (
    <AnalyticsContext pageContext="allWikiTagsPage">
      <div>
        <div className="absolute top-[78px] right-5">
          <NewWikiTagButton />
        </div>
        <div className="relative mx-auto my-0 max-w-[900px] px-2.5">
          <div className="mb-5 flex flex-col gap-8">
            <div className="flex shrink-0 flex-col gap-2">
              <div className="mb-0 font-header text-[4rem] font-[300]">Concepts</div>
            </div>

            <div className="relative flex h-full w-full max-w-[600px] flex-col items-start">
              <InstantSearch
                indexName={getSearchIndexName('Tags')}
                searchClient={getSearchClient()}
                onSearchStateChange={handleSearchStateChange}
              >
                <div className={classes.searchInputArea}>
                  <Configure hitsPerPage={200} />
                  <SearchIcon className="pointer-events-none absolute top-1/2 left-3 z-1 -translate-y-1/2 text-grey-500" />
                  <SearchBox 
                    translations={{ placeholder: 'What would you like to read about?' }}
                  />
                </div>
                {isArbitalRedirect && showArbitalRedirectNotice && (
                  <ArbitalRedirectNotice
                    onDismiss={() => setShowArbitalRedirectNotice(false)}
                  />
                )}
                <CustomStateResults />
              </InstantSearch>
            </div>
          </div>
        </div>
      </div>
    </AnalyticsContext>
  );
};

export default AllWikiTagsPage;


