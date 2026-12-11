import type { AgentApiOperation } from "./operation";
import { fetchOperation } from "./fetchOperation";
import { getCommentsOperation } from "./getCommentsOperation";
import { getUserOperation } from "./getUserOperation";
import { getTagOperation } from "./getTagOperation";
import { searchOperation } from "./searchOperation";

export const agentApiOperations: AgentApiOperation[] = [
  searchOperation,
  fetchOperation,
  getCommentsOperation,
  getUserOperation,
  getTagOperation,
];
