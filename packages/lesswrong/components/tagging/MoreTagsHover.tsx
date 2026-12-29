import React from 'react';
import classNames from 'classnames';
import { Card } from "@/components/widgets/Paper";
import { defineStyles } from '../hooks/defineStyles';
import { useStyles } from '../hooks/useStyles';
import HoverOver from "../common/HoverOver";
import FooterTag, { tagStyle, smallTagTextStyle } from './FooterTag';
import type { FooterTagInfo } from './FooterTagList';

const styles = defineStyles('MoreTagsHover', (theme: ThemeType) => ({
  label: {
    ...tagStyle(theme),
    whiteSpace: 'nowrap',
    cursor: 'default',
  },
  smallText: {
    ...smallTagTextStyle(theme),
  },
  noBackground: {
    backgroundColor: 'transparent',
    border: 'none',
    paddingTop: 3,
    paddingBottom: 3,
  },
  card: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 4,
    maxWidth: 400,
    padding: 12,
  },
}));

const MoreTagsHover = ({ tagInfo, hideScore, smallText, link, noBackground, neverCoreStyling }: {
  tagInfo: FooterTagInfo[],
  hideScore?: boolean,
  smallText?: boolean,
  link?: boolean,
  noBackground?: boolean,
  neverCoreStyling?: boolean,
}) => {
  const classes = useStyles(styles);

  return <HoverOver
    title={<Card className={classes.card}>
      {tagInfo.map(({ tag, tagRel }) => <FooterTag
        key={tag._id}
        tag={tag}
        tagRel={tagRel}
        hoverable="ifDescriptionPresent"
        hideScore={hideScore}
        link={link}
        neverCoreStyling={neverCoreStyling}
      />)}
    </Card>}
    tooltip={false}
    clickable
    placement="bottom-end"
    analyticsProps={{ pageElementContext: "moreTags" }}
  >
    <div className={classNames(classes.label, {
      [classes.smallText]: smallText,
      [classes.noBackground]: noBackground,
    })}>
      +{tagInfo.length} More {tagInfo.length === 1 ? "Tag" : "Tags"}
    </div>
  </HoverOver>
}

export default MoreTagsHover;
