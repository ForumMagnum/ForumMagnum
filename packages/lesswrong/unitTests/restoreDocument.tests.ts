// Tests for fly/hocuspocusServer/src/restoreDocument.ts

// restoreDocument.ts resolves yjs from the hocuspocus server's own node_modules, and
// Yjs types from two copies of the library can't be mixed.
import * as Y from "../../../fly/hocuspocusServer/node_modules/yjs";
import { replaceLexicalContents } from "../../../fly/hocuspocusServer/src/restoreDocument";

function makeDoc(text: string, attributes: Record<string, string>): Y.Doc {
  const doc = new Y.Doc();
  const root = doc.get("root", Y.XmlText);
  for (const [name, value] of Object.entries(attributes)) {
    root.setAttribute(name, value);
  }
  root.insert(0, text);
  return doc;
}

describe("replaceLexicalContents", () => {
  it("replaces the target's content and attributes with the source's", () => {
    const target = makeDoc("live content", { kept: "old", removed: "old" });
    const source = makeDoc("restored content", { kept: "new" });
    const decorator = new Y.XmlElement("decorator");
    decorator.setAttribute("src", "image.png");
    source.get("root", Y.XmlText).insertEmbed(0, decorator);

    replaceLexicalContents(target, source);

    const root = target.get("root", Y.XmlText);
    expect(root.toString()).toBe('<decorator src="image.png"></decorator>restored content');
    expect(root.getAttributes()).toEqual({ kept: "new" });
  });

  it("leaves the target unchanged when the source content is rejected", () => {
    const target = makeDoc("live content", { kept: "old" });
    const source = makeDoc("restored content", {});
    source.get("root", Y.XmlText).insertEmbed(0, new Y.XmlHook("hook"));
    const before = Y.encodeStateAsUpdate(target);

    expect(() => replaceLexicalContents(target, source)).toThrow("Unsupported");

    expect(Y.encodeStateAsUpdate(target)).toEqual(before);
    expect(target.get("root", Y.XmlText).toString()).toBe("live content");
  });

  it("leaves the target unchanged when a source attribute is rejected", () => {
    const target = makeDoc("live content", { kept: "old" });
    const source = makeDoc("restored content", {});
    source.get("root", Y.XmlText).setAttribute("rejected", new Y.XmlHook("hook"));
    const before = Y.encodeStateAsUpdate(target);

    expect(() => replaceLexicalContents(target, source)).toThrow("Unsupported");

    expect(Y.encodeStateAsUpdate(target)).toEqual(before);
    expect(target.get("root", Y.XmlText).getAttributes()).toEqual({ kept: "old" });
  });
});
