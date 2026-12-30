import React from 'react';
import type { Hit } from 'react-instantsearch-core';
import { cloudinaryCloudName } from '@/lib/instanceSettings';
import FormatDate from "../common/FormatDate";
import UserNameDeleted from "../users/UserNameDeleted";
import SearchResultRow from "./SearchResultRow";
import SearchHighlight, { SearchSnippet } from "./SearchHighlight";

const SNIPPET_CLASSES = "mt-1 font-serif text-[14px] leading-[21px] wrap-anywhere text-grey-700";

const ExpandedSequencesSearchHit = ({hit, icon, compact}: {
  hit: Hit<any>,
  icon?: React.ReactNode,
  compact?: boolean,
}) => {
  const sequence: SearchSequence = hit

  return <SearchResultRow href={`/sequences/${sequence._id}`} label={sequence.title ?? "Sequence"} icon={icon} compact={compact} className="max-w-[700px] py-0.5 pr-11">
    {sequence.bannerImageId && <img
      className="pointer-events-none absolute top-0 right-0 h-full w-[140px] max-w-[30%] mask-[linear-gradient(to_right,transparent,var(--lw-color-always-black))] object-cover object-right"
      src={`https://res.cloudinary.com/${cloudinaryCloudName}/image/upload/c_crop,g_custom/c_fill,h_115,w_140,q_auto,f_auto/${sequence.bannerImageId}`}
      alt=""
    />}
    <div className="relative block max-w-[600px] cursor-pointer max-md:max-w-[80%]">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-[3px] font-sans text-[13px] text-grey-600">
        <span className="font-serif text-[16.9px] leading-6 font-normal text-normal">
          <span>
            <SearchHighlight hit={hit} attribute="title">{sequence.title}</SearchHighlight>
          </span>
        </span>
        {sequence.authorSlug ? <span>
          <SearchHighlight hit={hit} attribute="authorDisplayName">{sequence.authorDisplayName}</SearchHighlight>
        </span> : <UserNameDeleted />}
        <FormatDate date={sequence.createdAt} />
      </div>
      <div className={SNIPPET_CLASSES}>
        <SearchSnippet className={SNIPPET_CLASSES} attribute="plaintextDescription" hit={hit} />
      </div>
    </div>
  </SearchResultRow>
}

export default ExpandedSequencesSearchHit;
