import Anthropic from "@anthropic-ai/sdk";
import {
  BriefFields,
  BriefFieldKey,
  ClientData,
  briefFieldsSchema,
  BRIEF_FIELD_LABELS,
} from "../types";
import { LlmClient } from "./types";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5-20250929";

/**
 * Live Claude client. Uses structured output via tool use for BOTH call types.
 * Generation and single-field editing are distinct tools with distinct prompts;
 * they never share a general-purpose "edit the brief" tool.
 */
export class AnthropicLlmClient implements LlmClient {
  readonly name = "anthropic";
  private client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async generateBrief({ client }: { client: ClientData }): Promise<BriefFields> {
    const tool: Anthropic.Tool = {
      name: "emit_brief",
      description:
        "Emit the structured investment proposal draft. All fields must be grounded strictly in the provided client data.",
      input_schema: {
        type: "object",
        properties: {
          allocation: { type: "string", description: "Recommended asset allocation." },
          products: { type: "string", description: "Specific product options." },
          notes: { type: "string", description: "Supporting notes and rationale." },
        },
        required: ["allocation", "products", "notes"],
      },
    };

    const response = await this.client.messages.create({
      model: MODEL,
      max_tokens: 1500,
      tools: [tool],
      tool_choice: { type: "tool", name: "emit_brief" },
      system:
        "You are an assistant to a licensed financial advisor. Draft a client investment proposal grounded ONLY in the supplied client data. Do not invent client facts, figures, or holdings that are not derivable from the provided data. Emit your answer via the emit_brief tool.",
      messages: [
        {
          role: "user",
          content: `Client data (JSON):\n${JSON.stringify(client, null, 2)}`,
        },
      ],
    });

    return briefFieldsSchema.parse(extractToolInput(response, "emit_brief"));
  }

  async editField({
    field,
    currentValue,
    instruction,
    context,
  }: {
    field: BriefFieldKey;
    currentValue: string;
    instruction: string;
    context: { clientName: string };
  }): Promise<string> {
    const tool: Anthropic.Tool = {
      name: "emit_field",
      description: `Emit the revised value for the single "${BRIEF_FIELD_LABELS[field]}" field only.`,
      input_schema: {
        type: "object",
        properties: {
          value: { type: "string", description: "The revised value for this one field." },
        },
        required: ["value"],
      },
    };

    const response = await this.client.messages.create({
      model: MODEL,
      max_tokens: 1000,
      tools: [tool],
      tool_choice: { type: "tool", name: "emit_field" },
      system:
        `You are editing exactly ONE field of an investment proposal for client ${context.clientName}. ` +
        `Apply the advisor's instruction to the "${BRIEF_FIELD_LABELS[field]}" field and return only its revised value via emit_field. ` +
        "Do not reference or modify any other field.",
      messages: [
        {
          role: "user",
          content: `Current "${BRIEF_FIELD_LABELS[field]}" value:\n${currentValue}\n\nAdvisor instruction:\n${instruction}`,
        },
      ],
    });

    const input = extractToolInput(response, "emit_field") as { value: unknown };
    if (typeof input.value !== "string") {
      throw new Error("Claude did not return a string field value");
    }
    return input.value;
  }
}

function extractToolInput(
  response: Anthropic.Message,
  toolName: string,
): Record<string, unknown> {
  for (const block of response.content) {
    if (block.type === "tool_use" && block.name === toolName) {
      return block.input as Record<string, unknown>;
    }
  }
  throw new Error(`Claude response did not include tool_use for ${toolName}`);
}
