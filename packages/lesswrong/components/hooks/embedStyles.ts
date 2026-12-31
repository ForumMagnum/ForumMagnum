
/**
 * Returns a script, which is in the head of every page, that defines
 * `_insertStyleNode`. That creates a style element, and inserts it into the DOM
 * at a position determined by its name and priority.
 *
 * Style elements are children of the `head` tag, in between a script tag with ID
 * "jss-insertion-start" and a script tag with ID "jss-insertion-end". The
 * exception is styles with a negative priority. Those are base styles, like the
 * ones for post bodies and Material-UI components, which are meant to be
 * overridden, so they go before Tailwind's stylesheet. They are sorted first by
 * priority, which is in the `data-priority` attribute, and then by name, which
 * is in the `data-name` attribute.
 *
 * The server's styles are embedded in the page as calls to `_embedStyles`, which
 * also keeps track of the elements, for `importServerInsertedStyles`.
 */
export function getEmbeddedStyleLoaderScript() {
  return `_insertStyleNode=function(name,priority,css) {
    const startNode = document.getElementById('jss-insertion-start');
    const endNode = document.getElementById('jss-insertion-end');
    if (!startNode || !endNode) {
      throw new Error('Insertion point markers not found');
    }

    const styleNode = document.createElement("style");
    styleNode.append(document.createTextNode(css));
    styleNode.setAttribute('data-name', name);
    styleNode.setAttribute('data-priority', priority);

    const getPriority = (node) => parseInt(node.getAttribute('data-priority') || '0', 10);
    const styleNodes = Array.from(document.querySelectorAll('style[data-priority]'));
    let left = 0;
    let right = styleNodes.length - 1;
    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      const midNode = styleNodes[mid];
      const midPriority = getPriority(midNode);
      const midName = midNode.getAttribute('data-name') || '';
      if (midPriority < priority || (midPriority === priority && midName < name)) {
        left = mid + 1;
      } else if (midPriority > priority || (midPriority === priority && midName > name)) {
        right = mid - 1;
      } else {
        // Equal priority and name, insert after this node
        midNode.insertAdjacentElement('afterend', styleNode);
        return styleNode;
      }
    }

    // If we didn't find an exact match, insert at the position determined by 'left'
    const nextNode = styleNodes[left];
    if (priority < 0 && !(nextNode && getPriority(nextNode) < 0)) {
      const tailwindNode = document.querySelector('head [data-precedence]');
      (tailwindNode || startNode).insertAdjacentElement('beforebegin', styleNode);
    } else {
      (nextNode || endNode).insertAdjacentElement('beforebegin', styleNode);
    }
    return styleNode;
  }
  _embedStyles=function(name,priority,css) {
    (window.serverInsertedStyleNodes ||= []).push(_insertStyleNode(name,priority,css));
  }`
}

