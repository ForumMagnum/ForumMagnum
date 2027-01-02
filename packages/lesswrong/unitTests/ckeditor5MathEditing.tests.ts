jest.mock('ckeditor5', () => ({
  Plugin: class Plugin {},
  Command: class Command {},
  Widget: class Widget {},
  toWidget: (element: unknown) => element,
}), {virtual: true});

jest.mock('../../../ckEditor/src/ckeditor5-math/utils', () => ({
  defaultConfig: {engine: 'test-engine'},
  renderEquation: jest.fn(),
  extractDelimiters: (equation: string) => ({display: false, equation}),
}));

import MathEditing from '../../../ckEditor/src/ckeditor5-math/mathediting';

type Converter = {view?: any; model?: any};

function captureConverters(): Record<string, Converter[]> {
  const groups: Record<string, Converter[]> = {};
  const conversion = {
    for(group: string) {
      const registrar: any = {
        elementToElement(definition: Converter) {
          groups[group] ||= [];
          groups[group].push(definition);
          return registrar;
        },
      };
      return registrar;
    },
  };
  const editor = {conversion, config: {get: () => undefined}};
  (MathEditing.prototype as any)._defineConverters.call({editor});
  return groups;
}

function writerForUpcast() {
  return {createElement: jest.fn((name: string, attributes: unknown) => ({name, attributes}))};
}

describe('MathEditing malformed upcast input', () => {
  it('rejects empty inline and display math scripts without throwing', () => {
    const upcast = captureConverters().upcast;
    for (const type of ['math/tex', 'math/tex; mode=display']) {
      const converter = upcast.find(item => item.view.name === 'script' && item.view.attributes.type === type);
      expect(converter).toBeDefined();
      const result = converter!.model!({getChild: () => undefined}, {writer: writerForUpcast()});
      expect(result).toBeNull();
    }
  });

  it('rejects empty, text-child, and unlabeled mjx-chtml spans without throwing', () => {
    const converter = captureConverters().upcast.find(item =>
      item.view.name === 'span' && item.view.classes.includes('mjx-chtml')
    );
    expect(converter).toBeDefined();
    for (const firstChild of [undefined, {data: 'plain text'}, {getAttribute: () => undefined}]) {
      const result = converter!.model!({getChild: () => firstChild, getClassNames: () => []}, {writer: writerForUpcast()});
      expect(result).toBeNull();
    }
  });
});

describe('MathEditing downcast missing equation', () => {
  function mockWriter() {
    return {
      createContainerElement: (name: string, attributes: unknown) => ({name, attributes, children: [] as any[]}),
      createPositionAt: (element: any, offset: number) => ({element, offset}),
      createText: (data: string) => ({data}),
      createUIElement: (name: string, attributes: unknown, render: Function) => ({name, attributes, render}),
      insert: (position: any, child: any) => { position.element.children.push(child); },
    };
  }

  it('renders a missing equation as empty text in data downcast', () => {
    const converter = captureConverters().dataDowncast.find(item => item.model === 'mathtex');
    expect(converter).toBeDefined();
    const element = converter!.view!({getAttribute: (name: string) => name === 'type' ? 'span' : undefined}, {writer: mockWriter()} as any) as any;
    expect(element.children[0].data).toBe('\\(\\)');
  });

  it('passes an empty equation to the editor renderer when the model attribute is missing', () => {
    const groups = captureConverters();
    const converter = groups.editingDowncast.find(item => (item as any).model === 'mathtex');
    expect(converter).toBeDefined();
    const domElement = {};
    const widget = converter!.view!({getAttribute: () => undefined}, {
      writer: {
        ...mockWriter(),
        createUIElement: (name: string, attributes: unknown, render: Function) => ({name, attributes, render}),
      },
    } as any) as any;
    const uiElement = widget.children[0];
    uiElement.render.call({toDomElement: () => domElement}, {});
    const {renderEquation} = require('../../../ckEditor/src/ckeditor5-math/utils');
    expect(renderEquation).toHaveBeenCalledWith('', domElement, 'test-engine', false, false);
  });
});
