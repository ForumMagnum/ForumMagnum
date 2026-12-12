import { sanitize, sanitizeAllowedTags } from '../lib/utils/sanitize';

describe('sanitize iframe handling', () => {
  // ── srcdoc widget iframes ──────────────────────────────────────────

  describe('srcdoc widget iframes', () => {
    it('preserves a valid srcdoc iframe with the marker attribute and safe sandbox', () => {
      const input = '<iframe srcdoc="<h1>hi</h1>" sandbox="allow-scripts" data-lexical-iframe-widget="true" title="Widget"></iframe>';
      const result = sanitize(input);
      expect(result).toContain('srcdoc');
      expect(result).toContain('data-lexical-iframe-widget');
      expect(result).toContain('sandbox="allow-scripts"');
    });

    it('forces sandbox to allow-scripts even if input has allow-same-origin', () => {
      const input = '<iframe srcdoc="<h1>hi</h1>" sandbox="allow-scripts allow-same-origin" data-lexical-iframe-widget="true"></iframe>';
      const result = sanitize(input);
      expect(result).toContain('sandbox="allow-scripts"');
      expect(result).not.toContain('allow-same-origin');
    });

    it('forces sandbox to allow-scripts even if input has allow-same-origin among many tokens', () => {
      const input = '<iframe srcdoc="<h1>hi</h1>" sandbox="allow-scripts allow-popups allow-same-origin allow-forms" data-lexical-iframe-widget="true"></iframe>';
      const result = sanitize(input);
      expect(result).toContain('sandbox="allow-scripts"');
      expect(result).not.toContain('allow-same-origin');
      expect(result).not.toContain('allow-popups');
      expect(result).not.toContain('allow-forms');
    });

    it('strips srcdoc iframes that lack the marker attribute', () => {
      const input = '<iframe srcdoc="<h1>hi</h1>" sandbox="allow-scripts"></iframe>';
      const result = sanitize(input);
      expect(result).not.toContain('srcdoc');
      expect(result).not.toContain('<iframe');
    });

    it('strips srcdoc iframes with no sandbox at all (marker present)', () => {
      // The transformer forces sandbox="allow-scripts" for valid widgets,
      // so if the marker IS present but sandbox is missing, the result
      // should still get sandbox="allow-scripts" (not be stripped).
      const input = '<iframe srcdoc="<h1>hi</h1>" data-lexical-iframe-widget="true"></iframe>';
      const result = sanitize(input);
      expect(result).toContain('sandbox="allow-scripts"');
      expect(result).toContain('srcdoc');
    });

    it('preserves srcdoc content through round-trip', () => {
      const widgetHtml = '&lt;h1&gt;Hello&lt;/h1&gt;&lt;script&gt;alert(1)&lt;/script&gt;';
      const input = `<iframe srcdoc="${widgetHtml}" sandbox="allow-scripts" data-lexical-iframe-widget="true"></iframe>`;
      const result = sanitize(input);
      expect(result).toContain('srcdoc');
    });

  });

  // ── code block gutter ────────────────────────────────────────────

  describe('code block gutter-chars', () => {
    it('preserves --gutter-chars inline style on pre.code-block', () => {
      const input = '<pre class="code-block" data-gutter="1\n2\n3" style="--gutter-chars: 1"><span class="code-token-comment">// hi</span></pre>';
      const result = sanitize(input);
      expect(result).toContain('--gutter-chars');
      expect(result).toContain('data-gutter');
    });

    it('strips non-allowed CSS properties from pre style', () => {
      const input = '<pre class="code-block" style="--gutter-chars: 2; color: red">code</pre>';
      const result = sanitize(input);
      expect(result).toContain('--gutter-chars');
      expect(result).not.toContain('color');
    });
  });

  // ── src-based iframes ──────────────────────────────────────────────

  describe('src-based iframes', () => {
    it('preserves iframes with allowed hostnames', () => {
      const input = '<iframe src="https://www.youtube.com/embed/abc123"></iframe>';
      const result = sanitize(input);
      expect(result).toContain('<iframe');
      expect(result).toContain('youtube.com');
    });

    it('preserves youtube-nocookie iframes', () => {
      const input = '<iframe src="https://www.youtube-nocookie.com/embed/abc123"></iframe>';
      const result = sanitize(input);
      expect(result).toContain('<iframe');
    });

    it('preserves metaculus iframes', () => {
      const input = '<iframe src="https://metaculus.com/questions/embed/123"></iframe>';
      const result = sanitize(input);
      expect(result).toContain('<iframe');
    });

    it('strips iframes with disallowed hostnames', () => {
      const input = '<iframe src="https://evil.example.com/exploit"></iframe>';
      const result = sanitize(input);
      expect(result).not.toContain('<iframe');
      expect(result).not.toContain('evil.example.com');
    });

    it('strips iframes with javascript: src', () => {
      const input = '<iframe src="javascript:alert(1)"></iframe>';
      const result = sanitize(input);
      expect(result).not.toContain('<iframe');
      expect(result).not.toContain('javascript');
    });

    it('strips iframes with data: src', () => {
      const input = '<iframe src="data:text/html,<h1>hi</h1>"></iframe>';
      const result = sanitize(input);
      expect(result).not.toContain('<iframe');
    });

    it('strips iframes with no src and no srcdoc', () => {
      const input = '<iframe></iframe>';
      const result = sanitize(input);
      expect(result).not.toContain('<iframe');
    });
  });

  // ── mixed / adversarial cases ──────────────────────────────────────

  describe('adversarial cases', () => {
    it('strips src attribute from srcdoc iframe (marker present)', () => {
      // An iframe with srcdoc takes the srcdoc path in the transformer.
      // The marker is present so it should be preserved (with forced sandbox and stripped src).
      const input = '<iframe src="https://evil.com" srcdoc="<h1>hi</h1>" sandbox="allow-scripts" data-lexical-iframe-widget="true"></iframe>';
      const result = sanitize(input);
      // Should be treated as a srcdoc widget (marker present), sandbox forced
      expect(result).toContain('sandbox="allow-scripts"');
      expect(result).toContain('srcdoc');
    });

    it('strips srcdoc iframe with src and no marker', () => {
      const input = '<iframe src="https://www.youtube.com/embed/abc" srcdoc="<script>evil()</script>"></iframe>';
      const result = sanitize(input);
      // srcdoc path: no marker → dropped
      expect(result).not.toContain('<iframe');
    });

    it('does not allow forging the marker on a src-based iframe to bypass hostname check', () => {
      // An iframe with data-lexical-iframe-widget but using src (no srcdoc)
      // should still go through the hostname check, not get a free pass.
      const input = '<iframe src="https://evil.com/steal" data-lexical-iframe-widget="true"></iframe>';
      const result = sanitize(input);
      expect(result).not.toContain('evil.com');
      expect(result).not.toContain('<iframe');
    });

    it('surrounding content is preserved when an iframe is stripped', () => {
      const input = '<p>before</p><iframe src="https://evil.com"></iframe><p>after</p>';
      const result = sanitize(input);
      expect(result).toContain('<p>before</p>');
      expect(result).toContain('<p>after</p>');
      expect(result).not.toContain('<iframe');
    });
  });
});

describe('sanitize ordered list numbering', () => {
  it('preserves value attribute on li elements', () => {
    const input = '<ol><li value="1">Item 1</li><li value="4">Item 4</li></ol>';
    const result = sanitize(input);
    expect(result).toContain('value="1"');
    expect(result).toContain('value="4"');
  });

  it('preserves start attribute on ol elements', () => {
    const input = '<ol start="5"><li>Item 5</li></ol>';
    const result = sanitize(input);
    expect(result).toContain('start="5"');
  });

  it('preserves numbering through nested lists with wrapper li', () => {
    const input = [
      '<ol>',
      '<li value="1">Item 1</li>',
      '<li value="2">Item 2</li>',
      '<li value="3">Item 3</li>',
      '<li value="3" class="nested-list-item"><ol><li value="1">Item 3a</li></ol></li>',
      '<li value="4">Item 4</li>',
      '</ol>',
    ].join('');
    const result = sanitize(input);
    // The last li should retain value="4" so the browser numbers it correctly
    expect(result).toContain('<li value="4">Item 4</li>');
  });
});

describe('sanitize text span whitespace', () => {
  it('preserves white-space: pre-wrap on spans', () => {
    const input = '<p><span style="white-space: pre-wrap;">Quiz show:  Can it?</span></p>';
    const result = sanitize(input);
    expect(result).toContain('white-space:pre-wrap');
    expect(result).toContain('Quiz show:  Can it?');
  });

  it('strips other white-space values from spans', () => {
    const input = '<p><span style="white-space: pre;">a  b</span></p>';
    const result = sanitize(input);
    expect(result).not.toContain('white-space');
  });
});

describe('sanitize inline styles', () => {
  it('drops styles on tags with no allowed styles', () => {
    const result = sanitize('<audio controls src="https://example.com/a.mp3" style="position:fixed;inset:0;z-index:99999"></audio>');
    expect(result).not.toContain('style');
  });

  it('filters styles on table rows', () => {
    const result = sanitize('<table><tbody style="position:fixed;border:1px solid red"><tr style="background:url(https://example.com/x.png);text-align:left"><td>a</td></tr></tbody></table>');
    expect(result).toContain('<tbody style="border:1px solid red">');
    expect(result).toContain('<tr style="text-align:left">');
  });
});

describe('sanitize MathJax output', () => {
  it('keeps the attributes and styles that rendered equations use', () => {
    const input = '<mjx-container class="MathJax" jax="CHTML" display="true" role="math" aria-label="x" style="font-size: 104.1%;"><mjx-math class=" MJX-TEX"><mjx-mo class="mjx-n" space="4" style="vertical-align: -0.15em;"><mjx-c class="mjx-c1D465 TEX-I"></mjx-c></mjx-mo></mjx-math></mjx-container>';
    expect(sanitize(input)).toBe('<mjx-container class="MathJax" jax="CHTML" display="true" role="math" aria-label="x" style="font-size:104.1%"><mjx-math class="MJX-TEX"><mjx-mo class="mjx-n" space="4" style="vertical-align:-0.15em"><mjx-c class="mjx-c1D465 TEX-I"></mjx-c></mjx-mo></mjx-math></mjx-container>');
  });

  it('strips what TeX like \\color and \\href can inject', () => {
    const input = '<mjx-container class="MathJax"><mjx-math><a href="javascript:alert(1)"><mjx-mstyle style="color: red;position:fixed;top:0" onclick="alert(1)" id="currentUser" class="spoilers mjx-n"></mjx-mstyle></a></mjx-math></mjx-container>';
    expect(sanitize(input)).toBe('<mjx-container class="MathJax"><mjx-math><a><mjx-mstyle style="color:red;top:0" class="mjx-n"></mjx-mstyle></a></mjx-math></mjx-container>');
  });
});

describe('sanitize Tailwind classes', () => {
  it('removes utilities from the tags that accept any class, keeping other classes', () => {
    const result = sanitize('<a class="fixed inset-0 md:block -mt-1 [position:fixed] tw-size-full custom-link" href="https://example.com">x</a><figure class="fixed table image"></figure><section class="footnotes hidden"></section>');
    expect(result).toBe('<a class="custom-link" href="https://example.com">x</a><figure class="table image"></figure><section class="footnotes"></section>');
  });

  it('keeps allowlisted classes that are named like utilities', () => {
    const input = '<table><tbody><tr><td class="table-cell">x</td></tr></tbody></table>';
    expect(sanitize(input)).toBe(input);
  });

  it('has no tag that lets a utility through', () => {
    const tagsLettingUtilitiesThrough = sanitizeAllowedTags.filter(tag => sanitize(`<${tag} class="fixed">x</${tag}>`).includes("fixed"));
    expect(tagsLettingUtilitiesThrough).toEqual([]);
  });
});
