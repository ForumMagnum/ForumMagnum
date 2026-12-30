import React from 'react';
import { useForumType } from '@/components/hooks/useForumType';
import classNames from 'classnames';

const BUTTON_CLASSES = "cursor-pointer border-none bg-transparent p-0 text-lw-tertiary-main hover:opacity-50 disabled:cursor-default disabled:text-grey-400 disabled:opacity-100 dark:text-grey-1000";

export interface PrevNextNavigationProps {
  onPrevious?: () => void,
  onNext?: () => void,
  onNextHoverChange?: (hovered: boolean) => void,
  pageIndex?: number,
  canGoNext?: boolean,
  className?: string,
}

const PrevNextNavigation = ({ onPrevious, onNext, onNextHoverChange, pageIndex = 0, canGoNext = true, className }: PrevNextNavigationProps) => {
  const { isAF } = useForumType();
  const onFirstPage = pageIndex === 0;
  return <div className={classNames(
    "flex min-h-5 grow items-center gap-5",
    // Opt out of the bullet that SectionFooter puts after each of its children
    "after:mx-0! after:content-['']!",
    className,
  )}>
    <button type="button" className={classNames(BUTTON_CLASSES, "type-body2", isAF ? "font-medium" : "font-normal")} onClick={onPrevious} disabled={onFirstPage}>
      Prev
    </button>
    <span className={classNames(
      "min-w-[2ch] text-center type-body2 tabular-nums",
      onFirstPage ? "cursor-default text-grey-400" : "text-grey-600",
    )}>
      {onFirstPage ? "•" : pageIndex + 1}
    </span>
    <button
      type="button"
      className={classNames(BUTTON_CLASSES, "type-body2", isAF ? "font-medium" : "font-normal")}
      onClick={onNext}
      onPointerEnter={() => onNextHoverChange?.(true)}
      onPointerLeave={() => onNextHoverChange?.(false)}
      disabled={!canGoNext}
    >
      Next
    </button>
  </div>;
};

export default PrevNextNavigation;
