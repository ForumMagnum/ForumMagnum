import React, { memo } from 'react';
import classNames from 'classnames';
import TableOfContentsDivider from "./TableOfContentsDivider";

const TableOfContentsRow = ({
  indentLevel=0, highlighted=false, href, onClick, children, title, divider, dense, scale, fullHeight, commentToC
}: {
  indentLevel?: number,
  highlighted?: boolean,
  href: string,
  onClick?: (ev: any) => void,
  children?: React.ReactNode,
  title?: boolean,
  divider?: boolean,
  dense?: boolean,
  /** Used to dynamically set `flex` ratios for the full-height ToC */
  scale?: number,
  fullHeight?: boolean,
  commentToC?: boolean
}) => {
  const fullHeightTitle = !!(title && fullHeight);

  const scaleStyling = scale !== undefined ? { flex: scale } : undefined;

  if (divider) {
    return <TableOfContentsDivider scaleStyling={scaleStyling} />
  }
  
  const levelToClassName = (level: number) => {
    switch(level) {
      case 0: return "mr-2 mb-2 max-w-full";
      case 1: return "pl-0";
      case 2: return "pl-3 text-[1.1rem]";
      case 3: return "pl-6 text-[1.1rem] text-grey-700";
      default: return "pl-9 text-[1.1rem] text-grey-700";
    }
  }

  return <div
    className={classNames(
      "relative flex flex-col-reverse type-body2 type-content-numerals",
      levelToClassName(indentLevel),
      fullHeightTitle && "h-full max-h-[200px] transition-[opacity,height,max-height,margin-top] duration-400 ease-in-out",
    )}
    style={scaleStyling}
  >
    <a href={href} onClick={onClick} className={classNames(
      "block py-1.5 leading-[1em] hover:opacity-100",
      highlighted ? "text-grey-1000" : "text-grey-600 hover:text-normal",
      indentLevel === 0 && "whitespace-normal",
      // Makes sure that the start of the ToC is in line with the start of the text
      title && "TableOfContentsRow-title border-b border-grey-alpha/10 pt-[3px] pb-3",
      dense && "pt-0! pb-1! text-[12px]",
    )}>
      {children}
    </a>
  </div>
}

export default memo(TableOfContentsRow);


