import type { NextRequest } from "next/server";
import { GET as getResourceMetadata } from "../../route";

export async function GET(req: NextRequest) {
  return getResourceMetadata(req);
}
