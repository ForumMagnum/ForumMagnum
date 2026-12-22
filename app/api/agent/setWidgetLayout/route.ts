import { getContextFromReqAndRes } from "@/server/vulcan-lib/apollo-server/context";
import { NextRequest, NextResponse } from "next/server";
import type { IframeWidgetLayout } from "@/lib/lexical/iframeWidgetLayout";
import { waitForProviderFlush, withMainDocEditorSession, authorizeAgentDraftAccess } from "../editorAgentUtil";

import { $findWidgetNodesById } from "../textIndexQuoteLocator";
import { $getUnfloatableWidgetNote } from "../insertWidget/route";
import { setWidgetLayoutToolSchema } from "../toolSchemas";
import { captureException } from "@/lib/sentryWrapper";
import { captureAgentApiEvent, captureAgentApiFailure } from "../captureAgentAnalytics";

interface SetWidgetLayoutResult {
  updated: boolean
  widgetFound: boolean
  note: string
}

function $setWidgetLayoutInEditor(widgetId: string, layout: IframeWidgetLayout): SetWidgetLayoutResult {
  const widgetNodes = $findWidgetNodesById(widgetId);
  if (widgetNodes.length === 0) {
    return { updated: false, widgetFound: false, note: `Widget with id ${widgetId} was not found.` };
  }
  if (widgetNodes.length > 1) {
    return { updated: false, widgetFound: true, note: `Ambiguous widget id: ${widgetNodes.length} widgets have id ${widgetId}.` };
  }
  const widgetNode = widgetNodes[0].setLayout(layout);
  return { updated: true, widgetFound: true, note: `Set the widget's layout.${$getUnfloatableWidgetNote(widgetNode)}` };
}

function getOperationResult(result: SetWidgetLayoutResult): string {
  if (!result.widgetFound) {
    return "widget_not_found";
  }
  return result.updated ? "updated" : "not_updated";
}

async function setWidgetLayout({ postId, token, widgetId, layout }: {
  postId: string
  token: string
  widgetId: string
  layout: IframeWidgetLayout
}): Promise<SetWidgetLayoutResult> {
  return withMainDocEditorSession({
    postId,
    token,
    operationLabel: "SetWidgetLayout",
    callback: async ({ editor, provider }) => {
      let result: SetWidgetLayoutResult = { updated: false, widgetFound: false, note: "No layout change performed." };

      await new Promise<void>((resolve) => {
        editor.update(() => {
          result = $setWidgetLayoutInEditor(widgetId, layout);
        }, { onUpdate: resolve });
      });

      if (result.updated) {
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

  const parseResult = setWidgetLayoutToolSchema.safeParse(body);
  if (!parseResult.success) {
    captureAgentApiEvent({ route: "setWidgetLayout", postId: body?.postId, userId: context.currentUser?._id, agentName: body?.agentName, status: "validation_error" });
    return NextResponse.json({ error: "Invalid request body", details: parseResult.error.format() }, { status: 400 });
  }

  const { postId, key, agentName, widgetId, layout } = parseResult.data;

  try {
    const auth = await authorizeAgentDraftAccess({ route: "setWidgetLayout", postId, context, linkSharingKey: key, agentName });
    if ("errorResponse" in auth) return auth.errorResponse;
    const { token } = auth;

    const result = await setWidgetLayout({ postId, token, widgetId, layout });

    captureAgentApiEvent({ route: "setWidgetLayout", postId, userId: context.currentUser?._id, agentName, status: "success", operationResult: getOperationResult(result) });
    return NextResponse.json({
      ok: true,
      postId,
      widgetId,
      updated: result.updated,
      widgetFound: result.widgetFound,
      note: result.note,
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);
    captureException(error);
    captureAgentApiFailure("setWidgetLayout", error, { postId, userId: context.currentUser?._id, agentName });
    return NextResponse.json(
      {
        error: "Failed to set widget layout in collaborative draft",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
