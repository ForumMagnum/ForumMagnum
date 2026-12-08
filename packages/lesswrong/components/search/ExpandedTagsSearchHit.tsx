import React from 'react';
import type { Hit } from 'react-instantsearch-core';
import { Snippet } from 'react-instantsearch-dom';
import { cloudinaryCloudName } from '@/lib/instanceSettings';
import { tagGetUrl } from '../../lib/collections/tags/helpers';
import { useThemeColor } from '../themes/useTheme';
import SearchResultRow from "./SearchResultRow";
import SearchHighlight from "./SearchHighlight";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';

const styles = defineStyles("ExpandedTagsSearchHit", (theme: ThemeType) => ({
  root: {
    maxWidth: 700,
    paddingRight: 44,
    paddingTop: 2,
    paddingBottom: 2,
  },
  link: {
    display: 'block',
    maxWidth: 600,
    [breakpoints.down('sm')]: {
      maxWidth: '80%',
    }
  },
  titleRow: {
    display: "flex",
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: 16,
    rowGap: '3px',
    color: theme.palette.grey[600],
    fontSize: 13,
    fontFamily: theme.typography.fontFamily,
  },
  metaInfo: {
    display: "flex",
    alignItems: 'center',
    columnGap: 3
  },
  title: {
    fontSize: theme.typography.postsItemTitle.fontSize,
    lineHeight: '24px',
    fontFamily: theme.typography.postStyle.fontFamily,
    color: theme.palette.text.normal,
    fontWeight: 400,
  },
  snippet: {
    overflowWrap: "break-word",
    fontFamily: theme.typography.postStyle.fontFamily,
    wordBreak: "break-word",
    fontSize: 14,
    lineHeight: '21px',
    color: theme.palette.grey[700],
    marginTop: 5
  }
}))

const ExpandedTagsSearchHit = ({hit, icon, compact}: {
  hit: Hit<any>,
  icon?: React.ReactNode,
  compact?: boolean,
}) => {
  const classes = useStyles(styles);
  const tag = hit as SearchTag
  const translucentBackground = useThemeColor(theme => theme.palette.panelBackground.translucent3);
  const greyBackground = useThemeColor(theme => theme.palette.grey[0]);

  const style = tag.bannerImageId ? {
    background: `linear-gradient(to left, transparent, ${translucentBackground} 70px, ${greyBackground} 140px), no-repeat right url(https://res.cloudinary.com/${cloudinaryCloudName}/image/upload/c_crop,g_custom/c_fill,h_115,w_140,q_auto,f_auto/${tag.bannerImageId})`
  } : {}

  return <SearchResultRow href={tagGetUrl(tag)} label={tag.name} icon={icon} compact={compact} className={classes.root}>
    <div className={classes.link} style={style}>
      <div className={classes.titleRow}>
        <span className={classes.title}>
          <SearchHighlight hit={hit} attribute="name">{tag.name}</SearchHighlight>
        </span>
        <span>{tag.baseScore ?? 0} karma</span>
        <span>{tag.postCount ?? 0} post{tag.postCount === 1 ? '' : 's'}</span>
      </div>
      <div className={classes.snippet}>
        <Snippet className={classes.snippet} attribute="description" hit={tag} tagName="mark" />
      </div>
    </div>
  </SearchResultRow>
}

export default ExpandedTagsSearchHit;

