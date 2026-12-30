import React, { useState, FC } from 'react';
import type { TagLens } from '@/lib/arbital/useTagLenses';
import classNames from 'classnames';
import { tagGetUrl } from '@/lib/collections/tags/helpers';
import { Link } from '../../lib/reactRouterWrapper';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import { SideItemsSidebar } from "../contents/SideItems";
import ContentStyles from "../common/ContentStyles";
import TagsTooltip from "./TagsTooltip";

const RELATIONSHIP_ROW_CLASSES = "flex w-fit min-w-min flex-initial flex-wrap [&>span]:first:font-[550]";
const RELATIONSHIPS_TITLE_CLASSES = "mr-1 font-[550] whitespace-nowrap text-grey-600";
const PARENT_OR_CHILD_CLASSES = "inline-flex items-center [font-size:unset]! font-normal whitespace-nowrap not-last:after:mr-1 not-last:after:content-[',_']";
const LINKED_TAG_MORE_CLASSES = "cursor-pointer text-grey-550 hover:opacity-70";

interface ArbitalLinkedPage {
  _id: string,
  name: string,
  slug: string,
}

export const LWTagPageRightColumn = ({tag, selectedLens}: {
  tag: TagPageFragment
  selectedLens: TagLens|undefined,
}) => {
  return <div className="w-[300px] pr-[30px] max-lg:hidden">
    <div>
      <SideItemsSidebar/>
    </div>
  </div>
}

export const ArbitalLinkedPagesRightSidebar = ({ tag, selectedLens, arbitalLinkedPages }: {
  tag: TagPageFragment,
  selectedLens?: TagLens,
  arbitalLinkedPages?: ArbitalLinkedPagesFragment,
}) => {
  const [isChildrenExpanded, setIsChildrenExpanded] = useState(false);

  if (!arbitalLinkedPages) {
    return null;
  }

  const { requirements, teaches, lessTechnical, moreTechnical, slower, faster, parents, children } = arbitalLinkedPages;

  const teachesFiltered = teaches?.filter((linkedPage: ArbitalLinkedPage) => linkedPage.slug !== selectedLens?.slug && linkedPage.slug !== tag.slug);
  const childrenDefaultLimitToShow = 4;

  return <AnalyticsContext pageSectionContext="wikitagRelationshipsRightSidebar">
    <ContentStyles contentType="tag">
      <div className="group/linked-tags-header relative -mt-2 mb-1 block cursor-pointer text-[1rem] text-grey-600">
        <div className="group-hover/linked-tags-header:block">
          <LinkedPageListSection title="Relies on" linkedPages={requirements} />
          <LinkedPageListSection title="Teaches" linkedPages={teachesFiltered} />
          <LinkedPageListSection title="Slower alternatives" linkedPages={slower} />
          <LinkedPageListSection title="Less technical alternatives" linkedPages={lessTechnical} />
          <LinkedPageListSection title="Faster alternatives" linkedPages={faster} />
          <LinkedPageListSection title="More technical alternatives" linkedPages={moreTechnical} />
          <LinkedPageListSection title="Parents" linkedPages={parents} />
          <LinkedPageListSection 
            title="Children" 
            linkedPages={children} 
            limit={isChildrenExpanded ? undefined : childrenDefaultLimitToShow}
          >
            {!isChildrenExpanded && children?.length > childrenDefaultLimitToShow && (
              <div 
                className={LINKED_TAG_MORE_CLASSES}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsChildrenExpanded(true);
                }}
              >
                and {children.length - childrenDefaultLimitToShow} more
              </div>
            )}
          </LinkedPageListSection>
        </div>
      </div>
    </ContentStyles>
  </AnalyticsContext>;
}

const LinkedPageListSection = ({ title, linkedPages, children, limit }: {
  title: string,
  linkedPages: ArbitalLinkedPage[] | null,
  children?: React.ReactNode,
  limit?: number,
}) => {
  if (!hasList(linkedPages)) {
    return null;
  }

  return <div className="mb-5">
    <div className="type-subtitle mb-0.5 text-[1rem] font-normal whitespace-nowrap [font-variant:all-petite-caps]">{title}</div>
    {linkedPages.slice(0, limit).map((linkedPage) => <LinkedPageDisplay key={linkedPage.slug} linkedPage={linkedPage} />)}
    {children}
  </div>
}

const LinkedPageDisplay = ({linkedPage, className}: {linkedPage: ArbitalLinkedPage, className?: string}) => {
  return <div key={linkedPage.slug} className={classNames("block w-full truncate text-[1rem]", className)}>
    <TagsTooltip placement="left" tagSlug={linkedPage.slug}>
      <Link to={tagGetUrl(linkedPage)}>{linkedPage.name}</Link>
    </TagsTooltip>
  </div>
}

export const ArbitalRelationshipsSmallScreen = ({arbitalLinkedPages, selectedLens, tag}: {
  arbitalLinkedPages?: ArbitalLinkedPagesFragment
  selectedLens?: TagLens,
  tag: TagPageFragment,
}) => {
  if (!arbitalLinkedPages) {
    return null;
  }
  const { requirements, teaches } = arbitalLinkedPages;
  const teachesFiltered = teaches?.filter((linkedPage: ArbitalLinkedPage) => linkedPage.slug !== selectedLens?.slug && linkedPage.slug !== tag.slug);
  
  return (
    <AnalyticsContext pageSectionContext="wikitagRelationshipsSmallScreen">
      <ContentStyles contentType="tag">
        <div className="mt-2 flex flex-wrap gap-x-2 gap-y-0 type-body2 lg:hidden [&_.break]:h-0 [&_.break]:basis-full [&>div>span]:first:text-grey-600">
          {requirements.length > 0 && (
            <div className={RELATIONSHIP_ROW_CLASSES}>
              <span className="mr-[3px]">{'Requires: '}</span>
              {requirements.map((req: ArbitalLinkedPage, i: number) => (
                <span key={req.slug} className="mr-[3px]">
                  <TagsTooltip tagSlug={req.slug}>
                    <Link to={tagGetUrl(req)}>{req.name}</Link>
                  </TagsTooltip>
                  {i < requirements.length - 1 && ', '}
                </span>
              ))}
            </div>
          )}
          {teachesFiltered.length > 0 && (
            <div className={RELATIONSHIP_ROW_CLASSES}>
              <span className="mr-[3px]">{'Teaches: '}</span>
              {teachesFiltered.map((subject: ArbitalLinkedPage, i: number) => (
                <span key={subject.slug} className="mr-[3px]">
                  <TagsTooltip tagSlug={subject.slug}>
                    <Link to={tagGetUrl(subject)}>{subject.name}</Link>
                  </TagsTooltip>
                  {i < teachesFiltered.length - 1 && ', '}
                </span>
              ))}
            </div>
          )}
        </div>
      </ContentStyles>
    </AnalyticsContext>
  );
}

export const ParentsAndChildrenSmallScreen: FC<{ arbitalLinkedPages?: ArbitalLinkedPagesFragment, tagOrLensName: string }> = ({ arbitalLinkedPages, tagOrLensName }) => {
  const parents: ArbitalLinkedPage[] = arbitalLinkedPages?.parents ?? [];
  const children: ArbitalLinkedPage[] = arbitalLinkedPages?.children ?? [];
  const [isChildrenExpanded, setIsChildrenExpanded] = useState(false);
  if (parents.length === 0 && children.length === 0) return null;

  return (
    <AnalyticsContext pageSectionContext="wikitagParentsAndChildrenSmallScreens">
      <ContentStyles contentType="tag" className="md:hidden">
        <div className="mt-8 flex flex-col gap-1 pt-5 type-body2 [line-height:inherit] text-grey-600">
          {parents.length > 0 && <div className="flex flex-row flex-wrap">
            <div className={RELATIONSHIPS_TITLE_CLASSES}>Parents:</div>
            {parents.map((parent: ArbitalLinkedPage) => (
              <LinkedPageDisplay key={parent.slug} linkedPage={parent} className={PARENT_OR_CHILD_CLASSES} />
            ))}
          </div>}
          {children.length > 0 && <div className="flex flex-row flex-wrap">
            <div className={RELATIONSHIPS_TITLE_CLASSES}>Children:</div>
            {children.slice(0, isChildrenExpanded ? undefined : 2).map((child: ArbitalLinkedPage) => (
              <LinkedPageDisplay key={child.slug} linkedPage={child} className={PARENT_OR_CHILD_CLASSES} />
            ))}
            {!isChildrenExpanded && children.length > 2 && (
              <div 
                className={LINKED_TAG_MORE_CLASSES}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsChildrenExpanded(true);
                }}
              >
                and {children.length - 2} more
              </div>
            )}
          </div>}
        </div>
      </ContentStyles>
    </AnalyticsContext>
  );
};


function hasList(list: ArbitalLinkedPage[] | null): list is ArbitalLinkedPage[] {
  return !!(list && list?.length > 0);
}

