import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { getPangramWindowDescription, scoreToColour, type PangramWindow } from './helpers';

const styles = defineStyles('PangramAnnotatedText', () => ({
  root: {
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
  },
}));

// Pangram 4 collapses blank lines into single newlines, so without this
// paragraphs would run together.
function separateParagraphs(text: string): string {
  return text.replace(/\n(?:[^\S\n]*\n)*/g, '\n\n');
}

/**
 * Shows the text that Pangram analyzed, with every window highlighted. Pangram's
 * windows are contiguous and cover all of the text, so this is just the windows'
 * own text, and doesn't have to locate them in the document. (Don't slice by
 * startIndex/endIndex instead: they count code points, not UTF-16 code units, so
 * they're off after an emoji.)
 */
const PangramAnnotatedText = ({ windows }: {
  windows: PangramWindow[];
}) => {
  const classes = useStyles(styles);
  return <div className={classes.root}>
    {windows.map((window, i) => <span
      key={i}
      style={{ backgroundColor: scoreToColour(window.score) }}
      title={getPangramWindowDescription(window)}
    >
      {separateParagraphs(window.text)}
    </span>)}
  </div>;
};

export default PangramAnnotatedText;
