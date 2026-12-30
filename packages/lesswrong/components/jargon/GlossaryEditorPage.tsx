"use client";

import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { useCurrentUser } from '../common/withUser';
import { userCanPassivelyGenerateJargonTerms } from '@/lib/betas';
import { useLocation } from '@/lib/routeUtil';
import GlossaryEditForm from "./GlossaryEditForm";
import SingleColumnSection from "../common/SingleColumnSection";
import PostsTitle from "../posts/PostsTitle";
import LoadMore from "../common/LoadMore";
import SectionTitle from "../common/SectionTitle";
import ContentStyles from "../common/ContentStyles";
import ErrorAccessDenied from "../common/ErrorAccessDenied";
import Row from "../common/Row";
import UsersNameDisplay from "../users/UsersNameDisplay";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { gql } from "@/lib/generated/gql-codegen";

const PostsEditQueryFragmentMultiQuery = gql(`
  query multiPostGlossaryEditorPageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean, $version: String) {
    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...PostsEditQueryFragment
      }
      totalCount
    }
  }
`);

export const GlossaryEditorPage = () => {
  const { forumType } = useForumType();
  const currentUser = useCurrentUser();

  const { query } = useLocation();
  const limit = query.limit ? parseInt(query.limit) : 5;
  const showAll = query.all === 'true' && currentUser?.isAdmin;
  // TODO: this didn't seem to be used even before any of the gql refactoring
  // const view: PostsViewName = ["new", "top"].includes(query.view ?? '') ? query.view as PostsViewName : 'new'

  const { data,  loadMoreProps } = useQueryWithLoadMore(PostsEditQueryFragmentMultiQuery, {
    variables: {
      selector: { top: { userId: showAll ? undefined : currentUser?._id } },
      limit: limit,
      enableTotal: false,
    },
    itemsPerPage: 50,
  });

  const posts = data?.posts?.results ?? [];

  if (!currentUser) {
    return <SingleColumnSection><ErrorAccessDenied/></SingleColumnSection>;
  }
  if (!userCanPassivelyGenerateJargonTerms(currentUser, forumType)) {
    return <SingleColumnSection>
      Currently, the Glossary Editor is only available to users with over 100 karma.
    </SingleColumnSection>;
  }

  return <div>
    <SingleColumnSection>
      <SectionTitle title="Glossary Editor" />
      <ContentStyles contentType="post">
        <><p>Edit the glossary for your posts.</p><br/><br/></>
      </ContentStyles>
      {posts.map(post => <div key={post._id} className="mb-8">
        <Row justifyContent="space-between">
          <PostsTitle post={post} showIcons={false}/>
          {showAll && <UsersNameDisplay user={post.user}/>}
        </Row>
        <div className="mt-1 bg-page-active-area-background px-4 pt-4 pb-8">
          <GlossaryEditForm document={post} showTitle={false}/>
        </div>
      </div>)}
      {posts.length === 0 && <div>No posts found</div>}
      <LoadMore {...loadMoreProps} />
    </SingleColumnSection>
  </div>;
}

export default GlossaryEditorPage;


