import {
  IFRAME_WIDGET_CLEAR_CLASS,
  IFRAME_WIDGET_FLOAT_GUTTER,
  IFRAME_WIDGET_FLOAT_WIDTHS,
  IFRAME_WIDGET_SIDES,
  IFRAME_WIDGET_SIDE_ATTRIBUTE,
  IFRAME_WIDGET_WIDTH_ATTRIBUTE,
  getFloatedWidgetWidthInWideColumn,
  getMinColumnWidthToFloat,
  type IframeWidgetFloatWidth,
  type IframeWidgetSide,
} from '@/lib/lexical/iframeWidgetLayout';
import { getClassName } from '@/lib/jssStyles';
import type { SpoilerBlockStyles } from '@/components/contents/SpoilerBlock';

/**
 * Layout for iframe widgets that are narrower than the text column, and for
 * the blocks that come after them. The same rules style a published document
 * and the Lexical editor, whose DOM differs, so each rule is written once
 * against a `WidgetFloatView` and emitted for each of them.
 *
 * A widget with a fractional width is floated to one side when the column is
 * wide enough to leave readable text beside it, and is otherwise centered on
 * a row of its own. Everything here is plain CSS, so that it holds in
 * server-rendered pages and in every place a document is shown.
 *
 * The rules are global ones, for use under `@global` in the styles of the
 * component that renders widgets in each view.
 */

interface NestedStyles {
  [property: string]: string | number | NestedStyles,
}
type StyleRules = Record<string, NestedStyles>;

/**
 * How many elements after a widget the rules for one side of it reach. CSS
 * has no way to say "up to the next widget", so those selectors are built
 * up one element at a time.
 */
const MAX_ELEMENTS_BESIDE_WIDGET = 12;

interface WidgetFloatView {
  /** Any widget, whatever its layout. */
  widget: string,
  /**
   * The element whose children are the document's top-level blocks, if this
   * view's DOM has a way to select it.
   */
  column: string | null,
  /**
   * A widget with a fractional width, in the state where it is laid out as
   * one, as a child of the column.
   */
  fractionalWidgetInColumn: string,
  /**
   * An element this view's DOM has between a widget and the block after it,
   * which keeps their margins from collapsing as they do without it.
   */
  separatorAfterWidget: string | null,
  /** Blocks that start below a widget rather than beside it. */
  clearingBlocks: string[],
  /** Blocks with a border or background of their own, which can't wrap around a widget. */
  boxBlocks: string[],
  /**
   * Blocks whose decoration is on their left edge. Beside a widget on the
   * right they wrap like text; beside one on the left they are a box.
   */
  leftDecoratedBlocks: string[],
  listItems: string,
  /** Blocks that go beside a widget only if they fit there without being squeezed. */
  unsqueezableBlocks: UnsqueezableBlock[],
}

/** A block that is a box of its own already: a table, or something that scrolls sideways. */
interface UnsqueezableBlock {
  selector: string,
  /** The width the block needs: that of its longest line, or of its narrowest layout. */
  neededWidth: 'max-content' | 'min-content',
  /** Whether the block has a width of its own, which has to be replaced for it to fill the room beside a widget. */
  hasOwnWidth: boolean,
}

const EMBED_CLASSES = [
  'youtube-preview', 'metaculus-preview', 'manifold-preview', 'neuronpedia-preview',
  'calendly-preview', 'strawpoll-embed', 'metaforecast-preview', 'owid-preview',
  'estimaker-preview', 'viewpoints-preview', 'lwartifacts-preview', 'thoughtSaverFrameWrapper',
  'elicit-binary-prediction',
];

const readerView: WidgetFloatView = {
  widget: '.iframe-widget',
  column: null,
  fractionalWidgetInColumn: `.iframe-widget[${IFRAME_WIDGET_WIDTH_ATTRIBUTE}]`,
  separatorAfterWidget: null,
  clearingBlocks: ['h1', 'h2', 'hr', '.footnotes', 'figure.media', ...EMBED_CLASSES.map((embedClass) => `.${embedClass}`)],
  boxBlocks: [`.${getClassName<SpoilerBlockStyles>("SpoilerBlock", "root")}`],
  leftDecoratedBlocks: ['blockquote', '.detailsBlock'],
  listItems: ':is(ul, ol) li',
  unsqueezableBlocks: [
    { selector: 'pre.code-block', neededWidth: 'max-content', hasOwnWidth: false },
    { selector: 'table', neededWidth: 'min-content', hasOwnWidth: true },
  ],
};

const editorView: WidgetFloatView = {
  widget: '.iframe-widget-code',
  column: '[data-lexical-editor]',
  fractionalWidgetInColumn: `.iframe-widget-code.iframe-widget-preview-mode[${IFRAME_WIDGET_WIDTH_ATTRIBUTE}]`,
  separatorAfterWidget: '.sentinel-paragraph',
  clearingBlocks: ['h1', 'h2', 'hr', '.footnote-section', '[data-lexical-decorator]:has(iframe)', '.elicit-binary-prediction-wrapper'],
  boxBlocks: ['.spoilers'],
  leftDecoratedBlocks: ['blockquote', '.detailsBlock'],
  listItems: ':is(ul, ol) li',
  unsqueezableBlocks: [
    { selector: '.code-block:not(.iframe-widget-code)', neededWidth: 'max-content', hasOwnWidth: false },
    { selector: '.table-scrollable-wrapper', neededWidth: 'min-content', hasOwnWidth: false },
  ],
};

const fractionalWidget = (view: WidgetFloatView) =>
  view.column ? `${view.column} > ${view.fractionalWidgetInColumn}` : view.fractionalWidgetInColumn;

const widgetWithLayout = (view: WidgetFloatView, width: IframeWidgetFloatWidth, side: IframeWidgetSide) =>
  `${fractionalWidget(view)}[${IFRAME_WIDGET_WIDTH_ATTRIBUTE}="${width}"][${IFRAME_WIDGET_SIDE_ATTRIBUTE}="${side}"]`;

const widgetOnSide = (view: WidgetFloatView, side: IframeWidgetSide) =>
  `${fractionalWidget(view)}[${IFRAME_WIDGET_SIDE_ATTRIBUTE}="${side}"]`;

/**
 * A floated widget starts level with the top of the block after it. These
 * margins bring its top down to that block's first line of text, and keep
 * the text that wraps under it clear of its bottom edge.
 */
const FLOATED_WIDGET_MARGIN_TOP = 6;
const FLOATED_WIDGET_MARGIN_BOTTOM = 10;

function getRulesForLayout(view: WidgetFloatView, width: IframeWidgetFloatWidth, side: IframeWidgetSide): StyleRules {
  const whenFloated = `@container (width >= ${getMinColumnWidthToFloat(width)}px)`;
  const widget = widgetWithLayout(view, width, side);
  return {
    [widget]: {
      maxWidth: getFloatedWidgetWidthInWideColumn(width),
      marginLeft: 'auto',
      marginRight: 'auto',
      [whenFloated]: {
        float: side,
        width: `${width}%`,
        maxWidth: 'none',
        marginTop: FLOATED_WIDGET_MARGIN_TOP,
        marginBottom: FLOATED_WIDGET_MARGIN_BOTTOM,
        marginLeft: side === 'right' ? IFRAME_WIDGET_FLOAT_GUTTER : 0,
        marginRight: side === 'left' ? IFRAME_WIDGET_FLOAT_GUTTER : 0,
      },
    },
    ...(view.separatorAfterWidget && {
      [`${widget} + ${view.separatorAfterWidget} + *`]: {
        [whenFloated]: {
          marginTop: 0,
        },
      },
    }),
  };
}

function getWidgetLayoutRules(view: WidgetFloatView): StyleRules {
  const rulesByLayout = IFRAME_WIDGET_FLOAT_WIDTHS.flatMap((width) =>
    IFRAME_WIDGET_SIDES.map((side) => getRulesForLayout(view, width, side))
  );
  return {
    [`${view.widget}, .${IFRAME_WIDGET_CLEAR_CLASS}`]: {
      clear: 'both',
    },
    [`${view.column ?? ''}:has(> ${view.fractionalWidgetInColumn})`]: {
      containerType: 'inline-size',
    },
    ...Object.assign({}, ...rulesByLayout),
  };
}

/**
 * Selects a widget on this side, and each of the `distance` elements after
 * it for as long as none of them is another widget.
 */
function widgetAndElementsAfter(view: WidgetFloatView, side: IframeWidgetSide, distance: number): string {
  const widget = widgetOnSide(view, side);
  if (distance === 0) {
    return widget;
  }
  return `:is(${widget}, ${widgetAndElementsAfter(view, side, distance - 1)} + :not(${view.widget}))`;
}

/**
 * Selects the blocks matching `block` that come after a widget on this side,
 * with no other widget in between.
 */
const blocksAfterWidgetOnSide = (view: WidgetFloatView, side: IframeWidgetSide, block: string) =>
  `${widgetAndElementsAfter(view, side, MAX_ELEMENTS_BESIDE_WIDGET - 1)} + ${block}`;

const blocksAfterAnyFractionalWidget = (view: WidgetFloatView, blocks: string[]) =>
  `${fractionalWidget(view)} ~ :is(${blocks.join(', ')})`;

const BOX_BESIDE_WIDGET: NestedStyles = {
  display: 'flow-root',
};

/**
 * `calc-size()` is what lets a block's own content width be used as its
 * minimum width while still capping it at the width of the column. Where it
 * isn't supported (Firefox and Safari, as of 2026), these blocks start below
 * the widget instead, so that a widget never squeezes them.
 */
const CAN_USE_CONTENT_WIDTH = '@supports (min-width: calc-size(max-content, size)) and (width: stretch)';
const CANNOT_USE_CONTENT_WIDTH = '@supports not ((min-width: calc-size(max-content, size)) and (width: stretch))';

function getUnsqueezableBlockRules(view: WidgetFloatView): StyleRules {
  const rules = view.unsqueezableBlocks.map(({ selector, neededWidth, hasOwnWidth }): StyleRules => ({
    [`${fractionalWidget(view)} ~ ${selector}`]: {
      [CAN_USE_CONTENT_WIDTH]: {
        minWidth: `calc-size(${neededWidth}, min(size, 100%))`,
        ...(hasOwnWidth && { width: 'stretch' }),
      },
      [CANNOT_USE_CONTENT_WIDTH]: {
        clear: 'both',
      },
    },
  }));
  return Object.assign({}, ...rules);
}

function getNeighbourRules(view: WidgetFloatView): StyleRules {
  return {
    ...getUnsqueezableBlockRules(view),
    [blocksAfterAnyFractionalWidget(view, view.clearingBlocks)]: {
      clear: 'both',
    },
    [blocksAfterAnyFractionalWidget(view, view.boxBlocks)]: BOX_BESIDE_WIDGET,
    [blocksAfterWidgetOnSide(view, 'left', `:is(${view.leftDecoratedBlocks.join(', ')})`)]: BOX_BESIDE_WIDGET,
    // `display: flow-root list-item` would do this without side effects, but
    // Safari doesn't support it.
    [blocksAfterWidgetOnSide(view, 'left', view.listItems)]: {
      contain: 'layout',
    },
    // A list item that is a box holds in the bottom margin of the last item
    // of a list nested in it, which otherwise collapses with its own.
    [blocksAfterWidgetOnSide(view, 'left', `${view.listItems} > :is(ul, ol) > li:last-child`)]: {
      marginBottom: 0,
    },
  };
}

const getWidgetFloatStyles = (view: WidgetFloatView): StyleRules => ({
  ...getWidgetLayoutRules(view),
  ...getNeighbourRules(view),
});

export const getReaderIframeWidgetFloatStyles = () => getWidgetFloatStyles(readerView);
export const getEditorIframeWidgetFloatStyles = () => getWidgetFloatStyles(editorView);
