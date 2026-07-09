import { LlmClient } from "./types";
import { MockLlmClient } from "./mock";
import { AnthropicLlmClient } from "./anthropic";

export type { LlmClient } from "./types";

/**
 * Returns the live Claude client when ANTHROPIC_API_KEY is present, otherwise the
 * deterministic mock. Missing keys degrade gracefully — the app never crashes.
 */
export function createLlmClient(): LlmClient {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (apiKey) {
    return new AnthropicLlmClient(apiKey);
  }
  return new MockLlmClient();
}
