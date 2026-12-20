import React, { useState } from 'react';
import { breakpoints } from '@/lib/breakpoints';
import classNames from 'classnames';
import { getCollectionOrSequenceUrl } from '../../lib/collections/sequences/helpers';
import DeferRender from '../common/DeferRender';
import CloudinaryImage from "../common/CloudinaryImage";
import UsersName from "../users/UsersName";
import LinkCard from "../common/LinkCard";
import LWPopper from "../common/LWPopper";
import { useHover } from "../common/withHover";
import SequencesSummary, { SEQUENCES_SUMMARY_PADDING } from "./SequencesSummary";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const META_PADDING_TOP = 10;
const META_PADDING_LEFT = 12;
const META_PADDING_RIGHT = 8;

const styles = defineStyles('SequencesGridItem', (theme: ThemeType) => ({
  root: {
    ...theme.typography.postStyle,

    boxShadow: theme.palette.boxShadow.default,
    paddingBottom: 0,
    display: "flex",
    flexDirection: "column",

    "&:hover": {
      boxShadow: theme.palette.boxShadow.sequencesGridItemHover,
      color: theme.palette.text.normal,
    },

    [breakpoints.down('smallish')]: {
      width: "335px !important",
    },
    [breakpoints.down('tiny')]: {
      width: "100% !important",
    },
  },

  title: {
    fontSize: 16,
    lineHeight: 1.0,
    paddingTop: 2,
    overflow: "hidden",
    ...theme.typography.smallCaps,
    marginBottom: 0,
    "&:hover": {
      color: "inherit",
      textDecoration: "none",
    }
  },
  titleClamped: {
    maxHeight: 34,
    display: "-webkit-box",
    "-webkit-line-clamp": 2,
    "-webkit-box-orient": "vertical",
    textOverflow: "ellipsis",
  },

  draft: {
    textTransform: "uppercase",
    color: theme.palette.text.sequenceIsDraft,
  },

  author: {
    color: theme.palette.text.dim,
  },

  meta: {
    paddingLeft: META_PADDING_LEFT,
    paddingTop: META_PADDING_TOP,
    paddingRight: META_PADDING_RIGHT,
    paddingBottom: 5,
    flexGrow: 1,
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    background: theme.palette.panelBackground.default
  },
  hiddenAuthor: {
    paddingBottom: 8
  },
  // The hover summary opens at the top left corner of `meta` (the bottom left
  // corner of the image), as wide as the card, and is shifted so that its
  // header, which repeats the title and author, lies exactly over the card's
  // own: the same elements, at the same position and wrapping at the same
  // width.
  hover: {
    containerType: "inline-size",
    position: "relative",
    left: META_PADDING_LEFT - SEQUENCES_SUMMARY_PADDING,
    top: META_PADDING_TOP - SEQUENCES_SUMMARY_PADDING,
  },
  hoverHeader: {
    ...theme.typography.postStyle,
    color: theme.palette.text.normal,
    width: `calc(100cqw - ${META_PADDING_LEFT + META_PADDING_RIGHT}px)`,
  },
  image: {
    backgroundColor: theme.palette.grey[200],
    display: 'block',
    height: 95,
    [breakpoints.down('smallish')]: {
      height: "124px !important",
    },
    "& img": {
      width: "100%",
      height: 95,
      [breakpoints.down('smallish')]: {
        width: "335px !important",
        height: "124px !important",
      },
      [breakpoints.down('tiny')]: {
        width: "100% !important",
      },
    }
  }
}))

/** The image a sequence's card shows when it has no card image of its own. */
export const DEFAULT_SEQUENCE_CARD_IMAGE_ID = "sequences/vnyzzznenju0hzdv6pqb.jpg";

const SequenceTitleAndAuthor = ({sequence, showAuthor, clampTitle}: {
  sequence: SequencesPageFragment,
  showAuthor: boolean,
  clampTitle: boolean,
}) => {
  const classes = useStyles(styles);

  return <>
    <div className={classNames(classes.title, clampTitle && classes.titleClamped)}>
      {sequence.draft && <span className={classes.draft}>[Draft] </span>}
      {sequence.title}
    </div>
    {showAuthor && sequence.user &&
      <div className={classes.author}>
        by <UsersName user={sequence.user} />
      </div>}
  </>;
}

/**
 * A sequence's card, as shown in the Library grid: its card image, title and
 * (optionally) author, linking to the sequence with a summary on hover.
 * `linked={false}` shows the card without the link and hover summary, and
 * `image` replaces the card image; the sequence editor uses both to let the
 * author set the card image on a preview of the card.
 */
const SequencesGridItem = ({sequence, showAuthor=false, linked=true, image}: {
  sequence: SequencesPageFragment,
  showAuthor?: boolean,
  linked?: boolean,
  image?: React.ReactNode,
}) => {
  const classes = useStyles(styles);
  const { hover, eventHandlers } = useHover({
    eventProps: { pageElementContext: "tooltipHovered" },
  });
  const [imageElement, setImageElement] = useState<HTMLDivElement|null>(null);

  const imageId = sequence.gridImageId || DEFAULT_SEQUENCE_CARD_IMAGE_ID;

  const contents = <>
    <div className={classes.image} ref={setImageElement}>
      {image ?? <DeferRender ssr={false}>
        <CloudinaryImage
          publicId={imageId}
          height={124}
          width={315}
        />
      </DeferRender>}
    </div>
    <div className={classNames(classes.meta, {[classes.hiddenAuthor]:!showAuthor})}>
      <SequenceTitleAndAuthor sequence={sequence} showAuthor={showAuthor} clampTitle />
    </div>
  </>;

  return <div className={classes.root}>
    {linked
      ? <div {...eventHandlers}>
          <LinkCard to={getCollectionOrSequenceUrl(sequence)}>
            {contents}
          </LinkCard>
          <LWPopper
            open={hover}
            anchorEl={imageElement}
            placement="bottom-start"
            allowOverflow
            matchAnchorWidth
            roundOffsets={false}
            clickable={false}
          >
            <div className={classes.hover}>
              <SequencesSummary
                sequence={sequence}
                header={<div className={classes.hoverHeader}>
                  <SequenceTitleAndAuthor sequence={sequence} showAuthor={showAuthor} clampTitle={false} />
                </div>}
              />
            </div>
          </LWPopper>
        </div>
      : contents}
  </div>
}

export default SequencesGridItem;
