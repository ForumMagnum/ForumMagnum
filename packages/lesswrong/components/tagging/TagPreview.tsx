import React, { Fragment, useState } from 'react';
import { tagGetUrl } from '../../lib/collections/tags/helpers';
import { Link } from '../../lib/reactRouterWrapper';
import { tagPostTerms } from './TagPageUtils';
import { getTagDescriptionHtml } from '../common/excerpts/TagExcerpt';
import classNames from 'classnames';
import TagPreviewDescription, { getTagDescriptionHtmlHighlight } from './TagPreviewDescription';
import startCase from 'lodash/startCase';
import TagSmallPostLink from "./TagSmallPostLink";
import type { TagForPreview } from './useTag';
import Loading from "../vulcan-core/Loading";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const PostsListMultiQuery = gql(`
  query multiPostTagPreviewQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {
    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...PostsList
      }
      totalCount
    }
  }
`);

const RELATED_TAG_WRAPPER_CLASSES = "line-clamp-2 text-[1.1rem] text-grey-900";

function tagNameIsBoldedAnywhere(html: string, rawTagName: string): boolean {
  const normalizedTagName = rawTagName.toLowerCase().replace(/[^\w\s]/g, '');
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const boldTags = doc.querySelectorAll('b, strong');

  for (const el of Array.from(boldTags)) {
    const textContent = el.textContent?.toLowerCase().replace(/[^\w\s]/g, '');
    if (textContent?.includes(normalizedTagName)) {
      return true;
    }
  }
  return false;
}

/*
/* If the text displayed on hover preview doesn't contain the tag name bolded, we use this flag to display a title.
/* If summaries are present, we must check for the tag name in the first summary, otherwise we use the tag name 
/* from the main description.
*/
const tagShowTitle = (tag: TagForPreview) => {
  const tooltipText = tag.summaries?.[0]?.contents?.html ?? getTagDescriptionHtmlHighlight(tag);
  if (!tooltipText) {
    return true;
  }

  return !tagNameIsBoldedAnywhere(tooltipText, tag.name);
};

const TagPreview = ({
  tag,
  hash,
  showCount=true,
  hideRelatedTags,
  hideDescription=false,
  postCount=6,
  autoApplied=false,
  setForceOpen,
}: {
  tag: TagForPreview,
  hash?: string,
  showCount?: boolean,
  hideRelatedTags?: boolean,
  hideDescription?: boolean,
  postCount?: number,
  autoApplied?: boolean,
  setForceOpen?: (forceOpen: boolean) => void,
}) => {
  const [activeTab, setActiveTab] = useState<number>(0);

  // Because different tabs can have different heights due to varying content lengths,
  // we need to keep the tooltip open when switching tabs, so that switching from a taller tab
  // to a shorter tab with certain placements doesn't cause the tooltip to close automatically
  // when the cursor is no longer hovering over the tab.
  const updateActiveTab = (index: number) => {
    setActiveTab(index);
    setForceOpen?.(true);
  };

  const showPosts = postCount > 0 && !!tag?._id;
  const { view, limit, ...selectorTerms } = tagPostTerms(tag);
  const { data } = useQuery(PostsListMultiQuery, {
    variables: {
      selector: { [view]: selectorTerms },
      limit: postCount,
      enableTotal: false,
    },
    skip: !showPosts,
    notifyOnNetworkStatusChange: true,
  });

  const results = data?.posts?.results;

  // In theory the type system doesn't allow this, but I'm too scared to
  // remove it
  if (!tag) {
    return (
      <div className="w-[500px] pb-2 max-sm:w-full" />
    );
  }

  const summaryTabs = tag.summaries?.map((summary, index) => (
    <div 
      key={summary.tabTitle}
      className="cursor-pointer! px-3.5 py-2 text-[1.2em] text-grey-alpha data-[selected=true]:-mb-px data-[selected=true]:border-r data-[selected=true]:border-b data-[selected=true]:border-l data-[selected=true]:border-r-grey-alpha/10 data-[selected=true]:border-b-grey-0 data-[selected=true]:border-l-grey-alpha/10 data-[selected=true]:bg-panel-default data-[selected=true]:first-of-type:border-l-0"
      data-selected={activeTab === index}
      onClick={() => updateActiveTab(index)}
    >
      {startCase(summary.tabTitle)}
    </div>
  )) ?? [];

  const showRelatedTags =
    !hideRelatedTags &&
    !!(tag.parentTag || tag.subTags.length);

  const hasFooter = showCount || autoApplied;
  const subTagName = "Sub-" + (
    tag.subTags.length > 1
      ? "Wikitags"
      : "Wikitag"
  );

  const hasDescription = !!getTagDescriptionHtml(tag) && !hideDescription;
  const hasMultipleSummaries = summaryTabs.length > 1;
  return (
    <div className="w-[500px] pb-2 max-sm:w-full">
      {hasMultipleSummaries && <div className="flex flex-row border-b border-grey-alpha/10 bg-panel-posts-item-hover">
       {summaryTabs}
      </div>}
      <TagPreviewTitle tag={tag} />
      <div className="max-h-[600px] overflow-y-auto px-4">
        {hasDescription && <div className="mt-4">
          <TagPreviewDescription 
            tag={tag} 
            hash={hash} 
            {...(tag.summaries?.length ? { activeTab } : {})}
          />
        </div>}
        {showRelatedTags &&
          <div className="mt-3 border-t border-grey-alpha/8 pt-2">
            {tag.parentTag &&
              <div className={classNames(RELATED_TAG_WRAPPER_CLASSES, "type-body2 type-post")}>
                Parent topic:{" "}
                <Link
                  className="text-lw-tertiary-dark"
                  to={tagGetUrl(tag.parentTag)}
                >
                  {tag.parentTag.name}
                </Link>
              </div>
            }
            {tag.subTags.length
              ? (
                <div className={classNames(RELATED_TAG_WRAPPER_CLASSES, "type-body2 type-post")}>
                  <span>
                    {subTagName}:&nbsp;{tag.subTags.map((subTag, idx) => (
                      <Fragment key={idx}>
                        <Link
                          className="text-lw-tertiary-dark"
                          to={tagGetUrl(subTag)}
                        >
                          {subTag.name}
                        </Link>
                        {idx < tag.subTags.length - 1 ? ", " : null}
                      </Fragment>
                    ))}
                  </span>
                </div>
              )
              : null
            }
          </div>
        }
        {showPosts && !tag.wikiOnly &&
          <>
            {results
              ? (
                <div className={hasDescription ? "mt-2.5 mb-2 overflow-hidden border-t border-grey-alpha/8 pt-2" : "mb-2 overflow-hidden pt-2"}>
                  {results.map((post) => post &&
                    <TagSmallPostLink
                      key={post._id}
                      post={post}
                      widerSpacing={postCount > 3}
                    />
                )}
              </div>
            )
            : <Loading />
          }
          {hasFooter &&
            <div className="mt-1.5 mb-0.5 flex border-t border-grey-alpha/8 pt-1.5 text-lw-tertiary-main type-content-numerals">
              {autoApplied &&
                <span className="grow">
                  Tag was auto-applied
                </span>
              }
              {showCount &&
                <span>
                  <Link to={tagGetUrl(tag)}>
                    View all {tag.postCount} posts
                  </Link>
                </span>
              }
            </div>
          }
        </>
        }
      </div>
    </div>
  );
}

const TagPreviewTitle = ({tag}: {
  tag: TagForPreview,
}) => {
  if (!tagShowTitle(tag)) {
    return null;
  }

  // TODO Add comment count and like count
  return <div className="px-4 pt-3 text-[1.2rem] font-semibold text-grey-900 type-content-numerals">
    {tag.name}
  </div>
}

export default TagPreview;
