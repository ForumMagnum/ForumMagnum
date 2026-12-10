import type { AgentApiOperation } from "./operation";
import { fetchOperation } from "./fetchOperation";
import { getCommentsOperation } from "./getCommentsOperation";
import { getUserOperation } from "./getUserOperation";
import { getTagOperation } from "./getTagOperation";

export const agentApiOperations: AgentApiOperation[] = [
  fetchOperation,
  getCommentsOperation,
  getUserOperation,
  getTagOperation,
];
