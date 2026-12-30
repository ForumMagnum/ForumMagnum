import classNames from 'classnames';

export const PREVIEW_LINK_CLASSES = classNames(
  "after:relative after:-top-[9px] after:mr-0 after:ml-0.5 after:p-px after:leading-[0]",
  // The center of the link-circle is the page-background color, rather
  // than transparent, because :visited cannot change background
  // opacity. Technically, this means that if a link appears on a
  // non-default background, the center of the circle is the wrong
  // color. I'm able to detect this on even-numbered replies (which
  // have a gray background) if I use a magnifier/color-picker, but
  // can't detect it by eye, so this is probably fine.
  "after:rounded-[50%] after:border-[1.2px] after:border-link-color after:bg-default",
  // An inline box rather than an inline-block, because an inline-block
  // counts as a line-break opportunity, letting punctuation after the link
  // wrap onto the next line on its own.
  // lineHeight 0 prevents the box from extending the line below the surrounding text.
  "after:text-[0px]",
  // Visited styles can be applied for two reasons: based on the :visited
  // selector (which is applied by the browser based on local browser
  // history), or based on the .visited class (which is applied by link
  // components for logged-in users based on the read-status of the
  // destination, in the DB).
  //
  // `visited` is a string-classname rather than something that gets
  // prefixed, because some broadly-applied styles in `stylePiping` also use
  // it.
  //
  // Because of browser rules intended to prevent history-sniffing, the
  // attributes that can appear in this block, if it's applied via the
  // :visited selector rather than the .visited class, are highly
  // restricted. In particular, the `background` attribute can change
  // color, but it cannot change opacity.
  "visited:after:border-link-visited visited:after:bg-link-visited [&.visited]:after:border-link-visited [&.visited]:after:bg-link-visited",
);
