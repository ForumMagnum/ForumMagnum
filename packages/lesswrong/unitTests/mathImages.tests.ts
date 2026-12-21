import { replaceMathWithImages } from "@/server/utils/mathImages";

describe("replaceMathWithImages", () => {
  it("removes only the MathJax stylesheet after replacing the equations", () => {
    const html = '<style>p { color: red; }</style><p><style>mjx-container[jax="CHTML"] { line-height: 0; }</style>'
      + '<mjx-container jax="CHTML" aria-label="x^2"><mjx-math></mjx-math></mjx-container></p>';
    const result = replaceMathWithImages(html, "https://www.lesswrong.com");

    expect(result).toContain('<img src="https://www.lesswrong.com/api/mathImage?tex=x%5E2&amp;display=0"');
    expect(result).not.toContain("mjx-container");
    expect(result).toContain("<style>p { color: red; }</style>");
  });
});
