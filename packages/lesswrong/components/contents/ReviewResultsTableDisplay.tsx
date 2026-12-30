'use client';

import React, { type JSX } from 'react';
import { Link } from '@/lib/reactRouterWrapper';
import HoverPreviewLink from '../linkPreview/HoverPreviewLink';

export interface ReviewResultsEntry {
  rank: number;
  title: string;
  postUrl: string;
  authorName: string;
  coauthorNames?: string[];
  votes: number[];
}

const POST_TITLE_CLASSES = "mr-1 leading-[2rem] font-medium text-grey-alpha/87";

function getDotStyle(vote: number): React.CSSProperties {
  const size = Math.max(Math.abs(vote) * 1.5, 3);
  const color = vote > 0 ? '#5f9b65' : '#bf360c';
  return { width: size, height: size, background: color };
}

interface ReviewResultsTableDisplayProps {
  results: ReviewResultsEntry[];
  context: 'editor' | 'content-item-body';
}

export function ReviewResultsTableDisplay({
  results,
  context,
}: ReviewResultsTableDisplayProps): JSX.Element {
  return (
    <div className="overflow-x-auto px-0 py-2">
      <table className="w-full table-fixed border-collapse border-none!">
        <tbody>
          {results.map((entry) => (
            <tr key={entry.rank} className="border-b border-grey-alpha/20">
              <td className="w-10 border-none! px-2 py-1 text-center align-middle font-[family-name:sans-serif] text-[12px] whitespace-pre text-grey-500">{entry.rank + 1}</td>
              <td className="border-none! px-2 py-1 align-middle">
                <div className="overflow-hidden text-ellipsis text-grey-alpha/50">
                  {context === 'editor' ? (
                    <Link to={entry.postUrl} className={POST_TITLE_CLASSES}>{entry.title}</Link>
                  ) : (
                    <HoverPreviewLink href={entry.postUrl} id={entry.rank.toString()} className={POST_TITLE_CLASSES}>
                      {entry.title}
                    </HoverPreviewLink>
                  )}
                  <span className="text-[14px] leading-[1rem] whitespace-nowrap text-grey-alpha/50">
                    {entry.coauthorNames && entry.coauthorNames.length > 0
                      ? `${entry.authorName}, ${entry.coauthorNames.join(', ')}`
                      : entry.authorName}
                  </span>
                </div>
              </td>
              <td className="w-1/2 border-none! px-2 py-1 align-middle max-md:w-[35%]">
                <div className="ml-auto flex flex-wrap items-center justify-end py-2">
                  {entry.votes.map((vote, i) => (
                    <span
                      key={i}
                      className="mr-0.5 mb-0.5 inline-block rounded-[50%]"
                      title={String(vote)}
                      style={getDotStyle(vote)}
                    />
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
