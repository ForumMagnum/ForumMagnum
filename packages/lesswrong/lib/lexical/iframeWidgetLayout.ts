import { CENTRAL_COLUMN_WIDTH } from '@/components/posts/PostsPage/constants';

/**
 * The version of the widget API that newly created widgets are written
 * against. It is stored on each widget when it's created; a widget with no
 * stored version is version 1.
 *
 * This should usually not be bumped. A new version is only for a change that
 * would alter how existing widgets look or behave, as the root-element
 * defaults that version 2 introduced would have. Things a widget can ignore
 * (new CSS variables, new messages) are given to every version instead.
 */
export const CURRENT_IFRAME_WIDGET_API_VERSION = 2;
export const LEGACY_IFRAME_WIDGET_API_VERSION = 1;

export const IFRAME_WIDGET_FLOAT_WIDTHS = [50, 38, 33, 25] as const;
export type IframeWidgetFloatWidth = typeof IFRAME_WIDGET_FLOAT_WIDTHS[number];
export const IFRAME_WIDGET_FULL_WIDTH = 100 as const;
export type IframeWidgetWidth = typeof IFRAME_WIDGET_FULL_WIDTH | IframeWidgetFloatWidth;
export const IFRAME_WIDGET_WIDTHS: readonly IframeWidgetWidth[] = [IFRAME_WIDGET_FULL_WIDTH, ...IFRAME_WIDGET_FLOAT_WIDTHS];

export const IFRAME_WIDGET_SIDES = ['left', 'right'] as const;
export type IframeWidgetSide = typeof IFRAME_WIDGET_SIDES[number];

/**
 * Where a widget sits in the text column. A widget narrower than the column
 * is floated to `side`, with the text after it wrapping around it; `side` is
 * kept, but has no effect, while the widget is full width.
 */
export interface IframeWidgetLayout {
  width: IframeWidgetWidth,
  side: IframeWidgetSide,
}

export const DEFAULT_IFRAME_WIDGET_LAYOUT: IframeWidgetLayout = { width: IFRAME_WIDGET_FULL_WIDTH, side: 'right' };

export const IFRAME_WIDGET_WIDTH_ATTRIBUTE = 'data-widget-width';
export const IFRAME_WIDGET_SIDE_ATTRIBUTE = 'data-widget-side';
export const IFRAME_WIDGET_API_VERSION_ATTRIBUTE = 'data-widget-api-version';

/** The class of the empty block that makes what follows it start below a floated widget. */
export const IFRAME_WIDGET_CLEAR_CLASS = 'iframe-widget-clear';

/**
 * Space between a floated widget and the text beside it. A list beside a
 * widget on the left has its markers in this space.
 */
export const IFRAME_WIDGET_FLOAT_GUTTER = 28;
const MIN_TEXT_WIDTH_BESIDE_WIDGET = 300;
const MIN_FLOATED_WIDGET_WIDTH = 150;

export function isFloatWidth(width: IframeWidgetWidth): width is IframeWidgetFloatWidth {
  return width !== IFRAME_WIDGET_FULL_WIDTH;
}

export function parseIframeWidgetWidth(value: string | null | undefined): IframeWidgetWidth | null {
  return IFRAME_WIDGET_WIDTHS.find((width) => String(width) === value) ?? null;
}

export function parseIframeWidgetSide(value: string | null | undefined): IframeWidgetSide | null {
  return IFRAME_WIDGET_SIDES.find((side) => side === value) ?? null;
}

export function parseIframeWidgetApiVersion(value: string | null | undefined): number | null {
  if (!value || !/^[1-9]\d{0,3}$/.test(value)) {
    return null;
  }
  return Number(value);
}

/**
 * The attributes that carry a widget's layout and API version in HTML, on the
 * editor's exported iframe and on the published placeholder. Defaults are
 * left out, so a full-width version 1 widget has none.
 */
export function getIframeWidgetHtmlAttributes(layout: IframeWidgetLayout, apiVersion: number): Record<string, string> {
  return {
    ...(apiVersion !== LEGACY_IFRAME_WIDGET_API_VERSION && { [IFRAME_WIDGET_API_VERSION_ATTRIBUTE]: String(apiVersion) }),
    ...(isFloatWidth(layout.width) && {
      [IFRAME_WIDGET_WIDTH_ATTRIBUTE]: String(layout.width),
      [IFRAME_WIDGET_SIDE_ATTRIBUTE]: layout.side,
    }),
  };
}

export interface WidgetFenceInfo {
  widgetId: string,
  layout: IframeWidgetLayout,
  apiVersion: number,
}

const WIDGET_FENCE_INFO_PATTERN = /^widget\[([^\]]*)\]((?:\s+\w+=\w+)*)$/;
const WIDGET_FENCE_SETTING_PATTERN = /(\w+)=(\w+)/g;

/**
 * The info string of the fenced code block that stands for a widget in the
 * markdown given to AI agents, like `widget[abc123] width=38 side=right`.
 * Settings are left out when they have the value a new widget would get.
 */
export function formatWidgetFenceInfo({ widgetId, layout, apiVersion }: WidgetFenceInfo): string {
  const settings = [
    ...(isFloatWidth(layout.width) ? [`width=${layout.width}`, `side=${layout.side}`] : []),
    ...(apiVersion !== CURRENT_IFRAME_WIDGET_API_VERSION ? [`apiVersion=${apiVersion}`] : []),
  ];
  return [`widget[${widgetId}]`, ...settings].join(' ');
}

function parseWidgetFenceSetting(info: WidgetFenceInfo, name: string, value: string): WidgetFenceInfo | { error: string } {
  switch (name) {
    case 'width': {
      const width = parseIframeWidgetWidth(value);
      return width ? { ...info, layout: { ...info.layout, width } } : { error: `A widget's width must be one of ${IFRAME_WIDGET_WIDTHS.join(', ')}.` };
    }
    case 'side': {
      const side = parseIframeWidgetSide(value);
      return side ? { ...info, layout: { ...info.layout, side } } : { error: `A widget's side must be one of ${IFRAME_WIDGET_SIDES.join(', ')}.` };
    }
    case 'apiVersion': {
      const apiVersion = parseIframeWidgetApiVersion(value);
      return apiVersion && apiVersion <= CURRENT_IFRAME_WIDGET_API_VERSION
        ? { ...info, apiVersion }
        : { error: `A widget's apiVersion must be from ${LEGACY_IFRAME_WIDGET_API_VERSION} to ${CURRENT_IFRAME_WIDGET_API_VERSION}.` };
    }
    default:
      return { error: `Unrecognized widget setting ${JSON.stringify(name)}.` };
  }
}

/**
 * Parses a fenced code block's info string as that of a widget (see
 * `formatWidgetFenceInfo`). Returns null if it isn't one, and an error if it
 * is but has a setting that can't be used.
 */
export function parseWidgetFenceInfo(fenceInfo: string): WidgetFenceInfo | { error: string } | null {
  const match = WIDGET_FENCE_INFO_PATTERN.exec(fenceInfo.trim());
  if (!match) {
    return null;
  }
  const initialInfo: WidgetFenceInfo = {
    widgetId: match[1].trim(),
    layout: DEFAULT_IFRAME_WIDGET_LAYOUT,
    apiVersion: CURRENT_IFRAME_WIDGET_API_VERSION,
  };
  return Array.from(match[2].matchAll(WIDGET_FENCE_SETTING_PATTERN)).reduce<WidgetFenceInfo | { error: string }>(
    (info, [_setting, name, value]) => 'error' in info ? info : parseWidgetFenceSetting(info, name, value),
    initialInfo,
  );
}

export function getIframeWidgetLayoutFromAttributes(getAttribute: (name: string) => string | null | undefined): IframeWidgetLayout {
  return {
    width: parseIframeWidgetWidth(getAttribute(IFRAME_WIDGET_WIDTH_ATTRIBUTE)) ?? DEFAULT_IFRAME_WIDGET_LAYOUT.width,
    side: parseIframeWidgetSide(getAttribute(IFRAME_WIDGET_SIDE_ATTRIBUTE)) ?? DEFAULT_IFRAME_WIDGET_LAYOUT.side,
  };
}

export function getIframeWidgetApiVersionFromAttributes(getAttribute: (name: string) => string | null | undefined): number {
  return parseIframeWidgetApiVersion(getAttribute(IFRAME_WIDGET_API_VERSION_ATTRIBUTE)) ?? LEGACY_IFRAME_WIDGET_API_VERSION;
}

/**
 * The narrowest text column in which a widget of this width is floated. In a
 * narrower one, either the widget or the text beside it would be too narrow,
 * so the widget is centered on a row of its own instead.
 */
export function getMinColumnWidthToFloat(width: IframeWidgetFloatWidth): number {
  const fraction = width / 100;
  return Math.ceil(Math.max(
    MIN_FLOATED_WIDGET_WIDTH / fraction,
    (MIN_TEXT_WIDTH_BESIDE_WIDGET + IFRAME_WIDGET_FLOAT_GUTTER) / (1 - fraction),
  ));
}

/**
 * The width of a widget of this fractional width in a full-width post column,
 * which is also the most it's given when it's too narrow to be floated.
 */
export function getFloatedWidgetWidthInWideColumn(width: IframeWidgetFloatWidth): number {
  return Math.round(CENTRAL_COLUMN_WIDTH * width / 100);
}
