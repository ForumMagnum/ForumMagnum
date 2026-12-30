import React from 'react';

const MigrationsDashboardRow = ({migration: {name, dateWritten, runs, lastRun}}: {
  migration: any,
}) => {
  const [expanded, setExpanded] = React.useState(false);
  
  let status;
  if (runs.length === 0) {
    status = "Not run";
  } else if (runs.some((run: any): boolean=>run.succeeded)) {
    status = "Succeeded";
  } else if (runs.some((run: any): boolean=>!run.finished)) {
    status = "In Progress";
  } else {
    status = "Failed";
  }
  
  const toggleExpanded = React.useCallback(
    (_ev: React.MouseEvent) => setExpanded(!expanded),
    [expanded, setExpanded]
  );
  
  return <div className="text-[16px] leading-[1.3]">
    <div className="flex cursor-pointer" onClick={toggleExpanded}>
      <span className="mr-2.5 grow">{name}</span>
      <span className="mr-2.5 min-w-[100px]">{dateWritten}</span>
      <span className="mr-2.5 min-w-[100px]">{status}</span>
      <span className="min-w-[140px]">{lastRun}</span>
    </div>
    {expanded && <ul>
      {runs.map((run: AnyBecauseTodo) => <li key={run.started}>
        Started {run.started}
        {run.finished && <>, finished {run.finished}</>}
        {run.failed && <>, FAILED</>}
      </li>)}
    </ul>}
  </div>
}

export default MigrationsDashboardRow;
