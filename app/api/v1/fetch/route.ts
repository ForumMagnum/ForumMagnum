import type { NextRequest } from "next/server";
import { researchRequest } from "@/server/reading/http";

function handleRequest(req: NextRequest) {
  return researchRequest(req, "fetch");
}

export { handleRequest as GET, handleRequest as POST };
