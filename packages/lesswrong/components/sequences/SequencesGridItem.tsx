import React, { useState } from 'react';
import classNames from 'classnames';
import { getCollectionOrSequenceUrl } from '../../lib/collections/sequences/helpers';
import DeferRender from '../common/DeferRender';
import CloudinaryImage from "../common/CloudinaryImage";
import UsersName from "../users/UsersName";
import LinkCard from "../common/LinkCard";
import LWPopper from "../common/LWPopper";
import { useHover } from "../common/withHover";
import SequencesSummary from "./SequencesSummary";
import { safeForDarkMode } from '@/components/hooks/defineStyles';

/** The image a sequence's card shows when it has no card image of its own. */
export const DEFAULT_SEQUENCE_CARD_IMAGE_ID = "sequences/vnyzzznenju0hzdv6pqb.jpg";

const SequenceTitleAndAuthor = ({sequence, showAuthor, clampTitle}: {
  sequence: SequencesPageFragment,
  showAuthor: boolean,
  clampTitle: boolean,
}) => {
  return <>
    <div className={classNames(
      "mb-0 overflow-hidden pt-0.5 text-[16px] leading-none type-small-caps hover:text-inherit hover:no-underline",
      clampTitle && "[display:-webkit-box] max-h-[34px] text-ellipsis [-webkit-box-orient:vertical] [-webkit-line-clamp:2]",
    )}>
      {sequence.draft && <span className={classNames("uppercase", safeForDarkMode("text-[rgba(100,169,105,0.9)]"))}>[Draft] </span>}
      {sequence.title}
    </div>
    {showAuthor && sequence.user &&
      <div className="text-dim">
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
  const { hover, eventHandlers } = useHover({
    eventProps: { pageElementContext: "tooltipHovered" },
  });
  const [imageElement, setImageElement] = useState<HTMLDivElement|null>(null);

  const imageId = sequence.gridImageId || DEFAULT_SEQUENCE_CARD_IMAGE_ID;

  const contents = <>
    <div className="block h-[95px] bg-grey-200 max-[715px]:h-[124px]! [&_img]:h-[95px] [&_img]:w-full max-[715px]:[&_img]:h-[124px]! max-[715px]:[&_img]:w-[335px]! max-[400px]:[&_img]:w-full!" ref={setImageElement}>
      {image ?? <DeferRender ssr={false}>
        <CloudinaryImage
          publicId={imageId}
          height={124}
          width={315}
        />
      </DeferRender>}
    </div>
    <div className={classNames(
      "flex grow flex-col justify-center bg-panel-default pt-2.5 pr-2 pl-3",
      showAuthor ? "pb-[5px]" : "pb-2",
    )}>
      <SequenceTitleAndAuthor sequence={sequence} showAuthor={showAuthor} clampTitle />
    </div>
  </>;

  return <div className="flex flex-col pb-0 type-post shadow-default hover:text-normal hover:shadow-more-focused max-[715px]:w-[335px]! max-[400px]:w-full!">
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
            <div
              // The hover summary opens at the bottom left corner of the image, as
              // wide as the card, and is shifted so that its header, which repeats
              // the title and author, lies exactly over the card's own: the same
              // elements, at the same position and wrapping at the same width.
              className="@container relative -top-1.5 -left-1"
            >
              <SequencesSummary
                sequence={sequence}
                header={<div className="w-[calc(100cqw_-_20px)] type-post text-normal">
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
