import React from 'react';
import ConceptItem from "./ConceptItem";

interface WikiTagNode extends ConceptItemFragment {
  parentTagId: string | null;
  baseScore: number;
  children: WikiTagNode[];
}

interface WikiTagNestedListProps {
  pages: WikiTagNode[];
  nestingLevel?: number;
  maxInitialShow?: number;
  totalChildrenCount?: number;
  showArbitalIcons?: boolean;
}

const WikiTagNestedList = ({
  pages,
  nestingLevel = 0,
  maxInitialShow = 40,
  totalChildrenCount,
  showArbitalIcons = false,
}: WikiTagNestedListProps) => {
  return (
    <div className="flex w-full flex-col">
      {pages.slice(0, maxInitialShow).map(page => (
        <ConceptItem 
          key={page._id} 
          wikitag={page} 
          // TODO: this will be broken but who knows if we're even keeping this component
          isTitleItem={nestingLevel === 0}
          showArbitalIcon={showArbitalIcons}
        />
      ))}
      {pages.length > maxInitialShow && (
        <div className="mt-0.5 mb-2 ml-4 w-full text-[12px] font-normal text-always-light-grey">
          {`Show more (${(totalChildrenCount ?? pages.length) - maxInitialShow} nested pages)`}
        </div>
      )}
    </div>
  );
}

export default WikiTagNestedList;
