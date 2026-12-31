import React from 'react';

const RevisionComparisonNotice = ({before, after}: {
  before: string,
  after: string,
}) => {
  return <p>You are comparing revision {before} to revision {after}.</p>
}

export default RevisionComparisonNotice


