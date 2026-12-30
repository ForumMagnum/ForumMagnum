import React from 'react';
import classNames from 'classnames';

export const PastWarnings = ({petrovDayActions, side, general}: {
  petrovDayActions: PetrovDayActionInfo[],
  side: 'east' | 'west',
  general?: boolean
}) => {
  const reports = side === 'east' ? petrovDayActions.filter(action => action.actionType === 'eastPetrovAllClear' || action.actionType === 'eastPetrovNukesIncoming') : petrovDayActions.filter(action => action.actionType === 'westPetrovAllClear' || action.actionType === 'westPetrovNukesIncoming')
  
  return <div className="mt-4 border-t border-[light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))] pt-4 text-center">
    {reports.map(({_id, actionType, createdAt}) => <div key={_id} className={classNames(
      "mt-2 [&_em]:ml-2 [&_em]:text-[0.8rem] [&_em]:text-grey-500",
      general && actionType.includes("NukesIncoming") ? "text-[3rem] text-error-main" : "text-[1rem] text-grey-600",
    )}>
      {actionType.includes('AllClear') ? 'All Clear' : 'Nukes Incoming'} <span className={
        general && actionType.includes("NukesIncoming") ? "ml-0 block text-[1.2rem] text-error-main" : "ml-2 text-[0.8rem] text-grey-500"
      }>{new Date(createdAt).toLocaleTimeString()}</span>
    </div>)}
    {reports.length === 0 && <em>No reports yet</em>}
  </div>;
}

export default PastWarnings


