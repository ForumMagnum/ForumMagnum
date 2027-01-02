import { createMathJaxConfig as createCkEditorMathJaxConfig } from '../../../ckEditor/src/ckeditor5-math/loadMathjax';
import { createMathJaxConfig as createLexicalMathJaxConfig } from '@/components/editor/lexicalPlugins/math/loadMathJax';

describe('MathJax security config', () => {
  it('loads the Safe extension for CKEditor math rendering', () => {
    expect(createCkEditorMathJaxConfig().loader.load).toContain('ui/safe');
  });

  it('loads the Safe extension for Lexical math rendering', () => {
    expect(createLexicalMathJaxConfig().loader.load).toContain('ui/safe');
  });
});
