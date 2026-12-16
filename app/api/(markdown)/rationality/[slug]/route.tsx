import { NextRequest } from "next/server";
import { renderCollectionPostMarkdownBySlug } from "../../collections/collectionPostMarkdownUtils";

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return await renderCollectionPostMarkdownBySlug(req, slug, "rationality");
}
