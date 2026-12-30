import React from 'react';
import classNames from 'classnames';
import { ArbitalLogo } from '../icons/ArbitalLogo';
import { Link } from '@/lib/reactRouterWrapper';
import { tagGetUrl } from '@/lib/collections/tags/helpers';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import TagsTooltip from "./TagsTooltip";
import LWTooltip from "../common/LWTooltip";

interface ConceptItemProps {
  wikitag: ConceptItemFragment;
  isTitleItem?: boolean;
  showArbitalIcon?: boolean;
  noLinkOrHoverOnTitle?: boolean;
}

const ConceptItem = ({
  wikitag,
  isTitleItem,
  showArbitalIcon,
  noLinkOrHoverOnTitle
}: ConceptItemProps) => {
  const usersWhoLiked = wikitag.usersWhoLiked ?? [];
  const maxScore = wikitag.maxScore ?? 0;

  const titleItem = (
    <div className="flex w-full items-center bg-transparent">
      <div className="mr-3 grow font-serif text-[24px] font-semibold whitespace-nowrap [font-variant:small-caps]">
        {noLinkOrHoverOnTitle
          ? wikitag.name
          : <TagsTooltip
              tagSlug={wikitag.slug}
              noPrefetch
              previewPostCount={3}
              placement='right-start'
          >
            <Link to={tagGetUrl({ slug: wikitag.slug })}>
              {wikitag.name}
            </Link>
          </TagsTooltip>
        }
      </div>
    </div>
  );

  const usersWhoLikedTooltip = (
    <div>
      <div>Users who like this wikitag:</div>
      <div>
        {usersWhoLiked.slice(0, 10).map((user: { displayName: string }) => user.displayName).join(', ')}
        {usersWhoLiked.length > 10 && (
          <span> and {usersWhoLiked.length - 10} more</span>
        )}
      </div>
    </div>
  );

  const regularItem = (
    <div className="flex min-h-4 w-[280px] max-w-[280px] cursor-pointer items-center overflow-hidden py-0.5 pr-0 pl-0.5">
      <LWTooltip
        title={usersWhoLikedTooltip}
        disabled={usersWhoLiked.length === 0}
        placement='bottom-end'
        popperClassName="mr-2"
      >
        <div className="mb-0 w-5 text-left text-[12px] text-grey-700">{maxScore}</div>
      </LWTooltip>
      <div className="mb-px flex min-w-0 shrink grow items-baseline overflow-hidden text-[13px] leading-[1.4] font-normal opacity-95">
        <TagsTooltip
          tagSlug={wikitag.slug}
          noPrefetch
          previewPostCount={
            wikitag.description?.wordCount && wikitag.description.wordCount > 2
              ? 0
              : 6
          }
          placement='bottom-start'
          popperClassName="ml-4"
        >
          <span
            className={classNames(
              "[display:-webkit-box] break-all [-webkit-box-orient:vertical] [-webkit-line-clamp:1]",
              wikitag.isArbitalImport && showArbitalIcon && "text-arbital-green",
            )}
          >
            <Link to={tagGetUrl({ slug: wikitag.slug })}>
              {wikitag.name}
            </Link>
          </span>
        </TagsTooltip>
        {showArbitalIcon && wikitag.isArbitalImport && (
          <LWTooltip
            title='This content was imported in part or entirely from Arbital.com'
            placement='right-start'
          >
            <ArbitalLogo className="relative top-px ml-1 size-2.5 text-arbital-green" strokeWidth={0.7} />
          </LWTooltip>
        )}
        {(wikitag.postCount > 0 && !wikitag.wikiOnly) && (
          <span className="ml-1.5 flex items-center gap-0.5 text-[10px] whitespace-nowrap text-grey-600 opacity-90">
            <TagsTooltip
              tagSlug={wikitag.slug}
              noPrefetch
              previewPostCount={8}
              hideDescription
              placement='bottom-start'
              className="relative -top-px"
              inlineBlock={false}
            >
              ({wikitag.postCount})
            </TagsTooltip>
          </span>
        )}
      </div>
    </div>
  );

  return (
    <AnalyticsContext pageElementContext="conceptItem" tagId={wikitag._id}>
      <div className="flex max-w-[280px] flex-col items-start font-sans">
        {isTitleItem ? titleItem : regularItem}
      </div>
    </AnalyticsContext>
  );
};

export default ConceptItem;
