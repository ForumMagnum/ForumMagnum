const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const test = require('node:test');
const ts = require('typescript');

const originalLoad = Module._load;
const originalTsLoader = require.extensions['.ts'];
Module._load = function (request, parent, isMain) {
  if (request === 'ckeditor5') {
    return { Plugin: class Plugin {} };
  }
  return originalLoad.call(this, request, parent, isMain);
};
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const result = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
    fileName: filename,
  });
  module._compile(result.outputText, filename);
};

const UrlValidator = require('../src/url-validator-plugin.ts').default;
Module._load = originalLoad;
if (originalTsLoader) {
  require.extensions['.ts'] = originalTsLoader;
} else {
  delete require.extensions['.ts'];
}

function createHarness() {
  let listener;
  const changes = [];
  const editor = {
    model: {
      document: {
        on(eventName, callback) {
          assert.equal(eventName, 'change:data');
          listener = callback;
        },
      },
      change(callback) {
        callback({
          setAttribute(...args) {
            changes.push({ operation: 'set', args });
          },
          removeAttribute(...args) {
            changes.push({ operation: 'remove', args });
          },
        });
      },
    },
  };
  UrlValidator.prototype.init.call({ editor });
  return { changes, listener };
}

function applyLinkChange(harness, value, batch, range = { marker: true }) {
  harness.listener(
    {
      source: {
        differ: {
          getChanges: () => [{
            type: 'attribute',
            attributeKey: 'linkHref',
            attributeNewValue: value,
            range,
          }],
        },
      },
    },
    batch,
  );
  return range;
}

test('removes unsafe hrefs received from collaboration batches', () => {
  const harness = createHarness();
  const range = applyLinkChange(harness, 'javascript:alert(1)', { isLocal: false, isUndo: false });
  assert.deepEqual(harness.changes, [{ operation: 'remove', args: ['linkHref', range] }]);
});

test('removes unsafe hrefs restored by undo batches', () => {
  const harness = createHarness();
  const range = applyLinkChange(harness, 'javascript:alert(1)', { isLocal: true, isUndo: true });
  assert.deepEqual(harness.changes, [{ operation: 'remove', args: ['linkHref', range] }]);
});

test('normalizes safe hostnames in collaboration batches', () => {
  const harness = createHarness();
  const range = applyLinkChange(harness, 'localhost', { isLocal: false, isUndo: false });
  assert.deepEqual(harness.changes, [{ operation: 'set', args: ['linkHref', 'https://localhost', range] }]);
});

test('removes unsafe hrefs from local batches too', () => {
  const harness = createHarness();
  const range = applyLinkChange(harness, 'javascript:alert(1)', { isLocal: true, isUndo: false });
  assert.deepEqual(harness.changes, [{ operation: 'remove', args: ['linkHref', range] }]);
});
