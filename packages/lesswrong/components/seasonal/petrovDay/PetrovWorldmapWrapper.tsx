import React from 'react';
import { WrappedReactMapGL } from '@/components/community/WrappedReactMapGL';

export const PetrovWorldmapWrapper = ({children}: {
  children: React.ReactNode
}) => {
  return <div className="relative z-petrov-day-button h-[520px] type-comment">
      <WrappedReactMapGL
        zoom={2}
        width="100%"
        height="100%"
      />
      <div className="absolute top-0 left-0 flex h-[520px] w-full items-center justify-center bg-panel-darken40">
        <div className="flex flex-col items-center rounded-[5px] bg-grey-100 px-6 py-4 shadow-[0_0_10px_var(--lw-color-grey-800)]">
          {children}
        </div>
      </div>
  </div>;
}

export default PetrovWorldmapWrapper;


