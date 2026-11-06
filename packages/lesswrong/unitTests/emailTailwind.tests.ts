import Juice from 'juice';
import { compileEmailTailwind } from '@/server/emails/emailTailwind';
import { getForumTheme } from '@/themes/forumTheme';

const theme = getForumTheme({ name: "default" }, "LessWrong");

const inlineStyles = (css: string, body: string) =>
  Juice(`<html><head><style>${css}</style></head>${body}</html>`, { preserveMediaQueries: true });

describe('compileEmailTailwind', () => {
  it("doesn't lose rules that come after a stacked variant", async () => {
    const { css, body } = await compileEmailTailwind(`<div class="tw:md:hover:underline tw:[&amp;_a]:underline"><a href="x">link</a></div>`, theme);
    expect(css).toContain("@media (min-width: 960px) and (hover: hover)");
    expect(inlineStyles(css, body)).toContain(`<a href="x" style="text-decoration: underline;">`);
  });

  it("applies utilities that wrap their selector in :where", async () => {
    const { css, body } = await compileEmailTailwind(`<div class="tw:space-y-2"><p>one</p><p>two</p></div>`, theme);
    expect(inlineStyles(css, body)).toContain(`<p style="margin-top: 0px; margin-bottom: 8px;">one</p>`);
  });

  it("doesn't treat the dark variant as an unknown class", async () => {
    const { css } = await compileEmailTailwind(`<div class="tw:p-2 tw:dark:hidden">x</div>`, theme);
    expect(css).not.toContain("display: none");
  });

  it("leaves everything other than class attributes unchanged", async () => {
    const bodyTag = `<body bgcolor="#fff">`;
    const codeSample = `<code>class="tw:not-a-real-class"</code>`;
    const { body } = await compileEmailTailwind(`${bodyTag}<div class="existing tw:p-2">${codeSample}</div></body>`, theme);
    expect(body).toBe(`${bodyTag}<div class="existing tw-p-2">${codeSample}</div></body>`);
  });
});
