"use client";

import { filterWhereFieldsNotNull } from '@/lib/utils/typeGuardUtils';
import { userIsAdminOrMod } from '@/lib/vulcan-users/permissions.ts';
import React, { useState } from 'react';
import { useCurrentUser } from '../common/withUser';
import { CurationNoticesForm } from './CurationNoticesForm';
import SunshineCuratedSuggestionsList from "../sunshineDashboard/SunshineCuratedSuggestionsList";
import SingleColumnSection from "../common/SingleColumnSection";
import BasicFormStyles from "../form-components/BasicFormStyles";
import SectionTitle from "../common/SectionTitle";
import ErrorAccessDenied from "../common/ErrorAccessDenied";
import CurationNoticesItem from "./CurationNoticesItem";
import CommentPool from "../comments/CommentPool/CommentPool";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const CurationNoticesFragmentMultiQuery = gql(`
  query multiCurationNoticeCurationPageQuery($selector: CurationNoticeSelector, $limit: Int, $enableTotal: Boolean) {
    curationNotices(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...CurationNoticesFragment
      }
      totalCount
    }
  }
`);

export const CurationPage = () => {
  const currentUser = useCurrentUser()
  const [post, setPost] = useState<PostsList|null>(null)

  const { data, loading } = useQuery(CurationNoticesFragmentMultiQuery, {
    variables: {
      selector: { curationNoticesPage: {} },
      limit: 20,
      enableTotal: false,
    },
    notifyOnNetworkStatusChange: true,
  });

  const curationNotices = data?.curationNotices?.results ?? [];

  const curationNoticesList = curationNotices.filter(notice => !notice.comment);
  const curationCommentsList = filterWhereFieldsNotNull(curationNotices, 'comment', 'post')
  
  if (!currentUser || !userIsAdminOrMod(currentUser)) {
    return <ErrorAccessDenied/>
  }

  return <div>
    <SingleColumnSection>
      <SectionTitle title={'New Curation Notice'} />
          <div>
            {post &&
              <BasicFormStyles>
                {post.title}
                <CurationNoticesForm
                  currentUser={currentUser}
                  postId={post._id}
                />
              </BasicFormStyles>
            }
            <h2>Draft Curation Notices</h2>
            {curationNoticesList?.map((curationNotice) => <CurationNoticesItem curationNotice={curationNotice} key={curationNotice._id}/>)}
            <h2>Published Curation Notices</h2>
            {curationCommentsList.map(({comment, post}) => (
              <CommentPool
                key={comment._id}
                comments={[comment]}
                treeOptions={{
                  showCollapseButtons: true,
                  highlightDate: undefined,
                  post,
                  postPage: false,
                }}
              />
            ))}
          </div>
    </SingleColumnSection>
    {<div className="absolute top-[65px] right-0 w-[210px] max-lg:hidden">
        <SunshineCuratedSuggestionsList limit={50} setCurationPost={setPost}/>
    </div>}
  </div>;
}

export default CurationPage;


