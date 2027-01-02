import { normalizePollProps, parsePollProps, POLL_COLOR_SCHEMES } from "../../../ckEditor/src/ckeditor5-poll/poll-props";
import PollPlugin from "../../../ckEditor/src/ckeditor5-poll/poll";

jest.mock("ckeditor5", () => ({
  Plugin: class {
    editor: unknown;

    constructor(editor: unknown) {
      this.editor = editor;
    }
  },
  View: class {},
  toWidget: (element: unknown) => element,
}), { virtual: true });
jest.mock("../../../ckEditor/src/ckeditor5-poll/poll-icon.svg", () => "poll-icon");
jest.mock("../../../ckEditor/src/ckeditor5-poll/poll.css", () => ({}));


function createViewWriter() {
  return {
    createPositionAt: jest.fn(() => ({})),
    createText: jest.fn((text: unknown) => {
      if (typeof text !== "string") throw new TypeError("Expected string text");
      return { data: text };
    }),
    insert: jest.fn(),
    remove: jest.fn(),
    setStyle: jest.fn(),
  };
}

function capturePollConverters() {
  const elementConverters: any[] = [];
  const attributeConverters: any[] = [];
  const questionElement = {
    hasClass: (className: string) => className === "ck-poll-question",
    getChild: () => null,
  };
  const disagreeElement = {
    hasClass: (className: string) => className === "ck-poll-disagree",
    getChild: () => null,
  };
  const agreeElement = {
    hasClass: (className: string) => className === "ck-poll-agree",
    getChild: () => null,
  };
  const labelsElement = {
    hasClass: (className: string) => className === "ck-poll-labels",
    getChildren: () => [disagreeElement, agreeElement],
  };
  const pollViewElement = { getChildren: () => [questionElement, labelsElement] };
  const editor = {
    conversion: {
      for: () => ({
        elementToElement: (converter: any) => elementConverters.push(converter),
        attributeToElement: (converter: any) => attributeConverters.push(converter),
      }),
    },
    editing: {
      mapper: {
        toViewElement: () => pollViewElement,
      },
    },
  };
  const plugin = new PollPlugin(editor as any);
  plugin._defineConverters();

  return { elementConverters, attributeConverters, pollViewElement };
}

describe("normalizePollProps", () => {
  it("returns defaults when stored props are missing or not an object", () => {
    const defaults = normalizePollProps(undefined);

    expect(normalizePollProps(null)).toEqual(defaults);
    expect(normalizePollProps("invalid")).toEqual(defaults);
    expect(normalizePollProps(["not", "props"])).toEqual(defaults);
  });

  it("keeps valid text and duration values", () => {
    expect(normalizePollProps({
      question: "Question?",
      agreeWording: "yes",
      disagreeWording: "no",
      colorScheme: POLL_COLOR_SCHEMES[2],
      duration: { days: 2, hours: 3, minutes: 45 },
    })).toEqual({
      question: "Question?",
      agreeWording: "yes",
      disagreeWording: "no",
      colorScheme: POLL_COLOR_SCHEMES[2],
      duration: { days: 2, hours: 3, minutes: 45 },
    });
  });

  it("replaces malformed text, duration, and color values with safe defaults", () => {
    const normalized = normalizePollProps({
      question: { toString: "bad" },
      agreeWording: 42,
      disagreeWording: null,
      colorScheme: {
        darkColor: "red; background-image: url(https://attacker.invalid/x)",
        lightColor: "white",
        bannerTextColor: "white",
      },
      duration: { days: -1, hours: "Infinity", minutes: 2.5 },
    });

    expect(normalized.question).toBe("Ask a question");
    expect(normalized.agreeWording).toBe("agree");
    expect(normalized.disagreeWording).toBe("disagree");
    expect(normalized.colorScheme).toEqual(POLL_COLOR_SCHEMES[0]);
    expect(normalized.duration).toEqual({ days: 1, hours: 0, minutes: 0 });
  });
});

describe("parsePollProps", () => {
  it("falls back safely when the stored JSON is malformed", () => {
    expect(parsePollProps("{" )).toEqual(normalizePollProps(undefined));
    expect(parsePollProps(null)).toEqual(normalizePollProps(undefined));
  });

  it("normalizes parsed JSON instead of trusting its shape", () => {
    expect(parsePollProps(JSON.stringify({ colorScheme: { darkColor: "red; color: red" } })).colorScheme)
      .toEqual(POLL_COLOR_SCHEMES[0]);
  });
});

describe("PollPlugin converters", () => {
  it("uses defaults when model props are missing", () => {
    const { elementConverters } = capturePollConverters();
    const writer = {
      createContainerElement: jest.fn((name, attributes) => ({ name, attributes, getChildren: () => [] })),
      createEmptyElement: jest.fn(() => ({})),
      createPositionAt: jest.fn(() => ({})),
      createText: jest.fn((text) => ({ text })),
      insert: jest.fn(),
    };

    elementConverters[0].view(
      { getAttribute: (name: string) => name === "id" ? "poll-id" : null },
      { writer },
    );

    expect(writer.createText).toHaveBeenCalledWith("Ask a question");
  });

  it("uses defaults when imported poll data-props contains malformed JSON", () => {
    const { elementConverters } = capturePollConverters();
    const createElement = jest.fn((name, attributes) => ({ name, attributes }));
    const model = elementConverters[2].model(
      { getAttribute: (name: string) => name === "data-props" ? "{" : null },
      { writer: { createElement } },
    );

    expect(model.attributes.props).toEqual(normalizePollProps(undefined));
  });

  it("replaces non-string poll text before the editing converter writes it", () => {
    const { attributeConverters } = capturePollConverters();
    const writer = createViewWriter();

    attributeConverters[0].view({
      question: { value: "bad" },
      agreeWording: 42,
      disagreeWording: false,
      colorScheme: POLL_COLOR_SCHEMES[0],
      duration: { days: 1, hours: 0, minutes: 0 },
    }, { writer }, { item: {} });

    expect(writer.createText).toHaveBeenNthCalledWith(1, "Ask a question");
    expect(writer.createText).toHaveBeenNthCalledWith(2, "disagree");
    expect(writer.createText).toHaveBeenNthCalledWith(3, "agree");
  });

  it("does not pass imported color values through as CSS", () => {
    const { attributeConverters, pollViewElement } = capturePollConverters();
    const writer = createViewWriter();
    const maliciousProps = {
      question: "Question",
      agreeWording: "yes",
      disagreeWording: "no",
      colorScheme: {
        darkColor: "red; background-image: url(https://attacker.invalid/pixel)",
        lightColor: "white",
        bannerTextColor: "white",
      },
      duration: { days: 1, hours: 0, minutes: 0 },
    };

    attributeConverters[0].view(
      maliciousProps,
      { writer },
      { item: {} },
    );

    expect(writer.setStyle).toHaveBeenCalledWith({
      "--forum-event-background": POLL_COLOR_SCHEMES[0].darkColor,
      "--forum-event-banner-text": POLL_COLOR_SCHEMES[0].bannerTextColor,
      "--forum-event-foreground": POLL_COLOR_SCHEMES[0].lightColor,
    }, pollViewElement);
  });
});
