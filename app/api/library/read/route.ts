import ReadStatuses from "@/server/collections/readStatus/collection";
import { getUserFromReq } from "@/server/vulcan-lib/apollo-server/getUserFromReq";
import { filterNonnull } from "@/lib/utils/typeGuardUtils";
import { NextResponse, type NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const currentUser = await getUserFromReq(req);
  const readStatuses = currentUser
    ? await ReadStatuses.find({ userId: currentUser._id, isRead: true }, undefined, { postId: 1 }).fetch()
    : [];
  return NextResponse.json(
    { postIds: filterNonnull(readStatuses.map((readStatus) => readStatus.postId)) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
