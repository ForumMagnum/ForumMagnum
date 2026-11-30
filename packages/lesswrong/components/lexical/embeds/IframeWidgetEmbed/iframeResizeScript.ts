/**
 * Script injected into iframe widget srcdoc at render time.
 * Uses ResizeObserver + postMessage to communicate content height to the parent,
 * and asks the parent to leave theater mode when Escape is pressed, since the
 * parent can't see key presses while the widget has focus.
 * It also sets the color scheme that the parent sends as the `color-scheme` of
 * the widget's root element.
 * This script is NOT stored in user content — it's injected by IframeWidgetFrame.
 */

const IFRAME_WIDGET_SCRIPT = `<script>
(function() {
  function postHeight() {
    var body = document.body;
    if (!body) return;
    var cs = getComputedStyle(body);
    var h = body.offsetHeight
      + (parseFloat(cs.marginTop) || 0)
      + (parseFloat(cs.marginBottom) || 0);
    parent.postMessage({ type: 'iframe-widget-resize', height: Math.ceil(h) }, '*');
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

export function injectIframeWidgetScript(htmlCode: string): string {
  // Always append rather than trying to inject before </body> or </html>.
  // String replacement is unsafe: if "</body>" appears inside a <script> block
  // or string literal, the injected </script> tag would prematurely close the
  // user's script, breaking their code. Appending after the end is safe because
  // browsers implicitly re-open <body> for any trailing content.
  return htmlCode + IFRAME_WIDGET_SCRIPT;
}
