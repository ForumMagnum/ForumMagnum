import React from 'react';
import type { ChangeMetrics } from '../../server/collections/revisions/collection';

const ChangeMetricsDisplay = ({changeMetrics, showCharacters, className}: {
  changeMetrics: ChangeMetrics,
  showCharacters?: boolean,
  className?: string,
}) => {
  const {added, removed} = changeMetrics;
  const characters = showCharacters ? " characters" : "";

  return <span className={className}>
    {(added>0 && removed>0)
      && <>(<span className="text-chars-added">+{added}</span>/<span className="text-chars-removed">-{removed}</span>{characters})</>}
    {(added>0 && removed===0)
      && <span className="text-chars-added">(+{added}{characters})</span>}
    {(added===0 && removed>0)
      && <span className="text-chars-removed">(-{removed}{characters})</span>}
  </span>
}

export default ChangeMetricsDisplay;


