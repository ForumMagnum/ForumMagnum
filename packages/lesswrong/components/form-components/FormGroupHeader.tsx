import React from 'react';
import classNames from 'classnames';

const FormGroupHeaderInner = ({ toggle, collapsed, label }: {
  toggle: () => void
  collapsed: boolean
  label?: string
}) => {
  return <div className={classNames(
    "flex cursor-pointer justify-between px-4 pt-4 pb-2",
    !collapsed && "border-b border-grey-300",
  )} onClick={toggle}>
    <h3 className="mb-[5px] text-[1.25rem]">{label}</h3>
    <span className="form-section-heading-toggle">
      {collapsed ? (
        <IconRight height={16} width={16} />
      ) : (
        <IconDown height={16} width={16} />
      )}
    </span>
  </div>
};

export const FormGroupHeader = FormGroupHeaderInner;

export const IconRight = ({ width = 24, height = 24 }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={width}
    height={height}
    viewBox="0 0 24 24"
  >
    <polyline
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeMiterlimit="10"
      points="5.5,23.5 18.5,12 5.5,0.5"
      id="Outline_Icons"
    />
    <rect fill="none" width="24" height="24" id="Frames-24px" />
  </svg>
);

export const IconDown = ({ width = 24, height = 24 }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={width}
    height={height}
    viewBox="0 0 24 24"
  >
    <polyline
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeMiterlimit="10"
      points="0.501,5.5 12.001,18.5 23.501,5.5"
      id="Outline_Icons"
    />
    <rect fill="none" width="24" height="24" id="Frames-24px" />
  </svg>
);

