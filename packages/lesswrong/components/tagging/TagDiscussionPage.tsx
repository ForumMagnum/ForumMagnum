"use client";

import React from 'react';
import { useTagBySlug } from './useTag';
import { tagGetUrl } from '../../lib/collections/tags/helpers';
import { Link } from '../../lib/reactRouterWrapper';
import SingleColumnSection from "../common/SingleColumnSection";
import TagDiscussionSection from "./TagDiscussionSection";
import ContentStyles from "../common/ContentStyles";

const TagDiscussionPage = ({slug}: {slug: string}) => {
  const { tag } = useTagBySlug(slug, "TagFragment");
  return (
    <SingleColumnSection>
      { tag && <Link to={tagGetUrl(tag)}><h1 className="type-display3 mt-0 font-semibold type-content-numerals type-small-caps">{tag.name}</h1></Link>}
      <ContentStyles contentType="comment" className="mb-[18px]">
        Discuss the wikitag on this page.
        Here is the place to ask questions and propose changes.
      </ContentStyles>
      {tag && <TagDiscussionSection
        tag={tag}
      />}
    </SingleColumnSection>
  );
}

export default TagDiscussionPage;
