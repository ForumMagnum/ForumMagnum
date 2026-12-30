"use client";

import React, { useState } from 'react';
import classNames from 'classnames';
import { QueryLink } from '../../lib/reactRouterWrapper';
import { useLocation } from '../../lib/routeUtil';
import { fieldIn } from '../../lib/utils/typeGuardUtils';
import { useDialog } from '../common/withDialog';
import { useCurrentUser } from '../common/withUser';
import { useUpdateCurrentUser } from "../hooks/useUpdateCurrentUser";
import TagFlagEditAndNewForm from "./TagFlagEditAndNewForm";
import SectionTitle from "../common/SectionTitle";
import TagsDetailsItem from "./TagsDetailsItem";
import SectionButton from "../common/SectionButton";
import TagFlagItem from "./TagFlagItem";
import NewTagsList from "./NewTagsList";
import LoadMore from "../common/LoadMore";
import TagActivityFeed from "./TagActivityFeed";
import TagVoteActivity from "./TagVoteActivity";
import SingleColumnSection from "../common/SingleColumnSection";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";

const TagFlagFragmentMultiQuery = gql(`
  query multiTagFlagTaggingDashboardQuery($selector: TagFlagSelector, $limit: Int, $enableTotal: Boolean) {
    tagFlags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...TagFlagFragment
      }
      totalCount
    }
  }
`);

const TagWithFlagsFragmentMultiQuery = gql(`
  query multiTagTaggingDashboardQuery($selector: TagSelector, $limit: Int, $enableTotal: Boolean) {
    tags(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...TagWithFlagsFragment
      }
      totalCount
    }
  }
`);

const TagFlagEditFragmentQuery = gql(`
  query TaggingDashboard($documentId: String) {
    tagFlag(input: { selector: { documentId: $documentId } }) {
      result {
        ...TagFlagEditFragment
      }
    }
  }
`);

const NAVIGATION_LINKS_DIVIDER_CLASSES = "mr-auto mb-1 block w-[260px] border-b border-grey-alpha/10";

const TaggingDashboard = () => {
  const { query } = useLocation();
  const currentUser = useCurrentUser();
  const updateCurrentUser = useUpdateCurrentUser()
  const [collapsed, setCollapsed] = useState(currentUser?.taggingDashboardCollapsed || false);
  
  const multiTerms = {
    allPages: {view: "allPagesByNewest"},
    myPages: {view: "userTags", userId: currentUser?._id},
    //tagFlagId handled as default case below
  } as const
    
  const terms = fieldIn(query.focus, multiTerms) ? multiTerms[query.focus] : { view: "tagsByTagFlag", tagFlagId: query.focus };
  const { view, ...selectorTerms } = terms;
  const { data: dataTagsWithFlags, loading, loadMoreProps } = useQueryWithLoadMore(TagWithFlagsFragmentMultiQuery, {
    variables: {
      selector: { [view]: selectorTerms },
      limit: 10,
      enableTotal: false,
    },
    itemsPerPage: 50,
  });

  const tags = dataTagsWithFlags?.tags?.results;

  const tagsFiltered = ["allPages", "myPages"].includes(query.focus)  //if not showing all tags, only show those with at least one non-deleted tag flag
    ? tags
    : tags?.filter(tag => (tag as TagWithFlagsFragment)?.tagFlags.some(tagFlag => !tagFlag.deleted))
  
  const { data: dataTagFlagFragment } = useQuery(TagFlagFragmentMultiQuery, {
    variables: {
      selector: { allTagFlags: {} },
      limit: 100,
      enableTotal: false,
    },
    notifyOnNetworkStatusChange: true,
  });

  const tagFlags = dataTagFlagFragment?.tagFlags?.results;
  
  const focusedTagFlagId = tagFlags?.find(tagFlag => tagFlag._id === query.focus)?._id;

  const { data } = useQuery(TagFlagEditFragmentQuery, {
    variables: { documentId: focusedTagFlagId },
    skip: !focusedTagFlagId,
  });
  const focusedTagFlag = data?.tagFlag?.result;

  const { openDialog } = useDialog();
  
  const dashboardTagsNameAlt = "Wikitags";

  return <div>
    <div className={classNames(
      "mx-auto mb-8 max-w-[960px]",
      // TODO: replace this hacky solution with a more comprehensive refactoring of SingleColumnSection.
      // (SingleColumnLayout should probably be replaced by grid-css in Layout.tsx)
      "md:w-[960px]",
    )}>
      <div className="block pb-[3px] text-[1.5rem] leading-[0.9em] font-[300] text-max-intensity opacity-100">
        <div className={NAVIGATION_LINKS_DIVIDER_CLASSES}/>
        <p><a href="#Pages_in_need_of_work">{dashboardTagsNameAlt} in Need of Work</a></p>
        <p><a href="#Newest_tags">Newest Wikitag</a></p>
        <p><a href="#Tag_voting_activity">Wikitag Voting Activity</a></p>
        <p><a href="#Tag_activity_feed">Combined {dashboardTagsNameAlt} Activity Feed</a></p>
        <div className={NAVIGATION_LINKS_DIVIDER_CLASSES}/>
      </div>
      <div id="Pages_in_need_of_work">
        <SectionTitle title={`${dashboardTagsNameAlt} in Need of Work`}>
          <SectionButton>
            {query.focus && <QueryLink query={{}}> Reset Filter </QueryLink>}
            {currentUser?.isAdmin &&
              <span className="ml-2" onClick={() => openDialog({
                name: "TagFlagEditAndNewForm",
                contents: ({onClose}) => <TagFlagEditAndNewForm
                  onClose={onClose}
                  {...(query.focus && focusedTagFlag) ? { initialData: focusedTagFlag } : {}}
                />
              })}>
                {query.focus
                  ? `Edit Wikitag Flag`
                  : `New Wikitag Flag`
                }
              </span>
            }
            <a
              className="ml-2"
              onClick={async () => {
                 setCollapsed(!collapsed)
                 if (currentUser) {
                   void updateCurrentUser({
                     taggingDashboardCollapsed: !collapsed
                   })
                 }
                 }
              }
            > {collapsed ? "Uncollapse" : "Collapse"} {"Wikitags"}</a>
          </SectionButton>
        </SectionTitle>
        <div className="mb-2">
          <QueryLink query={query.focus === "allPages" ? {} : {focus: "allPages"}}>
            <TagFlagItem itemType={"allPages"} style={query.focus === "allPages" ? "black" : "grey"}/>
          </QueryLink>
          {currentUser && <QueryLink query={query.focus === "myPages" ? {} : {focus: "myPages"}}>
            <TagFlagItem itemType={"userPages"} style={query.focus === "myPages" ? "black" : "grey"}/>
          </QueryLink>}
          {tagFlags?.map(tagFlag => <QueryLink key={tagFlag._id} query={query.focus === tagFlag._id ? {} : {focus: tagFlag._id}}>
            <TagFlagItem documentId={tagFlag._id} style={query.focus === tagFlag._id ? "black" : "grey"} />
          </QueryLink>)}
        </div>
        {!loading && tagsFiltered?.map(tag => <TagsDetailsItem
          key={tag._id}
          tag={tag}
          showFlags
          flagId={query.focus}
          collapse={collapsed}
        />)}
        <div className="inline-block grow text-left leading-[1.5rem] font-normal text-lw-tertiary-main">
          <LoadMore {...loadMoreProps}/>
        </div>
      </div>
    </div>
    <SingleColumnSection>
      <div id="Newest_tags" className="pb-2.5">
        <SectionTitle title={`Newest Wikitags`}/>
        <NewTagsList showHeaders={false}/>
      </div>
      <div id="Tag_voting_activity" className="pb-2.5">
        <SectionTitle title="Wikitag Voting Activity"/>
        <TagVoteActivity showHeaders={false} showNewTags={false} limit={10} itemsPerPage={100}/>
      </div>
      <div id="Tag_activity_feed" className="pb-2.5">
        <TagActivityFeed pageSize={20}/>
      </div>
    </SingleColumnSection>
  </div>
}


export default TaggingDashboard


