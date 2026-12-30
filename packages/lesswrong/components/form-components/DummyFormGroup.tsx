import React, { useState } from 'react';
import classNames from 'classnames';
import { FormGroupHeader } from "./FormGroupHeader";

type DummyFormGroupProps = {
  label: string,
  startCollapsed: boolean,
  children: React.ReactNode;
}

/**
 * A component designed to mostly look and act like a default styled <FormGroup>
 * but for use outside a form.
 */
const DummyFormGroup = ({label, startCollapsed, children}: DummyFormGroupProps) => {
  const [collapsed, setCollapsed] = useState(startCollapsed)

  return (
    <div className="mb-2 border border-grey-300 bg-page-active-area-background">
      <FormGroupHeader toggle={() => setCollapsed(!collapsed)} label={label} collapsed={collapsed} />
      <div
        className={classNames("px-4 py-2", collapsed && "hidden")}
      >
        {children}
      </div>
    </div>
  );
};

export default DummyFormGroup;


