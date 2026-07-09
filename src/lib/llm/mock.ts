import { BriefFields, BriefFieldKey, ClientData } from "../types";
import { LlmClient } from "./types";

/**
 * Deterministic mock LLM. Used automatically when ANTHROPIC_API_KEY is absent.
 * Grounds every output in the provided client data so the demo flow is meaningful
 * and testable without live model calls.
 */
export class MockLlmClient implements LlmClient {
  readonly name = "mock";

  async generateBrief({ client }: { client: ClientData }): Promise<BriefFields> {
    const { profile } = client;
    const conservative = /low|conservative/i.test(profile.riskTolerance);
    const aggressive = /high|aggressive|growth/i.test(profile.riskTolerance);

    const equity = aggressive ? 80 : conservative ? 30 : 55;
    const fixedIncome = aggressive ? 15 : conservative ? 60 : 35;
    const cash = 100 - equity - fixedIncome;

    const allocation = `Recommended target allocation: ${equity}% equities, ${fixedIncome}% fixed income, ${cash}% cash. This reflects a ${profile.riskTolerance.toLowerCase()} risk profile${
      profile.timeHorizonYears ? ` over a ${profile.timeHorizonYears}-year horizon` : ""
    }.`;

    const products = aggressive
      ? "Core global equity index fund, a diversified emerging-markets sleeve, and a short-duration bond fund for stability."
      : conservative
        ? "Investment-grade bond ladder, a broad equity index fund for measured growth, and a money-market fund for liquidity."
        : "Balanced global equity index fund, an aggregate bond fund, and a money-market fund for near-term liquidity.";

    const notes = `Draft grounded in the ${profile.name} meeting. Goals: ${profile.goals}. Existing holdings considered: ${profile.existingHoldings}. Meeting note highlights: ${client.meetingNotes.notes}`;

    return { allocation, products, notes };
  }

  async editField({
    currentValue,
    instruction,
  }: {
    field: BriefFieldKey;
    currentValue: string;
    instruction: string;
    context: { clientName: string };
  }): Promise<string> {
    // Deterministic, single-field transformation that visibly reflects the instruction
    // while leaving the semantics of the original value intact.
    return `${currentValue}\n\n[Revised per advisor instruction — "${instruction}"]`;
  }
}
