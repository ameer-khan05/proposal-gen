import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import {
  Brief,
  BriefFieldKey,
  BriefFields,
  EditHistoryEntry,
  Approval,
  briefSchema,
} from "./types";

const DB_PATH = process.env.FOCAL_DB_PATH || path.join(process.cwd(), "data", "focal.db");

let db: Database.Database | null = null;

function getDb(): Database.Database {
  if (db) return db;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS briefs (
      id TEXT PRIMARY KEY,
      client_id TEXT NOT NULL,
      version INTEGER NOT NULL,
      status TEXT NOT NULL,
      fields TEXT NOT NULL,
      edit_history TEXT NOT NULL,
      approval TEXT
    );
  `);
  return db;
}

interface BriefRow {
  id: string;
  client_id: string;
  version: number;
  status: string;
  fields: string;
  edit_history: string;
  approval: string | null;
}

function rowToBrief(row: BriefRow): Brief {
  return briefSchema.parse({
    id: row.id,
    clientId: row.client_id,
    version: row.version,
    status: row.status,
    fields: JSON.parse(row.fields),
    editHistory: JSON.parse(row.edit_history),
    approval: row.approval ? JSON.parse(row.approval) : null,
  });
}

export function createBrief(clientId: string, fields: BriefFields): Brief {
  const brief: Brief = {
    id: randomUUID(),
    clientId,
    version: 1,
    status: "draft",
    fields,
    editHistory: [],
    approval: null,
  };
  getDb()
    .prepare(
      `INSERT INTO briefs (id, client_id, version, status, fields, edit_history, approval)
       VALUES (@id, @clientId, @version, @status, @fields, @editHistory, @approval)`,
    )
    .run({
      id: brief.id,
      clientId: brief.clientId,
      version: brief.version,
      status: brief.status,
      fields: JSON.stringify(brief.fields),
      editHistory: JSON.stringify(brief.editHistory),
      approval: null,
    });
  return brief;
}

export function getBrief(id: string): Brief | null {
  const row = getDb().prepare(`SELECT * FROM briefs WHERE id = ?`).get(id) as
    | BriefRow
    | undefined;
  return row ? rowToBrief(row) : null;
}

export function getBriefsForClient(clientId: string): Brief[] {
  const rows = getDb()
    .prepare(`SELECT * FROM briefs WHERE client_id = ? ORDER BY rowid DESC`)
    .all(clientId) as BriefRow[];
  return rows.map(rowToBrief);
}

function persist(brief: Brief): void {
  getDb()
    .prepare(
      `UPDATE briefs
       SET version = @version, status = @status, fields = @fields,
           edit_history = @editHistory, approval = @approval
       WHERE id = @id`,
    )
    .run({
      id: brief.id,
      version: brief.version,
      status: brief.status,
      fields: JSON.stringify(brief.fields),
      editHistory: JSON.stringify(brief.editHistory),
      approval: brief.approval ? JSON.stringify(brief.approval) : null,
    });
}

/**
 * Apply a single-field edit, incrementing version and appending edit history.
 * Throws if the brief is final (locked) or does not exist.
 */
export function applyFieldEdit(
  id: string,
  field: BriefFieldKey,
  newValue: string,
  source: EditHistoryEntry["source"],
  instruction: string | null,
): Brief {
  const brief = getBrief(id);
  if (!brief) throw new Error(`Brief ${id} not found`);
  if (brief.status === "final") {
    throw new Error("Cannot edit a final (locked) proposal");
  }
  const oldValue = brief.fields[field];
  brief.fields = { ...brief.fields, [field]: newValue };
  brief.version += 1;
  brief.editHistory = [
    ...brief.editHistory,
    {
      fieldChanged: field,
      oldValue,
      newValue,
      instruction,
      source,
      timestamp: new Date().toISOString(),
    },
  ];
  persist(brief);
  return brief;
}

/**
 * Lock a brief into a final proposal. Throws if already final or missing.
 */
export function approveBrief(id: string, approvedBy: string): Brief {
  const brief = getBrief(id);
  if (!brief) throw new Error(`Brief ${id} not found`);
  if (brief.status === "final") {
    throw new Error("Proposal is already final");
  }
  const approval: Approval = {
    approvedBy,
    approvedVersion: brief.version,
    timestamp: new Date().toISOString(),
  };
  brief.status = "final";
  brief.approval = approval;
  persist(brief);
  return brief;
}
