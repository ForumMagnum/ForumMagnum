"use client";

import React from 'react';
import classNames from 'classnames';
import { useTagBySlug } from './useTag';
import { tagGetUrl } from '../../lib/collections/tags/helpers';
import { Link } from '../../lib/reactRouterWrapper';
import SingleColumnSection from "../common/SingleColumnSection";
import TagDiscussionSection from "./TagDiscussionSection";
import ContentStyles from "../common/ContentStyles";
import { useStyles } from '../hooks/useStyles';
import { defineStyles } from '../hooks/defineStyles';

const styles = defineStyles("TagDiscussionPage", (theme: ThemeType) => ({
  title: {
    marginTop: 0,
    fontWeight: 600,
  },
  description: {
    marginBottom: 18,
  },
}));

const TagDiscussionPage = ({slug}: {slug: string}) => {
  const classes = useStyles(styles);
  const { tag } = useTagBySlug(slug, "TagFragment");
  return (
    <SingleColumnSection>
      { tag && <Link to={tagGetUrl(tag)}><h1 className={classNames("type-display3 type-content-numerals type-small-caps", classes.title)}>{tag.name}</h1></Link>}
      <ContentStyles contentType="comment" className={classes.description}>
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
