import { NextRequest } from "next/server";
import { renderCollectionMarkdown } from "../collections/collectionMarkdownUtils";

export async function GET(req: NextRequest) {
  return await renderCollectionMarkdown(req, "rationality");
}
