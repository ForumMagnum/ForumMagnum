import React from 'react';
import classNames from 'classnames';

export const SECTION_SELECTOR = '[data-moderation-sidebar-section="true"]';
export const SECTION_BODY_SELECTOR = '[data-moderation-sidebar-section-body="true"]';
export const FILLS_SPACE_SELECTOR = '[data-moderation-sidebar-fills-space="true"]';
export const SHARES_SPACE_SELECTOR = '[data-moderation-sidebar-shares-space="true"]';
export const SPACE_ATTRIBUTES = ['data-moderation-sidebar-fills-space', 'data-moderation-sidebar-shares-space'];

const ModerationSidebarSection = ({
  header,
  children,
  fillsAvailableSpace = false,
  sharesAvailableSpace = false,
  withDivider = true,
  hidden = false,
}: {
  header: React.ReactNode;
  children?: React.ReactNode;
  fillsAvailableSpace?: boolean;
  sharesAvailableSpace?: boolean;
  withDivider?: boolean;
  hidden?: boolean;
}) => {
  return (
    <div
      className={classNames(
        "box-border min-h-0 min-w-0 flex-col overflow-hidden bg-paper p-3",
        fillsAvailableSpace ? "flex-[1_1_0]" : "flex-initial",
        hidden ? "hidden" : "flex",
        withDivider && "border-b border-grey-alpha/20",
      )}
      data-moderation-sidebar-section="true"
      data-moderation-sidebar-fills-space={fillsAvailableSpace ? 'true' : undefined}
      data-moderation-sidebar-shares-space={sharesAvailableSpace ? 'true' : undefined}
    >
      <div className="shrink-0">{header}</div>
      <div
        // Only the body scrolls, so the header stays pinned to the top of the section
        className="flex min-h-0 flex-auto flex-col overflow-auto"
        data-moderation-sidebar-section-body="true"
      >
        {children}
      </div>
    </div>
  );
};

export default ModerationSidebarSection;
