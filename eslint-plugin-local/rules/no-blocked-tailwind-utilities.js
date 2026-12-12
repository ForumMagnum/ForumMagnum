// @ts-check
/** @typedef {import('@typescript-eslint/utils').ESLintUtils.RuleModule<'blocked', Array<{aliases: Record<string, string>}>>} RuleModule */
/** @typedef {import('@typescript-eslint/utils').TSESTree.Node} Node */

/**
 * Some Tailwind utilities are configured not to be generated, because their
 * names are class names that other markup on the site uses (see
 * tailwindBlockedUtilities in packages/lesswrong/themes/tailwindTheme.ts). Used
 * as a class, one of those names silently does nothing, or picks up someone
 * else's styles. This reports them where it can tell that a string is a list
 * of class names: in a `className` attribute, in the arguments of
 * `classNames()`, and in a `const` in the same file that one of those refers
 * to. Variants like `md:table` are separate class names and are fine.
 *
 * @type {RuleModule}
 */
module.exports = {
  meta: {
    type: 'problem',
    fixable: 'code',
    docs: {
      description: 'Disallow Tailwind utilities that are configured not to be generated, in favor of their aliases',
      recommended: false,
    },
    schema: [
      {
        type: 'object',
        properties: {
          aliases: { type: 'object', additionalProperties: { type: 'string' } },
        },
        required: ['aliases'],
        additionalProperties: false,
      },
    ],
    messages: {
      blocked: "Tailwind doesn't generate `{{name}}` here, because other markup already uses that class name. Use `{{alias}}`.",
    },
  },

  create(context) {
    const aliases = new Map(Object.entries(context.options[0].aliases));
    const sourceCode = context.sourceCode;
    /** @type {WeakSet<Node>} */
    const checkedNodes = new WeakSet();

    /**
     * @param {string} text Source text that contains class names separated by whitespace
     * @param {number} textStart Where that text starts in the file
     * @param {boolean} startsMidClassName Whether the text is preceded by an interpolation
     * @param {boolean} endsMidClassName Whether the text is followed by an interpolation
     */
    function checkClassNamesInText(text, textStart, startsMidClassName, endsMidClassName) {
      for (const match of text.matchAll(/\S+/g)) {
        const name = match[0];
        const alias = aliases.get(name);
        const isPartOfInterpolatedName = (startsMidClassName && match.index === 0)
          || (endsMidClassName && match.index + name.length === text.length);
        if (alias === undefined || isPartOfInterpolatedName) {
          continue;
        }
        const start = textStart + match.index;
        const end = start + name.length;
        context.report({
          loc: { start: sourceCode.getLocFromIndex(start), end: sourceCode.getLocFromIndex(end) },
          messageId: 'blocked',
          data: { name, alias },
          fix: (fixer) => fixer.replaceTextRange([start, end], alias),
        });
      }
    }

    /** @param {Node} key */
    function checkObjectKey(key) {
      const alias = aliases.get(key.type === 'Identifier' ? key.name : '');
      if (key.type !== 'Identifier' || alias === undefined) {
        checkNode(key);
        return;
      }
      context.report({
        node: key,
        messageId: 'blocked',
        data: { name: key.name, alias },
        fix: (fixer) => fixer.replaceText(key, JSON.stringify(alias)),
      });
    }

    /** @param {Node} identifier */
    function checkConstInitializer(identifier) {
      if (identifier.type !== 'Identifier') {
        return;
      }
      let scope = sourceCode.getScope(identifier);
      let variable = scope.set.get(identifier.name);
      while (!variable && scope.upper) {
        scope = scope.upper;
        variable = scope.set.get(identifier.name);
      }
      const definition = variable && variable.defs.length === 1 ? variable.defs[0] : undefined;
      if (definition && definition.type === 'Variable' && definition.parent.kind === 'const' && definition.node.init) {
        checkNode(definition.node.init);
      }
    }

    /** @param {Node|null|undefined} node */
    function checkNode(node) {
      if (!node || checkedNodes.has(node)) {
        return;
      }
      checkedNodes.add(node);

      switch (node.type) {
        case 'Literal':
          if (typeof node.value === 'string') {
            checkClassNamesInText(sourceCode.getText(node).slice(1, -1), node.range[0] + 1, false, false);
          }
          break;
        case 'TemplateLiteral':
          node.quasis.forEach((quasi, index) => {
            const isLast = index === node.quasis.length - 1;
            checkClassNamesInText(quasi.value.raw, quasi.range[0] + 1, index > 0, !isLast);
          });
          break;
        case 'JSXExpressionContainer':
        case 'TSAsExpression':
        case 'TSNonNullExpression':
          checkNode(node.expression);
          break;
        case 'ConditionalExpression':
          checkNode(node.consequent);
          checkNode(node.alternate);
          break;
        case 'LogicalExpression':
        case 'BinaryExpression':
          checkNode(node.left);
          checkNode(node.right);
          break;
        case 'ArrayExpression':
          node.elements.forEach(checkNode);
          break;
        case 'ObjectExpression':
          for (const property of node.properties) {
            if (property.type === 'Property' && !property.computed) {
              checkObjectKey(property.key);
            } else if (property.type === 'Property') {
              checkNode(property.key);
            }
          }
          break;
        case 'Identifier':
          checkConstInitializer(node);
          break;
        default:
          break;
      }
    }

    return {
      JSXAttribute(node) {
        if (node.name.type === 'JSXIdentifier' && node.name.name === 'className') {
          checkNode(node.value);
        }
      },
      CallExpression(node) {
        if (node.callee.type === 'Identifier' && node.callee.name === 'classNames') {
          node.arguments.forEach(checkNode);
        }
      },
    };
  },
};
