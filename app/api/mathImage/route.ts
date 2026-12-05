import type { NextRequest } from "next/server";
import { renderTexToPng } from "@/server/emails/mathImages";

export async function GET(req: NextRequest) {
  const tex = req.nextUrl.searchParams.get("tex");
  const display = req.nextUrl.searchParams.get("display") === "1";
  if (!tex) {
    return new Response("Missing tex parameter", { status: 400 });
  }

  const png = await renderTexToPng(tex, display);
  if (!png) {
    return new Response("Equation is too large to render", { status: 400 });
  }

  return new Response(new Uint8Array(png), {
    headers: {
      "content-type": "image/png",
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
