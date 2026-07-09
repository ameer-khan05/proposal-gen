import { BriefFields, BriefFieldKey, ClientData } from "../types";

export interface LlmClient {
  /** Human-readable identifier, useful for surfacing which engine ran (mock vs live). */
  readonly name: string;

  /**
   * Full-brief generation. Produces a complete structured draft grounded in client data.
   * MUST return structured fields (no freeform parsing).
   */
  generateBrief(input: { client: ClientData }): Promise<BriefFields>;

  /**
   * Single-field edit. Receives ONLY the selected field's current value, the advisor's
   * natural-language instruction, and minimal context. MUST return only the updated value
   * for that one field.
   */
  editField(input: {
    field: BriefFieldKey;
    currentValue: string;
    instruction: string;
    context: { clientName: string };
  }): Promise<string>;
}
