import React, { CSSProperties } from 'react';

const TableOfContentsDivider = ({ scaleStyling }: {
  scaleStyling?: CSSProperties
}) => {
  return <div className="TableOfContentsDivider-divider mr-auto mb-2 block w-20 border-b border-grey-alpha/10 pb-2" style={scaleStyling}/>
}

export default TableOfContentsDivider;


