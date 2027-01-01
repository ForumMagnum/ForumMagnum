import { createVotingPostRowHtml } from '../server/scripts/reviewGetResultsPost';

describe('review voting post HTML', () => {
  it('escapes user-controlled title, link, and display name values', () => {
    const row = createVotingPostRowHtml(
      0,
      '<img src=x onerror=alert(1)>',
      '/" onmouseover="alert(1)',
      '</span><script>alert(1)</script>',
      [],
    );

    expect(row).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(row).toContain('href="/&quot; onmouseover=&quot;alert(1)"');
    expect(row).toContain('&lt;/span&gt;&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(row).not.toContain('<img');
    expect(row).not.toContain('<script>');
  });
});
