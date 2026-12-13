"use client";

import React from 'react';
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
    ...theme.typography.display3,
    fontSize: "clamp(26px, 5vw, 34px)",
    lineHeight: 1.2,
    margin: "20px 0 12px",
    fontWeight: 400,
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
      { tag && <Link to={tagGetUrl(tag)}><h1 className={classes.title}>{tag.name}</h1></Link>}
      <ContentStyles contentType="comment" className={classes.description}>
        Ask questions or suggest changes to this wikitag.
      </ContentStyles>
      {tag && <TagDiscussionSection
        tag={tag}
      />}
    </SingleColumnSection>
  );
}

export default TagDiscussionPage;
