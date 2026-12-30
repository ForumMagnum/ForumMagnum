import React from "react";
import SimpleDivider from "../widgets/SimpleDivider";

const DropdownDivider = ({className}: {
  className?: string,
}) => {
  return (
    <SimpleDivider className={className} />
  );
}

export default DropdownDivider;
