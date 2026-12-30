"use client";
import React, { useState, useCallback } from 'react';
import { parseQueryLog } from './queryLogParser';
import QueryWaterfallChart from './QueryWaterfallChart';

const BUTTON_CLASSES = "cursor-pointer rounded-[4px] border-none bg-primary-main px-5 py-2.5 text-[14px] font-semibold text-grey-0 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

// This was mostly vibe-coded, along with the waterfall chart component
export const QueryLogVisualizer = () => {
  const [logContent, setLogContent] = useState('');
  const [parsedData, setParsedData] = useState<ReturnType<typeof parseQueryLog> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setLogContent(content);
      setError(null);
    };
    reader.onerror = () => {
      setError('Failed to read file');
    };
    reader.readAsText(file);
  }, []);

  const handleTextChange = useCallback((event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setLogContent(event.target.value);
    setError(null);
  }, []);

  const handleParse = useCallback(() => {
    if (!logContent.trim()) {
      setError('Please provide log content');
      return;
    }

    try {
      const result = parseQueryLog(logContent);
      if (result.queries.length === 0) {
        setError('No queries found in the log. Make sure it contains "Running Postgres query" and "Finished query" lines.');
      } else {
        setParsedData(result);
        setError(null);
      }
    } catch (err) {
      setError(`Failed to parse log: ${err instanceof Error ? err.message : String(err)}`);
      setParsedData(null);
    }
  }, [logContent]);

  const handleClear = useCallback(() => {
    setLogContent('');
    setParsedData(null);
    setError(null);
  }, []);

  return (
    <div className="mx-auto my-0 max-w-[1780px] p-5">
      <div className="mb-[30px]">
        <h1 className="mb-5 text-[28px] font-semibold">Query Log Waterfall Visualizer</h1>
        
        <div className="mb-5 rounded-[4px] bg-grey-100 p-4 text-[14px]">
          <strong>Instructions:</strong>
          <ul>
            <li>Upload a log file or paste log content below</li>
            <li>Log must contain "Running Postgres query #X:" and "Finished query #X" lines</li>
            <li>Route request logs (POST/GET) will be automatically ignored</li>
            <li>Click "Parse & Visualize" to generate the waterfall chart</li>
          </ul>
        </div>

        <div className="mb-5">
          <label>
            <strong>Upload Log File:</strong>
            <br />
            <input
              type="file"
              accept=".txt,.log"
              onChange={handleFileUpload}
            />
          </label>
        </div>

        <div className="mb-5">
          <label>
            <strong>Or Paste Log Content:</strong>
            <br />
            <textarea
              className="h-[200px] w-full resize-y rounded-[4px] border border-grey-400 p-3 font-[family-name:monospace] text-[12px]"
              value={logContent}
              onChange={handleTextChange}
              placeholder="Paste your query log here..."
            />
          </label>
        </div>

        <button
          className={BUTTON_CLASSES}
          onClick={handleParse}
          disabled={!logContent.trim()}
        >
          Parse & Visualize
        </button>
        {' '}
        <button
          className={BUTTON_CLASSES}
          onClick={handleClear}
        >
          Clear
        </button>

        {error && (
          <div className="mt-5 rounded-[4px] bg-error-light p-4 text-error-contrast-text">
            {error}
          </div>
        )}
      </div>

      {parsedData && (
        <QueryWaterfallChart
          queries={parsedData.queries}
          earliestTimestamp={parsedData.earliestTimestamp}
          latestTimestamp={parsedData.latestTimestamp}
        />
      )}
    </div>
  );
};

export default QueryLogVisualizer;

