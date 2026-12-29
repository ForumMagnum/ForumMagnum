import { NextResponse } from "next/server";

/**
 * Replaced by /api/latestNotification. Tabs still running an older version of
 * the client poll this every five seconds and refetch their notifications if
 * the count is nonzero, so give them an answer that's cheap and stops that.
 */
export function GET() {
  return NextResponse.json({ unreadNotificationCount: 0 });
}
