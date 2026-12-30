import React from 'react';
import type { Hit } from 'react-instantsearch-core';
import { cloudinaryCloudName } from '@/lib/instanceSettings';
import { tagGetUrl } from '../../lib/collections/tags/helpers';
import { useThemeColor } from '../themes/useTheme';
import SearchResultRow from "./SearchResultRow";
import SearchHighlight, { SearchSnippet } from "./SearchHighlight";

const SNIPPET_CLASSES = "mt-[5px] font-serif text-[14px] leading-[21px] wrap-anywhere text-grey-700";

const ExpandedTagsSearchHit = ({hit, icon, compact}: {
  hit: Hit<any>,
  icon?: React.ReactNode,
  compact?: boolean,
}) => {
  const tag = hit as SearchTag
  const translucentBackground = useThemeColor(theme => theme.palette.panelBackground.translucent3);
  const greyBackground = useThemeColor(theme => theme.palette.grey[0]);

  const style = tag.bannerImageId ? {
    background: `linear-gradient(to left, transparent, ${translucentBackground} 70px, ${greyBackground} 140px), no-repeat right url(https://res.cloudinary.com/${cloudinaryCloudName}/image/upload/c_crop,g_custom/c_fill,h_115,w_140,q_auto,f_auto/${tag.bannerImageId})`
  } : {}

  return <SearchResultRow href={tagGetUrl(tag)} label={tag.name} icon={icon} compact={compact} className="max-w-[700px] py-0.5 pr-11">
    <div className="block max-w-[600px] max-md:max-w-[80%]" style={style}>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-[3px] font-sans text-[13px] text-grey-600">
        <span className="font-serif text-[16.9px] leading-6 font-normal text-normal">
          <SearchHighlight hit={hit} attribute="name">{tag.name}</SearchHighlight>
        </span>
        <span>{tag.baseScore ?? 0} karma</span>
        <span>{tag.postCount ?? 0} post{tag.postCount === 1 ? '' : 's'}</span>
      </div>
      <div className={SNIPPET_CLASSES}>
        <SearchSnippet className={SNIPPET_CLASSES} attribute="description" hit={hit} />
      </div>
    </div>
  </SearchResultRow>
}

export default ExpandedTagsSearchHit;

