import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

let tmpDir: string;

async function loadModules() {
  // Fresh module graph so db.ts picks up the per-test FOCAL_DB_PATH.
  const briefs = await import("./briefs");
  const db = await import("./db");
  return { briefs, db };
}

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "focal-test-"));
  process.env.FOCAL_DB_PATH = path.join(tmpDir, "test.db");
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.HUBSPOT_PRIVATE_APP_TOKEN;
  delete process.env.SALESFORCE_MCP_ENDPOINT;
  delete process.env.SALESFORCE_MCP_ACCESS_TOKEN;
});

afterEach(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

const CLIENT_ID = "0035000001AaBbCc"; // Margaret Chen (conservative) from mock data

describe("generateBriefForClient", () => {
  it("creates a draft brief at version 1 grounded in CRM data", async () => {
    const { briefs } = await loadModules();
    const { brief, client } = await briefs.generateBriefForClient(CLIENT_ID);

    expect(brief.status).toBe("draft");
    expect(brief.version).toBe(1);
    expect(brief.clientId).toBe(CLIENT_ID);
    expect(brief.approval).toBeNull();
    expect(brief.editHistory).toHaveLength(0);
    // Grounding: mock output references the client's actual goals.
    expect(brief.fields.notes).toContain(client.profile.goals);
  });
});

describe("single-field editing", () => {
  it("AI edit changes only the targeted field and increments version", async () => {
    const { briefs } = await loadModules();
    const { brief } = await briefs.generateBriefForClient(CLIENT_ID);
    const before = { ...brief.fields };

    const edited = await briefs.editFieldWithAi(
      brief.id,
      "allocation",
      "shift toward more conservative fixed income",
    );

    expect(edited.version).toBe(2);
    expect(edited.fields.allocation).not.toBe(before.allocation);
    // Other fields untouched.
    expect(edited.fields.products).toBe(before.products);
    expect(edited.fields.notes).toBe(before.notes);
    // History records the AI edit with the instruction.
    const last = edited.editHistory.at(-1)!;
    expect(last.fieldChanged).toBe("allocation");
    expect(last.source).toBe("ai");
    expect(last.instruction).toContain("conservative");
  });

  it("manual edit records advisor source with null instruction", async () => {
    const { briefs } = await loadModules();
    const { brief } = await briefs.generateBriefForClient(CLIENT_ID);

    const edited = briefs.editFieldManually(brief.id, "notes", "Hand-written note.");
    expect(edited.fields.notes).toBe("Hand-written note.");
    expect(edited.version).toBe(2);
    const last = edited.editHistory.at(-1)!;
    expect(last.source).toBe("advisor");
    expect(last.instruction).toBeNull();
  });
});

describe("approval and locking", () => {
  it("locks the brief as final and records approval at the approved version", async () => {
    const { briefs } = await loadModules();
    const { brief } = await briefs.generateBriefForClient(CLIENT_ID);
    briefs.editFieldManually(brief.id, "notes", "v2 note");

    const final = briefs.approveAndLock(brief.id, "Ada Advisor");
    expect(final.status).toBe("final");
    expect(final.approval).not.toBeNull();
    expect(final.approval!.approvedBy).toBe("Ada Advisor");
    expect(final.approval!.approvedVersion).toBe(2);
  });

  it("rejects edits to a final proposal", async () => {
    const { briefs } = await loadModules();
    const { brief } = await briefs.generateBriefForClient(CLIENT_ID);
    briefs.approveAndLock(brief.id, "Ada Advisor");

    expect(() =>
      briefs.editFieldManually(brief.id, "notes", "should fail"),
    ).toThrow(/final/i);
    await expect(
      briefs.editFieldWithAi(brief.id, "notes", "please change"),
    ).rejects.toThrow(/final/i);
  });

  it("rejects double approval", async () => {
    const { briefs } = await loadModules();
    const { brief } = await briefs.generateBriefForClient(CLIENT_ID);
    briefs.approveAndLock(brief.id, "Ada Advisor");
    expect(() => briefs.approveAndLock(brief.id, "Someone Else")).toThrow(
      /already final/i,
    );
  });
});
