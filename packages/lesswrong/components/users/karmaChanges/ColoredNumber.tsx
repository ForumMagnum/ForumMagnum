import React from 'react';

// Given a number, return a span of it as a string, with a plus sign if it's
// positive, and green, red, or black coloring for positive, negative, and
// zero, respectively.

export const ColoredNumber = ({ n }: {
  n: number;
}) => {
  if (n > 0) {
    return <span className="ColoredNumber-gainedPoints text-primary-main">{`+${n}`}</span>;
  } else if (n === 0) {
    return <span>{n}</span>;
  } else {
    return <span>{n}</span>;
  }
};
