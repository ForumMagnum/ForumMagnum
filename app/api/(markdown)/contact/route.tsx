import { getForumTypeForRequest } from "@/server/utils/requestUtil";
import { contactPostIdSetting } from "@/lib/instanceSettings";
import { NextRequest } from "next/server";
import { postMarkdownResponse } from "../post/postMarkdownUtils";

export async function GET(req: NextRequest) {
  const forumType = getForumTypeForRequest(req);
  return await postMarkdownResponse(req, `/api/post/${contactPostIdSetting.get(forumType)}`);
}
