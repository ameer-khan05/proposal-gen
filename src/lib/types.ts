import { z } from "zod";

/**
 * Recommendation fields that make up the editable body of a brief.
 * Each is a single string field the advisor can edit directly or via an AI instruction.
 */
export const BRIEF_FIELD_KEYS = ["allocation", "products", "notes"] as const;
export type BriefFieldKey = (typeof BRIEF_FIELD_KEYS)[number];

export const briefFieldsSchema = z.object({
  allocation: z.string(),
  products: z.string(),
  notes: z.string(),
});
export type BriefFields = z.infer<typeof briefFieldsSchema>;

export const editSourceSchema = z.enum(["advisor", "ai"]);
export type EditSource = z.infer<typeof editSourceSchema>;

export const editHistoryEntrySchema = z.object({
  fieldChanged: z.enum(BRIEF_FIELD_KEYS),
  oldValue: z.string(),
  newValue: z.string(),
  instruction: z.string().nullable(),
  source: editSourceSchema,
  timestamp: z.string(), // ISO datetime
});
export type EditHistoryEntry = z.infer<typeof editHistoryEntrySchema>;

export const approvalSchema = z.object({
  approvedBy: z.string(),
  approvedVersion: z.number().int(),
  timestamp: z.string(), // ISO datetime
});
export type Approval = z.infer<typeof approvalSchema>;

export const briefStatusSchema = z.enum(["draft", "final"]);
export type BriefStatus = z.infer<typeof briefStatusSchema>;

export const briefSchema = z.object({
  id: z.string(),
  clientId: z.string(), // Salesforce record ID
  version: z.number().int(),
  status: briefStatusSchema,
  fields: briefFieldsSchema,
  editHistory: z.array(editHistoryEntrySchema),
  approval: approvalSchema.nullable(),
});
export type Brief = z.infer<typeof briefSchema>;

/**
 * Client data read live from Salesforce. Not persisted as a source of truth.
 */
export const clientProfileSchema = z.object({
  id: z.string(),
  name: z.string(),
  age: z.number().int().nullable(),
  riskTolerance: z.string(),
  timeHorizonYears: z.number().int().nullable(),
  goals: z.string(),
  existingHoldings: z.string(),
});
export type ClientProfile = z.infer<typeof clientProfileSchema>;

export const meetingNotesSchema = z.object({
  clientId: z.string(),
  date: z.string(),
  notes: z.string(),
});
export type MeetingNotes = z.infer<typeof meetingNotesSchema>;

export const clientDataSchema = z.object({
  profile: clientProfileSchema,
  meetingNotes: meetingNotesSchema,
});
export type ClientData = z.infer<typeof clientDataSchema>;

export const BRIEF_FIELD_LABELS: Record<BriefFieldKey, string> = {
  allocation: "Recommended Allocation",
  products: "Product Options",
  notes: "Supporting Notes",
};
