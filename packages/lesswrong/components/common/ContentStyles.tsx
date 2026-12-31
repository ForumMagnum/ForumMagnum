import React, { CSSProperties } from 'react';
import classNames from 'classnames';
import { useStyles } from '../hooks/useStyles';
import { commentContentStyles, contentStylesClassnames, type ContentStyleType, styles } from './ContentStylesValues';

// Styling wrapper for user-provided content. This includes descendent
// selectors for all the various things that might show up in a
// post/comment/tag, like headings, editor plugins, spoiler blocks, etc.
//
// This component is replacing a previous way of managing those styles, which
// was for many components to all import the JSS for posts/comments/etc from
// `stylePiping.ts` and object-spread them into their own classes. This caused
// a lot of stylesheet bloat.
//
// This component (or rather, its predecessor) has sometimes been used for
// things that have nothing to do with the content type, other than wanting
// to copy the font used by posts/comments. This should be harmless. Sometimes
// the content type is wrong, generally in a way where the main font matches
// but there are some subtle differences, eg answer vs post or post vs tag.
// In these cases it's worth fixing.
//
// The commentExceptPointerEvents type comes from the fact that there's a
// crazy hack in the comment styles which sets pointer-events to 'none',
// then puts it back with an "& *" selector, which breaks all kinds of stuff,
// so some things want to inherit all of the comment styles *except* for that.
// (This hack exists to support spoiler blocks and we should probably clean it
// up.)
const ContentStyles = ({contentType, className, style, children}: {
  contentType: ContentStyleType,
  className?: string,
  style?: CSSProperties,
  children: React.ReactNode,
}) => {
  const contentClassName = useContentStylesClassName(contentType);

  return <div style={style} className={classNames(className, contentClassName)}>
    {children}
  </div>;
}

// For when the content styles need to go on an element that something else
// renders, such as ContentItemBody. Otherwise, use the ContentStyles component.
export function useContentStylesClassName(contentType: ContentStyleType): string {
  const classes = useStyles(styles);
  const commentClasses = useStyles(commentContentStyles);
  return contentStylesClassnames(classes, commentClasses, contentType);
}

// Only the part of the styles that's specific to comments, without the styles
// for all of the things that can be embedded in a post. For things that are
// styled like a comment, but don't contain a whole one.
export function useCommentBodyClassName(): string {
  return useStyles(commentContentStyles).commentBody;
}

export default ContentStyles;
