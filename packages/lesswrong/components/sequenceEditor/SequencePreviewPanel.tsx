import React from "react";
import { makeCloudinaryImageUrl } from "../common/cloudinaryHelpers";
import ImageUpload2 from "../form-components/ImageUpload2";
import SequencesGridItem, { DEFAULT_SEQUENCE_CARD_IMAGE_ID } from "../sequences/SequencesGridItem";
import { useSequenceEditor } from "./SequenceEditorContext";

const DEFAULT_CARD_IMAGE_URL = makeCloudinaryImageUrl(DEFAULT_SEQUENCE_CARD_IMAGE_ID, { c: "fill", dpr: "auto", q: "auto", f: "auto" });

/**
 * Shown at the bottom of the sequence page in edit mode: the sequence's
 * Library card (SequencesGridItem), where the author sets its card image.
 * This follows the post editor's Social Preview card. With no card image, it
 * shows the card's default image, as the Library does.
 */
const SequencePreviewPanel = () => {
  const { sequence, updateSequence } = useSequenceEditor();

  return <section
    // The bottom margin leaves room for the fixed bottom bar
    className="mt-12 mb-24 border-t border-grey-alpha/10 pt-6"
  >
    <div className="text-[15px] font-semibold text-grey-alpha/80">How this sequence appears elsewhere</div>
    <div className="mt-1 mb-4 max-w-[520px] text-[13px] text-grey-alpha/55">
      This card is shown in the Library, on your profile, and in "continue reading" on posts.
      Its image is also used when the sequence is shared on social media.
    </div>
    <div className="w-[315px] max-w-full">
      <SequencesGridItem
        sequence={sequence}
        showAuthor
        linked={false}
        image={<ImageUpload2
          name="gridImageId"
          value={sequence.gridImageId}
          updateValue={(gridImageId: string) => updateSequence({ gridImageId })}
          clearField={() => updateSequence({ gridImageId: null })}
          label="Add card image"
          placeholderUrl={DEFAULT_CARD_IMAGE_URL}
          fillContainer
        />}
      />
    </div>
  </section>;
};

export default SequencePreviewPanel;
