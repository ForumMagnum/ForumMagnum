import { randomId } from "@/lib/random";
import { getContextFromReqAndRes } from "@/server/vulcan-lib/apollo-server/context";
import { NextRequest, NextResponse } from "next/server";
import { $createTextNode } from "lexical";
import { $createIframeWidgetNode, type IframeWidgetNode } from "@/components/lexical/embeds/IframeWidgetEmbed/IframeWidgetNode";
import { DEFAULT_IFRAME_WIDGET_LAYOUT, isFloatWidth, type IframeWidgetLayout } from "@/lib/lexical/iframeWidgetLayout";
import { waitForProviderFlush, withMainDocEditorSession, authorizeAgentDraftAccess } from "../editorAgentUtil";

import { $resolveInsertionPoint } from "../insertBlock/route";
import { insertWidgetToolSchema, type InsertLocation } from "../toolSchemas";
import { captureException } from "@/lib/sentryWrapper";
import { captureAgentApiEvent, captureAgentApiFailure } from "../captureAgentAnalytics";

export interface InsertWidgetResult {
  inserted: boolean
  note: string
  widgetId?: string
  insertionIndex?: number
}

/**
 * A note for the agent when a widget was given a width that it can't be
 * shown at where it is. Must be called inside a Lexical read/update context.
 */
export function $getUnfloatableWidgetNote(widgetNode: IframeWidgetNode): string {
  return isFloatWidth(widgetNode.getLayout().width) && !widgetNode.canBeFloated()
    ? " It is inside another block, where a widget is always as wide as that block, so its width setting has no effect there."
    : "";
}

/**
 * The core Lexical update logic for inserting a widget. Exported so the
 * research-agent insert-widget route can reuse it. Must be called inside
 * an editor.update() callback.
 */
export function $insertWidgetInEditor({
  content,
  location,
  layout = DEFAULT_IFRAME_WIDGET_LAYOUT,
}: {
  content: string
  location: InsertLocation
  layout?: IframeWidgetLayout
}): InsertWidgetResult {
  const { point, reason } = $resolveInsertionPoint(location);
  if (!point) {
    return { inserted: false, note: reason ?? `No block starts with locator text: ${JSON.stringify(location)}` };
  }
  const { parent, index: insertionIndex } = point;

  const widgetId = randomId();
  const widgetNode = $createIframeWidgetNode(widgetId).setLayout(layout);
  widgetNode.append($createTextNode(content));

  parent.splice(insertionIndex, 0, [widgetNode]);
  return {
    inserted: true,
    note: `Inserted widget (id: ${widgetId}) at index ${insertionIndex}.${$getUnfloatableWidgetNote(widgetNode)}`,
    widgetId,
    insertionIndex,
  };
}

async function insertWidget({
  postId,
  token,
  content,
  location,
  layout,
}: {
  postId: string
  token: string
  content: string
  location: InsertLocation
  layout: IframeWidgetLayout
}): Promise<InsertWidgetResult> {
  return withMainDocEditorSession({
    postId,
    token,
    operationLabel: "InsertWidget",
    callback: async ({ editor, provider }) => {
      let result: InsertWidgetResult = { inserted: false, note: "No insertion performed." };

      await new Promise<void>((resolve) => {
        editor.update(() => {
          result = $insertWidgetInEditor({ content, location, layout });
        }, { onUpdate: resolve });
      });

      if (result.inserted) {
        await waitForProviderFlush(provider);
      }
      return result;
    },
  });
}

export async function POST(req: NextRequest) {
  const [body, context] = await Promise.all([
    req.json(),
    getContextFromReqAndRes({ req, isSSR: false }),
  ]);

  const parseResult = insertWidgetToolSchema.safeParse(body);
  if (!parseResult.success) {
    captureAgentApiEvent({ route: "insertWidget", postId: body?.postId, userId: context.currentUser?._id, status: "validation_error" });
    return NextResponse.json({ error: "Invalid request body", details: parseResult.error.format() }, { status: 400 });
  }

  const { postId, key, content, location, layout } = parseResult.data;

  try {
    const auth = await authorizeAgentDraftAccess({ route: "insertWidget", postId, context, linkSharingKey: key });
    if ("errorResponse" in auth) return auth.errorResponse;
    const { token } = auth;

    const result = await insertWidget({
      postId,
      token,
      content,
      location,
      layout,
    });

    captureAgentApiEvent({ route: "insertWidget", postId, userId: context.currentUser?._id, status: "success", operationResult: result.inserted ? "inserted" : "not_inserted" });
    return NextResponse.json({
      ok: true,
      postId,
      inserted: result.inserted,
      widgetId: result.widgetId ?? null,
      insertionIndex: result.insertionIndex ?? null,
      note: result.note,
      mode: "lexical-collaboration-insert-widget",
      requestId: randomId(),
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);
    captureException(error);
    captureAgentApiFailure("insertWidget", error, { postId, userId: context.currentUser?._id });
    return NextResponse.json(
      {
        error: "Failed to insert widget in collaborative draft",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
