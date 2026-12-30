import { defaultNotificationsView } from "@/lib/collections/notifications/views";
import Notifications from "@/server/collections/notifications/collection";
import { getUserFromReq } from "@/server/vulcan-lib/apollo-server/getUserFromReq";
import { NextResponse, type NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const currentUser = await getUserFromReq(req);
  if (!currentUser) {
    return new Response('{"error":"Unauthorized"}', { status: 401 });
  }

  const latestNotification = await Notifications.findOne({
    ...defaultNotificationsView({view: "default"}).selector,
    userId: currentUser._id,
  }, {
    sort: { createdAt: -1 },
  }, {
    createdAt: 1,
  });

  return NextResponse.json({ latestNotificationAt: latestNotification?.createdAt ?? null });
}
