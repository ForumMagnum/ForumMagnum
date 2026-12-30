import type TurndownService from 'turndown';
import clamp from 'lodash/clamp';
import max from 'lodash/max';

// Columns are written out in full, so the size of the markdown depends on this
const MAX_COLSPAN = 100;

function tableCellToMarkdown(content: string, cell: HTMLElement): string {
  const text = content.trim().replace(/\s+/g, ' ').replace(/\|/g, '\\|').padEnd(3);
  const colspan = clamp(Number.parseInt(cell.getAttribute('colspan') ?? '', 10) || 1, 1, MAX_COLSPAN);
  return ` ${text} |${'   |'.repeat(colspan - 1)}`;
}

function countColumns(row: string): number {
  const unescapedPipes = row.match(/(?<!\\)\|/g) ?? [];
  return unescapedPipes.length - 1;
}

/**
 * Markdown tables have exactly one header row, which has to have as many
 * columns as the separator below it.
 */
function tableToMarkdown(content: string): string {
  const [header, ...body] = content.split('\n').filter((line) => line.trim());
  if (!header) return '';
  const headerColumns = countColumns(header);
  const columns = max([headerColumns, ...body.map(countColumns)]) ?? headerColumns;
  const paddedHeader = header + '   |'.repeat(columns - headerColumns);
  const separator = `|${' --- |'.repeat(columns)}`;
  return `\n\n${[paddedHeader, separator, ...body].join('\n')}\n\n`;
}

export function turndownTableRules(turndownService: TurndownService): void {
  turndownService.addRule('table-cell', {
    filter: ['th', 'td'],
    replacement: tableCellToMarkdown,
  });
  turndownService.addRule('table-row', {
    filter: 'tr',
    replacement: (content) => `\n|${content}\n`,
  });
  turndownService.addRule('table', {
    filter: 'table',
    replacement: tableToMarkdown,
  });
  turndownService.remove('caption');
}
