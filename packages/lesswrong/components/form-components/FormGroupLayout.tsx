import React from 'react';
import classNames from 'classnames';
import { slugify } from '@/lib/utils/slugify';

export interface FormGroupLayoutProps {
  children: React.ReactNode;
  label?: string;
  heading: React.ReactNode;
  footer: React.ReactNode;
  collapsed: boolean;
  hasErrors: boolean;
  /** Whether to style this as an expandable group */
  groupStyling?: boolean;
  paddingStyling?: boolean;
  flexStyling?: boolean;
  flexAlignTopStyling?: boolean;
}

/**
 * Default component for the inside of a form group (the bit below the header, if using group styling). This
 * can be overriden by specifying a `layoutComponent` on the form group, or by setting the `formComponents` prop
 * on a form.
 */
const FormGroupLayout = ({children, label, heading, footer, collapsed, hasErrors, groupStyling, paddingStyling, flexStyling, flexAlignTopStyling}: FormGroupLayoutProps) => {
  return (
    <div
      className={classNames(
        { ["px-4"]: paddingStyling, ["mb-2 border border-grey-300 bg-page-active-area-background font-sans"]: groupStyling },
        `form-section-${slugify(label || "")}`
      )}
    >
      {heading}
      <div
        className={classNames(
          collapsed && !hasErrors && !flexStyling && !flexAlignTopStyling && "hidden",
          groupStyling && "px-4 py-2",
          flexStyling && "flex flex-wrap",
          flexStyling && !flexAlignTopStyling && "items-center",
          flexAlignTopStyling && "flex flex-wrap items-baseline",
        )}
      >
        {children}
      </div>
      {footer}
    </div>
  );
};

export default FormGroupLayout;


