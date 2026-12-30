import React, { useRef } from "react";
import Transition from "react-transition-group/Transition";
import SectionTitle, { SectionTitleProps } from "./SectionTitle";
import { AnalyticsContext } from "../../lib/analyticsEvents";
import { Link } from "../../lib/reactRouterWrapper";
import classNames from "classnames";
import SingleColumnSection from "./SingleColumnSection";
import LWTooltip from "./LWTooltip";
import ForumIcon from "./ForumIcon";

type ExpandableSectionProps = Exclude<SectionTitleProps, "children"> & {
  pageSectionContext: string,
  expanded: boolean,
  toggleExpanded: () => void,
  afterTitleText?: string,
  afterTitleTo?: string,
  afterTitle?: React.ReactNode,
  children: React.ReactNode,
}

const ExpandableSection = ({
  pageSectionContext,
  expanded,
  toggleExpanded,
  title,
  afterTitleText = "View more",
  afterTitleTo,
  afterTitle,
  children,
  ...sectionTitleProps
}: ExpandableSectionProps) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const expandLabel = expanded ? "Collapse" : "Expand";

  return (
    <AnalyticsContext pageSectionContext={pageSectionContext}>
      <SingleColumnSection>
        <SectionTitle
          {...sectionTitleProps}
          title={
            <div className="flex gap-x-2.5 text-grey-1000">
              {title}
              <LWTooltip
                title={expandLabel}
                hideOnTouchScreens
                // The tooltip wrapper is as tall as the title's line, which is what lets the
                // button align with the text. Only the button should respond to the mouse.
                className="pointer-events-none"
              >
                <button
                  type="button"
                  aria-label={expandLabel}
                  aria-expanded={expanded}
                  onClick={toggleExpanded}
                  className="pointer-events-auto -m-1.5 inline-flex cursor-pointer border-none bg-transparent p-1.5 align-middle text-inherit hover:text-grey-800"
                >
                  <ForumIcon
                    icon="ThickChevronRight"
                    className={classNames(
                      "transition-transform duration-200 ease-in-out [--icon-size:16px] motion-reduce:transition-none",
                      expanded ? "rotate-90" : "-translate-y-px",
                    )}
                  />
                </button>
              </LWTooltip>
            </div>
          }
        >
          {expanded && (afterTitle || afterTitleTo) &&
            <div className="flex items-center gap-3.5 text-[14px] font-semibold text-grey-600 max-[351px]:hidden [&_a]:hover:text-grey-1000 [&_a]:hover:opacity-100">
              {afterTitle}
              {afterTitleTo &&
                <Link to={afterTitleTo}>
                  {afterTitleText}
                </Link>
              }
            </div>
          }
        </SectionTitle>
        <Transition
          nodeRef={contentRef}
          in={expanded}
          timeout={200}
          mountOnEnter
          unmountOnExit
          onEnter={() => {
            // Establish the collapsed layout before transitioning newly mounted content.
            contentRef.current?.getBoundingClientRect();
          }}
        >
          {state => <div
            ref={contentRef}
            className={classNames(
              "grid transition-[grid-template-rows] duration-200 ease-in-out motion-reduce:transition-none",
              (state === 'entering' || state === 'entered') ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
            )}
            inert={!expanded}
          >
            <div className="min-h-0 overflow-hidden">{children}</div>
          </div>}
        </Transition>
      </SingleColumnSection>
    </AnalyticsContext>
  );
}

export default ExpandableSection;
