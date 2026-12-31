import React from 'react';
import { GUIDE_PATH_PAGES_MAPPING } from "@/lib/arbital/paths";
import { useLocation } from '@/lib/routeUtil';
import { Link } from '@/lib/reactRouterWrapper';
import { TagLens } from '@/lib/arbital/useTagLenses';
import { useTagOrLens } from '../hooks/useTagOrLens';
import { tagGetUrl } from '@/lib/collections/tags/helpers';
import ForumIcon from "../common/ForumIcon";

function usePathInfo(tag: TagPageFragment|TagPageWithRevisionFragment|null, lens: TagLens|null) {
  const { query } = useLocation();

  if (!tag) {
    return undefined;
  }

  const pathId = query.pathId;
  const pathPages = pathId ? GUIDE_PATH_PAGES_MAPPING[pathId as keyof typeof GUIDE_PATH_PAGES_MAPPING] : undefined;

  if (!pathPages) {
    return undefined;
  }

  const tagSlugs = [tag.slug, ...tag.oldSlugs];
  const lensSlugs = lens ? [lens.slug, ...lens.oldSlugs] : [];
  const allSlugs = [...tagSlugs, ...lensSlugs];
  let currentPagePathIndex;
  for (let slug of allSlugs) {
    const index = pathPages.indexOf(slug);
    if (index >= 0) {
      currentPagePathIndex = index;
      break;
    }
  }

  if (currentPagePathIndex === undefined) {
    return undefined;
  }

  const nextPageId = currentPagePathIndex < pathPages.length - 1 ? pathPages[currentPagePathIndex + 1] : undefined;
  const previousPageId = currentPagePathIndex > 0 ? pathPages[currentPagePathIndex - 1] : undefined;
  const displayPageIndex = currentPagePathIndex + 1;
  const pathPageCount = pathPages.length;

  return { displayPageIndex, nextPageId, previousPageId, pathPageCount, pathId };
}

const PathInfo = ({tag, lens}: {
  tag: TagPageFragment
  lens: TagLens|null
}) => {
  const pathInfo = usePathInfo(tag, lens);

  const { tag: guideTag, lens: guideLens } = useTagOrLens(pathInfo?.pathId ?? '', 'TagBasicInfo', { skip: !pathInfo?.pathId });

  const guidePageName = guideTag?.name ?? guideLens?.title;
  
  if (!pathInfo) {
    return null;
  }

  return <div className="mt-6 flex flex-row items-center justify-end gap-4">
    {/* 
      * We don't show a button if there's no previous page, since it's not obvious what should happen if the user clicks it.
      * One might be tempted to have it navigate back in history, but if the user got to this page by clicking "Back" from the next page in the path,
      * they'd be sent back to the next page instead of the page which started them on the path. Even that only makes sense in the context of the Bayes' Rule guide.
      */}
    {pathInfo.previousPageId && <Link
      className="flex shrink-0 flex-row items-center text-grey-alpha/50!"
      to={tagGetUrl({slug: pathInfo.previousPageId}, {pathId: pathInfo.pathId})}
    >
      <ForumIcon icon="ArrowLeft" className="mt-[3px] mr-1 [--icon-size:16px]" />
      Back
    </Link>}
    <span>
      {`You are reading `}
      <strong>{guidePageName}</strong>
      {`, page ${pathInfo.displayPageIndex} of ${pathInfo.pathPageCount}`}
    </span>
    {pathInfo.nextPageId && <Link
      className="flex shrink-0 flex-row items-center rounded-sm bg-panel-darken15 px-2 pt-1 pb-[5px] text-grey-alpha/70!"
      to={tagGetUrl({slug: pathInfo.nextPageId}, {pathId: pathInfo.pathId})}
    >
      Continue
      <ForumIcon icon="ArrowRight" className="mt-[3px] ml-1 [--icon-size:16px]" />
    </Link>}
  </div>
}

export default PathInfo;


