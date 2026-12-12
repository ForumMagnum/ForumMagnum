const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const Y = require("yjs");
const { replaceLexicalContents, RESTORE_TRANSACTION_ORIGIN } = require("../dist/restoreDocument.js");

describe("replaceLexicalContents", () => {
  it("clones attributes, nested Yjs types, and removes stale target attributes", () => {
    const source = new Y.Doc();
    const sRoot = source.get("root", Y.XmlText);
    sRoot.setAttribute("dir", "ltr");
    const el = new Y.XmlElement("paragraph");
    const meta = new Y.Map();
    meta.set("tags", Y.Array.from(["a", "b"]));
    el.setAttribute("meta", meta);
    el.insert(0, [new Y.XmlText("hello")]);
    sRoot.insertEmbed(0, el);

    const target = new Y.Doc();
    const tRoot = target.get("root", Y.XmlText);
    tRoot.setAttribute("stale", "yes");
    tRoot.insert(0, "old");

    let origin = null;
    target.on("afterTransaction", (tr) => { origin = tr.origin; });
    replaceLexicalContents(target, source);

    assert.equal(origin, RESTORE_TRANSACTION_ORIGIN);
    assert.equal(tRoot.getAttribute("stale"), undefined);
    assert.equal(tRoot.getAttribute("dir"), "ltr");
    const delta = tRoot.toDelta();
    assert.equal(delta.length, 1);
    const clonedEl = delta[0].insert;
    assert.ok(clonedEl instanceof Y.XmlElement);
    assert.equal(clonedEl.nodeName, "paragraph");
    assert.deepEqual(clonedEl.getAttribute("meta").get("tags").toArray(), ["a", "b"]);
    assert.equal(clonedEl.toArray()[0].toString(), "hello");
  });

  it("handles deeply nested Y.XmlElement structures without stack overflow", () => {
    const depth = 3000;
    const source = new Y.Doc();
    const sRoot = source.get("root", Y.XmlText);
    let parent = new Y.XmlElement("div");
    sRoot.insertEmbed(0, parent);
    for (let i = 1; i < depth; i++) {
      const child = new Y.XmlElement("div");
      parent.insert(0, [child]);
      parent = child;
    }
    parent.insert(0, [new Y.XmlText("deep-leaf")]);

    const target = new Y.Doc();
    replaceLexicalContents(target, source);

    let cur = target.get("root", Y.XmlText).toDelta()[0].insert;
    for (let i = 1; i < depth; i++) {
      cur = cur.toArray()[0];
    }
    assert.equal(cur.toArray()[0].toString(), "deep-leaf");
  });

  it("handles deeply nested Y.Map structures without stack overflow", () => {
    const depth = 2000;
    const source = new Y.Doc();
    const sRoot = source.get("root", Y.XmlText);
    let cur = new Y.Map();
    sRoot.setAttribute("nested", cur);
    for (let i = 1; i < depth; i++) {
      const next = new Y.Map();
      cur.set("k", next);
      cur = next;
    }
    cur.set("v", "leaf");

    const target = new Y.Doc();
    replaceLexicalContents(target, source);

    let out = target.get("root", Y.XmlText).getAttribute("nested");
    for (let i = 1; i < depth; i++) {
      out = out.get("k");
    }
    assert.equal(out.get("v"), "leaf");
  });
});
