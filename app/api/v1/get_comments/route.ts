import type { NextRequest } from "next/server";
import { handleJsonRequest } from "@/server/jsonApi/http";

function handleRequest(req: NextRequest) {
  return handleJsonRequest(req, "get_comments");
}

export { handleRequest as GET, handleRequest as POST };
