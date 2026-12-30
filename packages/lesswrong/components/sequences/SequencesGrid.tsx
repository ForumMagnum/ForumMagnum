import React from 'react';
import SequencesGridItem from "./SequencesGridItem";

// Shared with SequencesGridWrapper
export const SEQUENCES_GRID_CONTENT_CLASSES = "grid grid-cols-3 gap-2.5 max-[715px]:mx-auto max-[715px]:my-0 max-[715px]:max-w-max max-[715px]:grid-cols-[1fr] [&_a]:hover:text-normal [&_a]:hover:no-underline [&_a]:active:text-normal [&_a]:active:no-underline";

const SequencesGrid = ({sequences, showAuthor }: {
  sequences: Array<SequencesPageFragment>,
  showAuthor?: boolean,
}) => {
  return <div className="mb-2.5">
    <div className={SEQUENCES_GRID_CONTENT_CLASSES}>
      {sequences.map(sequence => {
        return (
          <SequencesGridItem
            sequence={sequence}
            key={sequence._id}
            showAuthor={showAuthor}
          />
        );
      })}
    </div>
  </div>
}

export default SequencesGrid;


