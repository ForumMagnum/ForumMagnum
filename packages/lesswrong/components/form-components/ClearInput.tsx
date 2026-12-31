import React from 'react';

export const ClearInput = ({ clearField }: { clearField: () => void }) => {
  return (
    <a
      className="ClearInput-formComponentClear [&_span]:relative [&_span]:top-5 [&_span]:p-2.5"
      title="Clear field"
      onClick={clearField}
    >
      <span>✕</span>
    </a>
  );
};
