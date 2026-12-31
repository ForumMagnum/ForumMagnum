"use client";
import React, { useMemo, useState, useEffect } from 'react';
import type { ParsedQuery } from './queryLogParser';
import { formatBytes, formatDuration } from './queryLogParser';
import LWTooltip from '@/components/common/LWTooltip';

interface QueryBatch {
  batchId: number;
  queries: ParsedQuery[];
  startTimestamp: number;
  endTimestamp: number;
}

interface QueryOrBatch {
  type: 'query' | 'batch';
  query?: ParsedQuery;
  batch?: QueryBatch;
}

const BUTTON_CLASSES = "mr-2 cursor-pointer rounded-sm border-none bg-primary-main px-3 py-1.5 text-[12px] font-medium text-grey-0 hover:opacity-90";
const QUERY_BAR_LEFT_CLASSES = "flex items-center gap-1 overflow-hidden";
const TOOLTIP_INFO_CLASSES = "mb-1 flex w-[120px] justify-between text-[12px]";

interface QueryWaterfallChartProps {
  queries: ParsedQuery[];
  earliestTimestamp: number;
  latestTimestamp: number;
}

export const QueryWaterfallChart = ({
  queries,
  earliestTimestamp,
  latestTimestamp,
}: QueryWaterfallChartProps) => {
  const [expandedBatches, setExpandedBatches] = useState<Set<number>>(new Set());
  const [zoom, setZoom] = useState<number>(1);

  const totalDuration = latestTimestamp - earliestTimestamp;
  
  // Calculate width based on zoom level
  // At zoom=1, fit the entire timeline to ~1200px
  // At zoom=2, use 2x the space, etc.
  const baseWidth = 1600;
  const chartWidth = Math.max(800, baseWidth * zoom);

  // Detect batches of queries that were likely sent concurrently
  const queriesAndBatches = useMemo(() => {
    const BATCH_THRESHOLD_MS = 3;
    const MIN_BATCH_SIZE = 2;
    
    const items: QueryOrBatch[] = [];
    let currentBatch: ParsedQuery[] = [];
    let batchIdCounter = 0;
    
    const sortedQueries = [...queries].sort((a, b) => 
      (a.startTimestamp ?? 0) - (b.startTimestamp ?? 0)
    );
    
    for (let i = 0; i < sortedQueries.length; i++) {
      const query = sortedQueries[i];
      
      if (currentBatch.length === 0) {
        currentBatch.push(query);
      } else {
        const lastQuery = currentBatch[currentBatch.length - 1];
        const timeDiff = (query.startTimestamp ?? 0) - (lastQuery.startTimestamp ?? 0);
        
        if (timeDiff <= BATCH_THRESHOLD_MS) {
          currentBatch.push(query);
        } else {
          if (currentBatch.length >= MIN_BATCH_SIZE) {
            const batchStart = currentBatch[0].startTimestamp ?? 0;
            const batchEnd = Math.max(...currentBatch.map(q => q.finishedTimestamp));
            items.push({
              type: 'batch',
              batch: {
                batchId: batchIdCounter++,
                queries: currentBatch,
                startTimestamp: batchStart,
                endTimestamp: batchEnd,
              },
            });
          } else {
            currentBatch.forEach(q => items.push({ type: 'query', query: q }));
          }
          
          currentBatch = [query];
        }
      }
    }
    
    if (currentBatch.length >= MIN_BATCH_SIZE) {
      const batchStart = currentBatch[0].startTimestamp ?? 0;
      const batchEnd = Math.max(...currentBatch.map(q => q.finishedTimestamp));
      items.push({
        type: 'batch',
        batch: {
          batchId: batchIdCounter++,
          queries: currentBatch,
          startTimestamp: batchStart,
          endTimestamp: batchEnd,
        },
      });
    } else {
      currentBatch.forEach(q => items.push({ type: 'query', query: q }));
    }
    
    return items;
  }, [queries]);

  const timeMarkers = useMemo(() => {
    if (totalDuration === 0) return [];
    
    const markers: number[] = [];
    let interval = 100;
    
    if (totalDuration > 10000) interval = 1000;
    else if (totalDuration > 5000) interval = 500;
    else if (totalDuration > 2000) interval = 200;
    
    for (let t = 0; t <= totalDuration; t += interval) {
      markers.push(t);
    }
    
    return markers;
  }, [totalDuration]);

  const getQueryColor = (queryNumber: number): string => {
    const hue = (queryNumber * 137.508) % 360; // Golden angle for good distribution
    return `hsl(${hue}, 70%, 50%)`;
  };

  const formatRelativeTime = (timestamp: number, padding?: number): string => {
    const offsetMs = timestamp - earliestTimestamp;
    const offsetSeconds = offsetMs / 1000;
    return `${padding ? ' '.repeat(padding) : ''}${offsetSeconds.toFixed(3)} seconds`;
  };

  const toggleBatch = (batchId: number) => {
    setExpandedBatches(prev => {
      const next = new Set(prev);
      if (next.has(batchId)) {
        next.delete(batchId);
      } else {
        next.add(batchId);
      }
      return next;
    });
  };

  const expandAll = () => {
    const allBatchIds = queriesAndBatches
      .filter(item => item.type === 'batch' && item.batch)
      .map(item => item.batch!.batchId);
    setExpandedBatches(new Set(allBatchIds));
  };

  const collapseAll = () => {
    setExpandedBatches(new Set());
  };

  const zoomIn = () => setZoom(prev => Math.min(prev * 1.5, 20));
  const zoomOut = () => setZoom(prev => Math.max(prev / 1.5, 0.5));
  const resetZoom = () => setZoom(1);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        zoomIn();
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        zoomOut();
      } else if (e.key === '0') {
        e.preventDefault();
        resetZoom();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const getTooltipContent = (query: ParsedQuery) => (
    <div className="p-1">
      <div className="mb-2 text-[13px] font-semibold">
        Query #{query.queryNumber}
        {query.queryName && `: ${query.queryName}`}
      </div>
      {query.argumentCount !== null && (
        <div className={TOOLTIP_INFO_CLASSES}>
          <strong>Arguments:</strong> {query.argumentCount}
        </div>
      )}
      <div className={TOOLTIP_INFO_CLASSES}>
        <strong>Duration:</strong> {formatDuration(query.duration)}
      </div>
      <div className={TOOLTIP_INFO_CLASSES}>
        <strong>Start:</strong> {formatRelativeTime(query.startTimestamp ?? earliestTimestamp)}
      </div>
      <div className={TOOLTIP_INFO_CLASSES}>
        <strong>End:</strong> {formatRelativeTime(query.finishedTimestamp, 4)}
      </div>
      <div className="mt-2 max-h-[200px] overflow-y-auto rounded-[2px] p-2 font-[family-name:monospace] text-[11px]">
        {query.queryString}
      </div>
    </div>
  );

  const getBatchQueryNameSummary = (batch: QueryBatch): string => {
    const uniqueNames = new Set(
      batch.queries.map(q => q.queryName).filter((name): name is string => name !== null)
    );
    
    if (uniqueNames.size === 0) return '';
    if (uniqueNames.size === 1) return Array.from(uniqueNames)[0];
    if (uniqueNames.size === 2) return Array.from(uniqueNames).join(', ');
    return '~';
  };

  const getBatchTooltipContent = (batch: QueryBatch) => {
    const isExpanded = expandedBatches.has(batch.batchId);
    const queryNames = Array.from(new Set(
      batch.queries.map(q => q.queryName).filter((name): name is string => name !== null)
    ));
    
    return (
      <div className="p-1">
        <div className="mb-2 text-[13px] font-semibold">
          Batch of {batch.queries.length} queries
        </div>
        <div className={TOOLTIP_INFO_CLASSES}>
          <strong>Queries:</strong> #{batch.queries[0].queryNumber} - #{batch.queries[batch.queries.length - 1].queryNumber}
        </div>
        {queryNames.length > 0 && (
          <div className={TOOLTIP_INFO_CLASSES}>
            <strong>Query types:</strong> {queryNames.slice(0, 3).join(', ')}
            {queryNames.length > 3 && ` (+${queryNames.length - 3} more)`}
          </div>
        )}
        <div className={TOOLTIP_INFO_CLASSES}>
          <strong>Start:</strong> {formatRelativeTime(batch.startTimestamp)}
        </div>
        <div className={TOOLTIP_INFO_CLASSES}>
          <strong>End:</strong> {formatRelativeTime(batch.endTimestamp)}
        </div>
        <div className={TOOLTIP_INFO_CLASSES}>
          <strong>Duration:</strong> {formatDuration(batch.endTimestamp - batch.startTimestamp)}
        </div>
        <div className={TOOLTIP_INFO_CLASSES}>
          <strong>Total size:</strong> {formatBytes(batch.queries.reduce((sum, q) => sum + q.byteSize, 0))}
        </div>
        <div className={TOOLTIP_INFO_CLASSES}>
          <em>Click to {isExpanded ? 'collapse' : 'expand'}</em>
        </div>
      </div>
    );
  };

  const renderQueryBar = (query: ParsedQuery) => {
    const startOffset = (query.startTimestamp ?? 0) - earliestTimestamp;
    const leftPercent = (startOffset / totalDuration) * 100;
    const widthPercent = (query.duration / totalDuration) * 100;

    return (
      <div key={query.queryNumber} className="relative mb-1 h-[30px]">
        <div
          className="absolute h-6"
          style={{
            left: `${leftPercent}%`,
            width: `${widthPercent}%`,
          }}
        >
          <LWTooltip
            title={getTooltipContent(query)}
            placement="top"
            clickable
            inlineBlock={false}
            As="div"
          >
            <div
              className="flex h-full w-full cursor-pointer items-center justify-between overflow-hidden rounded-sm border border-grey-alpha/10 px-1 text-[11px] font-medium whitespace-nowrap text-grey-0 transition-all duration-200 hover:z-10 hover:scale-y-120 hover:shadow-[0_2px_8px_--alpha(var(--lw-color-grey-alpha)/15%)]"
              style={{
                backgroundColor: getQueryColor(query.queryNumber),
              }}
            >
              <div className={QUERY_BAR_LEFT_CLASSES}>
                <span className="shrink-0">#{query.queryNumber}</span>
                {query.queryName && (
                  <span className="truncate">{query.queryName}</span>
                )}
              </div>
              {query.argumentCount !== null && (
                <span className="shrink-0">
                  ({query.argumentCount})
                </span>
              )}
            </div>
          </LWTooltip>
        </div>
      </div>
    );
  };

  if (queries.length === 0) {
    return (
      <div className="bg-default p-5">
        <div className="p-10 text-center text-grey-600">
          No queries found in the log. Make sure the log contains "Running Postgres query" and "Finished query" lines.
        </div>
      </div>
    );
  }

  const batchCount = queriesAndBatches.filter(item => item.type === 'batch').length;
  const singleQueryCount = queriesAndBatches.filter(item => item.type === 'query').length;

  return (
    <div className="bg-default p-5">
      <div className="mb-5">
        <div className="mb-2.5 text-[24px] font-semibold">Query Waterfall Chart</div>
        <div className="text-[14px] text-grey-600">
          {queries.length} queries ({batchCount} batches, {singleQueryCount} individual) | 
          Total duration: {formatDuration(totalDuration)} | 
          Timespan: {earliestTimestamp} - {latestTimestamp} | 
          Zoom: {zoom.toFixed(1)}x (use +/- keys or buttons)
        </div>
        <div className="mt-2.5">
          {batchCount > 0 && (
            <>
              <button className={BUTTON_CLASSES} onClick={expandAll}>
                Expand All Batches
              </button>
              <button className={BUTTON_CLASSES} onClick={collapseAll}>
                Collapse All Batches
              </button>
              <span style={{ marginRight: 16 }} />
            </>
          )}
          <button className={BUTTON_CLASSES} onClick={zoomOut}>
            Zoom Out (−)
          </button>
          <button className={BUTTON_CLASSES} onClick={resetZoom}>
            Reset Zoom (0)
          </button>
          <button className={BUTTON_CLASSES} onClick={zoomIn}>
            Zoom In (+)
          </button>
        </div>
      </div>

      <div className="relative max-h-[80vh] overflow-auto rounded-[4px] border border-grey-300 bg-paper p-5">
        <div className="relative min-w-[800px] pt-[30px]" style={{ width: chartWidth }}>
          {/* Time markers header */}
          <div className="absolute inset-x-0 top-0 h-[30px] border-b border-grey-300">
            {timeMarkers.map((timeOffset) => {
              const position = (timeOffset / totalDuration) * 100;
              return (
                <div
                  key={timeOffset}
                  className="absolute inset-y-0 border-l border-grey-300 pl-1 text-[11px] text-grey-600"
                  style={{ left: `${position}%` }}
                >
                  {formatDuration(timeOffset)}
                </div>
              );
            })}
          </div>

          {queriesAndBatches.map((item, idx) => {
            if (item.type === 'query' && item.query) {
              return renderQueryBar(item.query);
            } else if (item.type === 'batch' && item.batch) {
              const batch = item.batch;
              const isExpanded = expandedBatches.has(batch.batchId);
              const startOffset = batch.startTimestamp - earliestTimestamp;
              const leftPercent = (startOffset / totalDuration) * 100;
              const widthPercent = ((batch.endTimestamp - batch.startTimestamp) / totalDuration) * 100;

              const batchQueryNameSummary = getBatchQueryNameSummary(batch);

              return (
                <div key={`batch-${batch.batchId}`} className="relative mb-1">
                  <div className="relative mb-1 h-[30px]">
                    <div
                      className="absolute h-6"
                      style={{
                        left: `${leftPercent}%`,
                        width: `${widthPercent}%`,
                      }}
                    >
                      <LWTooltip
                        title={getBatchTooltipContent(batch)}
                        placement="top"
                        clickable
                        inlineBlock={false}
                        As="div"
                      >
                        <div 
                          className="flex h-full w-full cursor-pointer items-center justify-between overflow-hidden rounded-sm border-2 border-grey-700 bg-grey-500 px-1 text-[11px] font-medium whitespace-nowrap text-grey-0 opacity-70 transition-all duration-200 hover:z-10 hover:scale-y-110 hover:opacity-90 hover:shadow-[0_2px_8px_--alpha(var(--lw-color-grey-alpha)/15%)]"
                          onClick={() => toggleBatch(batch.batchId)}
                        >
                          <div className={QUERY_BAR_LEFT_CLASSES}>
                            <span>{isExpanded ? '▼' : '▶'}</span>
                            <span>{batch.queries.length}×</span>
                            {batchQueryNameSummary && (
                              <span className="truncate">{batchQueryNameSummary}</span>
                            )}
                          </div>
                          <span className="shrink-0">
                            #{batch.queries[0].queryNumber}-{batch.queries[batch.queries.length - 1].queryNumber}
                          </span>
                        </div>
                      </LWTooltip>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mb-1">
                      {batch.queries.map(query => renderQueryBar(query))}
                    </div>
                  )}
                </div>
              );
            }
            return null;
          })}
        </div>
      </div>
    </div>
  );
};

export default QueryWaterfallChart;

