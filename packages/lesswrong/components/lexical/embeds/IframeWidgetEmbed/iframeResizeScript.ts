import { globalExternalStylesheets } from '@/themes/globalStyles/externalStyles';

/**
 * Markup injected into iframe widget srcdoc at render time. It is NOT stored
 * in user content — it's injected by IframeWidgetFrame.
 *
 * The stylesheet gives every widget the site's fonts and colors as CSS
 * variables, and gives widgets written against API version 2 or later some
 * defaults on the root element. It is in a cascade layer so that any style
 * the widget sets itself wins, even though the injected markup comes last.
 *
 * The script:
 *  - Uses ResizeObserver + postMessage to communicate content height to the
 *    parent.
 *  - Scales the widget's content down when it is wider than the frame, so
 *    that the frame never scrolls sideways.
 *  - Asks the parent to leave theater mode when Escape is pressed, since the
 *    parent can't see key presses while the widget has focus.
 *  - Sets the color scheme that the parent sends as the `color-scheme` of the
 *    widget's root element.
 *  - Makes links to other pages open in a new tab, rather than replacing the
 *    widget or (for target="_top") being blocked by the sandbox, and makes
 *    fragment links scroll to their destination.
 */

const ROOT_DEFAULTS_MIN_API_VERSION = 2;
const MAX_TEXT_ELEMENTS_MEASURED = 4000;

export const IFRAME_WIDGET_FIT_MESSAGE_TYPE = 'iframe-widget-fit';

/**
 * How a widget's content fits its frame, reported by the injected script when
 * asked to (see `reportFit`). Used by the editor to warn about small text.
 */
export interface IframeWidgetFit {
  frameWidth: number,
  /** The factor the content was scaled by to fit the frame's width; 1 if it wasn't. */
  scale: number,
  /** The size, as displayed, of the widget's smallest text, or null if it has none. */
  minTextSize: number | null,
}

export interface IframeWidgetRuntimeOptions {
  apiVersion: number,
  cssVariables: Record<string, string>,
  reportFit: boolean,
}

function getIframeWidgetStylesheet({ apiVersion, cssVariables }: IframeWidgetRuntimeOptions): string {
  const variableDeclarations = Object.entries(cssVariables)
    .map(([name, value]) => `${name}: ${value};`)
    .join(' ');
  const rootDefaults = apiVersion >= ROOT_DEFAULTS_MIN_API_VERSION
    ? ':root { font-family: var(--lw-font-serif); accent-color: var(--lw-primary-color); } body { margin: 0; }'
    : '';
  const fontStylesheetLinks = globalExternalStylesheets
    .map((url) => `<link rel="stylesheet" href="${url}">`)
    .join('');
  return `${fontStylesheetLinks}<style>@layer lw-widget-defaults { :root { ${variableDeclarations} } ${rootDefaults} }</style>`;
}

const getIframeWidgetScript = (reportFit: boolean) => `<script>
(function() {
  var REPORT_FIT = ${reportFit};
  // Scales the body down if its content is wider than the frame, and returns
  // the scale. Measured unscaled each time, so that the content returns to
  // full size when the frame gets wider again.
  function fitToFrameWidth(root, body, bodyStyle) {
    var frameWidth = window.innerWidth;
    var contentWidth = Math.max(
      root.scrollWidth,
      body.scrollWidth + (parseFloat(bodyStyle.marginLeft) || 0) + (parseFloat(bodyStyle.marginRight) || 0)
    );
    if (contentWidth <= frameWidth + 1) {
      return 1;
    }
    var scale = frameWidth / contentWidth;
    body.style.zoom = String(scale);
    // Layout rounds some widths (table columns, for one) up to whole pixels
    // after scaling, which can leave the content a few pixels too wide.
    var scaledWidth = root.scrollWidth;
    if (scaledWidth > frameWidth) {
      scale *= frameWidth / scaledWidth;
      body.style.zoom = String(scale);
    }
    return scale;
  }
  // The smallest text in the widget, in unscaled px. Text in an SVG is
  // counted at the size its drawing shows it.
  function getMinTextSize(scale) {
    var min = Infinity;
    var measured = 0;
    var lastElement = null;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (measured < ${MAX_TEXT_ELEMENTS_MEASURED} && walker.nextNode()) {
      var element = walker.currentNode.parentElement;
      if (!element || element === lastElement || !walker.currentNode.nodeValue.trim()) continue;
      lastElement = element;
      measured++;
      if (element.closest('script, style, noscript, template, title')) continue;
      var cs = getComputedStyle(element);
      if (cs.visibility === 'hidden' || !element.getClientRects().length) continue;
      var size = parseFloat(cs.fontSize);
      if (element instanceof SVGElement && typeof element.getScreenCTM === 'function') {
        var matrix = element.getScreenCTM();
        if (matrix) size *= Math.hypot(matrix.a, matrix.b) / scale;
      }
      if (size > 0 && size < min) min = size;
    }
    return min === Infinity ? null : min;
  }
  function isWebUrl(href) {
    try {
      return /^https?:$/.test(new URL(href, document.baseURI).protocol);
    } catch (e) {
      return false;
    }
  }
  function handleLinkClick(event) {
    if (event.defaultPrevented || !(event.target instanceof Element)) return;
    var link = event.target.closest('a, area');
    if (!link) return;
    var href = link.getAttribute('href') || link.getAttribute('xlink:href');
    if (!href) return;
    // A srcdoc document's base URL is that of the page it's in, so following a
    // fragment link would load that page inside the widget.
    if (href.startsWith('#')) {
      event.preventDefault();
      var destination = document.getElementById(href.slice(1));
      if (destination) destination.scrollIntoView();
      return;
    }
    if (!isWebUrl(href)) return;
    var target = (link.getAttribute('target') || '').toLowerCase();
    if (target === '' || target === '_top' || target === '_parent') {
      link.setAttribute('target', '_blank');
    }
  }
  function postHeight() {
    var root = document.documentElement;
    var body = document.body;
    if (!body) return;
    body.style.zoom = '';
    root.style.overflow = '';
    var bodyStyle = getComputedStyle(body);
    // A widget that sets overflow on its root or body is handling its own
    // overflow (clipping it, or scrolling on purpose), so it is left alone.
    var handlesOwnOverflow = getComputedStyle(root).overflowX !== 'visible' || bodyStyle.overflowX !== 'visible';
    var scale = 1;
    if (!handlesOwnOverflow) {
      // While the frame is shorter than its content it has a scrollbar, which
      // can take up width, and so change the content's height. Left alone,
      // that can settle with the frame sized to fit the content as narrowed
      // by a scrollbar that then has nothing to scroll. So measure the
      // content as it is without one.
      root.style.overflow = 'hidden';
      scale = fitToFrameWidth(root, body, bodyStyle);
    }
    var h = body.getBoundingClientRect().height
      + ((parseFloat(bodyStyle.marginTop) || 0) + (parseFloat(bodyStyle.marginBottom) || 0)) * scale;
    root.style.overflow = '';
    if (scale < 1) {
      root.style.overflowX = 'hidden';
    }
    parent.postMessage({ type: 'iframe-widget-resize', height: Math.ceil(h) }, '*');
    if (REPORT_FIT) {
      var minTextSize = getMinTextSize(scale);
      parent.postMessage({
        type: '${IFRAME_WIDGET_FIT_MESSAGE_TYPE}',
        frameWidth: window.innerWidth,
        scale: scale,
        minTextSize: minTextSize === null ? null : minTextSize * scale,
      }, '*');
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', postHeight);
  } else {
    postHeight();
  }
  if (typeof ResizeObserver !== 'undefined') {
    var raf;
    new ResizeObserver(function() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(postHeight);
    }).observe(document.documentElement);
  }
  window.addEventListener('message', function(event) {
    if (event.data?.type === 'iframe-widget-request-resize') {
      postHeight();
    }
    if (event.data?.type === 'iframe-widget-color-scheme') {
      document.documentElement.style.colorScheme = event.data.colorScheme;
    }
  });
  window.addEventListener('resize', postHeight);
  window.addEventListener('click', handleLinkClick);
  window.addEventListener('keydown', function(event) {
    if (event.key === 'Escape' && !event.defaultPrevented) {
      parent.postMessage({ type: 'iframe-widget-theater-set', active: false }, '*');
    }
  });
})();
</script>`;

export const IFRAME_MIN_HEIGHT = 50;
export const IFRAME_MAX_HEIGHT = 5000;
export const IFRAME_DEFAULT_HEIGHT = 400;

export function clampIframeHeight(h: number): number {
  return Math.max(IFRAME_MIN_HEIGHT, Math.min(IFRAME_MAX_HEIGHT, Math.round(h)));
}

export function injectIframeWidgetScript(htmlCode: string, options: IframeWidgetRuntimeOptions): string {
  // Always append rather than trying to inject before </body> or </html>.
  // String replacement is unsafe: if "</body>" appears inside a <script> block
  // or string literal, the injected </script> tag would prematurely close the
  // user's script, breaking their code. Appending after the end is safe because
  // browsers implicitly re-open <body> for any trailing content.
  return htmlCode + getIframeWidgetStylesheet(options) + getIframeWidgetScript(options.reportFit);
}
