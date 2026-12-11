import Juice from 'juice';
import { compileEmailTailwind, markEmbeddedHtml } from '@/server/emails/emailTailwind';
import { getForumTheme } from '@/themes/forumTheme';

const theme = getForumTheme({ name: "default" }, "LessWrong");

const inlineStyles = (css: string, body: string) =>
  Juice(`<html><head><style>${css}</style></head>${body}</html>`, { preserveMediaQueries: true });

describe('compileEmailTailwind', () => {
  it("doesn't lose rules that come after a stacked variant", async () => {
    const { css, body } = await compileEmailTailwind(`<div class="md:motion-safe:underline [&amp;_a]:underline"><a href="x">link</a></div>`, theme);
    expect(css).toContain("@media (min-width: 960px) and (prefers-reduced-motion: no-preference)");
    expect(inlineStyles(css, body)).toContain(`<a href="x" style="text-decoration: underline;">`);
  });

  it("applies utilities that wrap their selector in :where", async () => {
    const { css, body } = await compileEmailTailwind(`<div class="space-y-2"><p>one</p><p>two</p></div>`, theme);
    expect(inlineStyles(css, body)).toContain(`<p style="margin-top: 0px; margin-bottom: 8px;">one</p>`);
  });

  it("drops the dark variant", async () => {
    const { css } = await compileEmailTailwind(`<div class="p-2 dark:hidden">x</div>`, theme);
    expect(css).not.toContain("display: none");
  });

  it("only changes class names that need it, and nothing outside of class attributes", async () => {
    const bodyTag = `<body bgcolor="#fff">`;
    const codeSample = `<code>class="py-1.5"</code>`;
    const { body } = await compileEmailTailwind(`${bodyTag}<div class="Existing-root  not:tailwind py-1.5 p-2">${codeSample}</div></body>`, theme);
    expect(body).toBe(`${bodyTag}<div class="Existing-root  not:tailwind py-1-5 p-2">${codeSample}</div></body>`);
  });

  it("rejects a utility with a nested media query, rather than emitting CSS that can't be inlined", async () => {
    await expect(compileEmailTailwind(`<div class="tw-container">x</div>`, theme)).rejects.toThrow("tw-container");
  });

  it("ignores classes in embedded HTML, including ones that it couldn't compile", async () => {
    const postBody = `<p class="mt-3"><a class="text-[var(--accent)] md:flex" href="x">link</a></p>`;
    const { css, body } = await compileEmailTailwind(`<div class="md:flex">${markEmbeddedHtml(postBody)}</div><p class="mb-2">after</p>`, theme);
    expect(body).toBe(`<div class="md-flex">${postBody}</div><p class="mb-2">after</p>`);
    expect(css).not.toContain("margin-top");
    expect(css).toContain("margin-bottom");
  });
});
