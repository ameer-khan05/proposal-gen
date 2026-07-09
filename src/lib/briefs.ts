import { createLlmClient } from "./llm";
import { createSalesforceClient } from "./salesforce";
import {
  createBrief,
  getBrief,
  applyFieldEdit,
  approveBrief,
} from "./db";
import { Brief, BriefFieldKey, ClientData } from "./types";

/**
 * Generate a new draft brief for a client. Reads client data live from Salesforce
 * at generation time, then produces a structured draft via the LLM. The brief is
 * persisted at version 1 with status "draft".
 */
export async function generateBriefForClient(clientId: string): Promise<{
  brief: Brief;
  client: ClientData;
}> {
  const salesforce = createSalesforceClient();
  const llm = createLlmClient();

  const client = await salesforce.getClientData(clientId);
  const fields = await llm.generateBrief({ client });
  const brief = createBrief(clientId, fields);
  return { brief, client };
}

/**
 * Manual, direct edit of a single field. Increments version, records history.
 */
export function editFieldManually(
  briefId: string,
  field: BriefFieldKey,
  newValue: string,
): Brief {
  return applyFieldEdit(briefId, field, newValue, "advisor", null);
}

/**
 * AI edit of a single field via a natural-language instruction. The LLM call is
 * scoped to exactly one field: it receives only that field's current value, the
 * instruction, and minimal context, and returns only that field's new value.
 */
export async function editFieldWithAi(
  briefId: string,
  field: BriefFieldKey,
  instruction: string,
): Promise<Brief> {
  const brief = getBrief(briefId);
  if (!brief) throw new Error(`Brief ${briefId} not found`);
  if (brief.status === "final") {
    throw new Error("Cannot edit a final (locked) proposal");
  }

  const salesforce = createSalesforceClient();
  const llm = createLlmClient();
  const client = await salesforce.getClientData(brief.clientId);

  const newValue = await llm.editField({
    field,
    currentValue: brief.fields[field],
    instruction,
    context: { clientName: client.profile.name },
  });

  return applyFieldEdit(briefId, field, newValue, "ai", instruction);
}

/**
 * Approve and lock a brief into a final, read-only proposal.
 */
export function approveAndLock(briefId: string, approvedBy: string): Brief {
  return approveBrief(briefId, approvedBy);
}
