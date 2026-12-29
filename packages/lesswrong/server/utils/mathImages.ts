import { TeX } from 'mathjax-full/js/input/tex.js';
import { SVG } from 'mathjax-full/js/output/svg.js';
import { type LiteAdaptor, liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { HTMLDocument } from 'mathjax-full/js/handlers/html/HTMLDocument.js';
import { AllPackages } from 'mathjax-full/js/input/tex/AllPackages.js';
import type { LiteDocument } from 'mathjax-full/js/adaptors/lite/Document';
import { LiteElement } from 'mathjax-full/js/adaptors/lite/Element.js';
import type { LiteText } from 'mathjax-full/js/adaptors/lite/Text';
import 'mathjax-full/js/util/entities/all.js';
import sharp from 'sharp';
import { cheerioParse } from './htmlUtil';

const exPx = 8;
const pixelRatio = 2;
const tagContainerWidthPx = 600;
const maxTexLength = 4000;
const maxImageDimensionPx = 4000;

const mathImageRoute = '/api/mathImage';

interface MathSvg {
  svg: string,
  widthPx: number,
  heightPx: number,
  verticalAlignPx: number,
}

let _mathjaxSvg: {
  adaptor: LiteAdaptor,
  document: HTMLDocument<LiteElement, LiteText, LiteDocument>,
  stylesheet: string,
} | null = null;

function getMathjaxSvg() {
  if (_mathjaxSvg) return _mathjaxSvg;
  const adaptor = liteAdaptor();
  const svgOutput = new SVG<LiteElement, LiteText, LiteDocument>({ fontCache: 'local' });
  const document = new HTMLDocument<LiteElement, LiteText, LiteDocument>(adaptor.parse('', 'text/html'), adaptor, {
    InputJax: new TeX({ packages: AllPackages }),
    OutputJax: svgOutput,
  });
  const stylesheet = adaptor.textContent(svgOutput.styleSheet(document));
  _mathjaxSvg = { adaptor, document, stylesheet };
  return _mathjaxSvg;
}

function parseExLength(value: string | null | undefined): number | null {
  const match = value ? /^(-?[\d.]+)ex$/.exec(value.trim()) : null;
  return match ? parseFloat(match[1]) : null;
}

function getStyleExLength(style: string, property: string): number | null {
  const match = new RegExp(`(?:^|;)\\s*${property}:\\s*(-?[\\d.]+ex)`).exec(style);
  return match ? parseExLength(match[1]) : null;
}

/**
 * MathJax's serializer only escapes double quotes in attribute values, and
 * doesn't escape the text of <title> elements, but TeX can put `&` and `<` into
 * both (eg in error messages and \href), which makes the SVG invalid XML.
 */
function makeSvgValidXml(adaptor: LiteAdaptor, svg: LiteElement) {
  for (const title of adaptor.tags(svg, 'title')) {
    adaptor.remove(title);
  }
  escapeXmlAttributes(adaptor, svg);
}

function escapeXmlAttributes(adaptor: LiteAdaptor, element: LiteElement) {
  for (const { name, value } of adaptor.allAttributes(element)) {
    adaptor.setAttribute(element, name, value.replace(/&/g, '&amp;').replace(/</g, '&lt;'));
  }
  for (const child of adaptor.childNodes(element)) {
    if (child instanceof LiteElement) {
      escapeXmlAttributes(adaptor, child);
    }
  }
}

/**
 * Render TeX to a standalone SVG using MathJax, sized in pixels so that it can
 * be rasterized. MathJax draws table rules, frames and error highlighting with
 * its stylesheet, so that's embedded in the SVG. Equations with a `\tag` are
 * rendered by MathJax with width="100%" and a min-width, so the min-width is
 * used as their width.
 */
function texToSvg(tex: string, display: boolean): MathSvg | null {
  if (tex.length > maxTexLength) return null;

  const { adaptor, document, stylesheet } = getMathjaxSvg();
  const container = document.convert(tex, {
    display,
    em: 2 * exPx,
    ex: exPx,
    containerWidth: tagContainerWidthPx,
  });
  const svg = adaptor.tags(container, 'svg')[0];
  if (!svg) {
    throw new Error(`MathJax did not produce an SVG element for equation: ${tex}`);
  }
  const style = adaptor.getAttribute(svg, 'style') ?? '';
  const widthEx = parseExLength(adaptor.getAttribute(svg, 'width')) ?? getStyleExLength(style, 'min-width');
  const heightEx = parseExLength(adaptor.getAttribute(svg, 'height'));
  if (widthEx === null || heightEx === null) {
    throw new Error(`Could not determine the size of the MathJax SVG for equation: ${tex}`);
  }

  const widthPx = Math.ceil(widthEx * exPx);
  const heightPx = Math.ceil(heightEx * exPx);
  if (widthPx > maxImageDimensionPx || heightPx > maxImageDimensionPx) return null;

  makeSvgValidXml(adaptor, svg);
  adaptor.append(svg, adaptor.node('style', {}, [adaptor.text(`<![CDATA[${stylesheet}]]>`)]));
  adaptor.setAttribute(svg, 'width', `${widthPx * pixelRatio}px`);
  adaptor.setAttribute(svg, 'height', `${heightPx * pixelRatio}px`);

  return {
    svg: adaptor.outerHTML(svg),
    widthPx,
    heightPx,
    verticalAlignPx: (getStyleExLength(style, 'vertical-align') ?? 0) * exPx,
  };
}

export async function renderTexToPng(tex: string, display: boolean): Promise<Buffer | null> {
  const mathSvg = texToSvg(tex, display);
  if (!mathSvg) return null;
  return await sharp(Buffer.from(mathSvg.svg)).png().toBuffer();
}

function getMathImageUrl(tex: string, display: boolean, siteUrl: string): string {
  const url = new URL(mathImageRoute, siteUrl);
  url.searchParams.set('tex', tex);
  url.searchParams.set('display', display ? '1' : '0');
  return url.toString();
}

/**
 * Replace server-rendered MathJax (CHTML) equations, which rely on custom
 * elements and stylesheets that email clients and feed readers can strip,
 * with images of the equations.
 */
export function replaceMathWithImages(html: string, siteUrl: string): string {
  if (!html.includes('<mjx-container')) return html;

  const $ = cheerioParse(html);
  const containers = $('mjx-container[aria-label]');
  if (containers.length === 0) {
    return html;
  }

  containers.each((_, element) => {
    const container = $(element);
    const tex = container.attr('aria-label') ?? '';
    const display = container.attr('display') === 'true';
    const mathSvg = texToSvg(tex, display);
    if (!mathSvg) return;

    const img = $('<img>').attr({
      src: getMathImageUrl(tex, display, siteUrl),
      alt: tex,
      width: String(mathSvg.widthPx),
      height: String(mathSvg.heightPx),
    });

    if (display) {
      img.attr('style', 'max-width: 100%; height: auto;');
      container.replaceWith($('<span style="display: block; text-align: center; margin: 1em 0;"></span>').append(img));
    } else {
      img.attr('style', `vertical-align: ${mathSvg.verticalAlignPx.toFixed(2)}px;`);
      container.replaceWith(img);
    }
  });

  if ($('mjx-container').length === 0) {
    $('style').filter((_, style) => $(style).html()?.includes('mjx-container') ?? false).remove();
  }
  return $.html();
}
