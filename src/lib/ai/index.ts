import "server-only";
import { gemini } from "./gemini";
import { mock } from "./mock";
import type { AIProvider } from "./types";

export function getAI(): AIProvider {
  // Le fournisseur factice n'est utilisable que si on l'autorise explicitement (tests automatiques).
  if (process.env.AI_PROVIDER === "mock" && process.env.ALLOW_MOCK_AI === "1") return mock;
  return gemini;
}
export * from "./types";
