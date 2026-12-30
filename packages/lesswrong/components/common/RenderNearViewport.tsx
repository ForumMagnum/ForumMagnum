import React, { ReactNode } from "react";
import { usePreloadNearViewport } from "../hooks/usePreloadNearViewport";

const RenderNearViewport = ({fallback, children}: {
  fallback?: ReactNode,
  children: ReactNode,
}) => {
  const { ref, shouldPreload } = usePreloadNearViewport<HTMLDivElement>();
  return shouldPreload ? <>{children}</> : <div ref={ref}>{fallback}</div>;
};

export default RenderNearViewport;
