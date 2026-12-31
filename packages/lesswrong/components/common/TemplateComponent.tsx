// TODO: run `npm run generate` after creating component
import React from 'react';
import { useTracking } from '@/lib/analyticsEvents';

const TemplateComponent = () => {
  const { captureEvent } = useTracking(); // use this for non-link buttons (eventTypes should be pastTenseVerbs, e.g linkClicked)

  return (
    // <AnalyticsContext 
    // // choose one of: pageContext|pageSectionContext|pageSubSectionContext|pageElementContext|pageElementSubContext=""
    // >
      <div>
      </div>
    // </AnalyticsContext>
  )
}

export default TemplateComponent;
