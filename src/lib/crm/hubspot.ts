import { ClientData, ClientProfile } from "../types";
import { CrmClient } from "./types";

const HUBSPOT_API_BASE = "https://api.hubapi.com";

/**
 * Names of HubSpot contact properties that hold the financial-profile fields.
 * These are almost always custom properties, so they are configurable via env.
 * When a property is missing on a contact, the field degrades to empty/null and
 * generation still proceeds from the remaining data (grounding is preserved —
 * nothing is invented to fill a blank).
 */
function propMap() {
  return {
    riskTolerance: process.env.HUBSPOT_PROP_RISK_TOLERANCE ?? "risk_tolerance",
    timeHorizon: process.env.HUBSPOT_PROP_TIME_HORIZON ?? "time_horizon_years",
    goals: process.env.HUBSPOT_PROP_GOALS ?? "investment_goals",
    holdings: process.env.HUBSPOT_PROP_HOLDINGS ?? "existing_holdings",
    age: process.env.HUBSPOT_PROP_AGE ?? "age",
    meetingNotes: process.env.HUBSPOT_PROP_MEETING_NOTES ?? "meeting_notes",
  };
}

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function toIntOrNull(raw: string | undefined | null): number | null {
  if (raw === undefined || raw === null || raw === "") return null;
  const n = Number.parseInt(raw, 10);
  return Number.isNaN(n) ? null : n;
}

interface HubSpotContact {
  id: string;
  properties: Record<string, string | null>;
}

/**
 * Live CRM client backed by the HubSpot CRM v3 REST API, authenticated with a
 * Private App token. Reads run per request under that token's scopes — no local
 * cache is kept as a source of truth.
 */
export class HubSpotClient implements CrmClient {
  readonly name = "hubspot";

  constructor(private readonly token: string) {}

  private async api<T>(path: string): Promise<T> {
    const res = await fetch(`${HUBSPOT_API_BASE}${path}`, {
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`HubSpot API ${res.status} on ${path}: ${body.slice(0, 300)}`);
    }
    return (await res.json()) as T;
  }

  async listClients(): Promise<Pick<ClientProfile, "id" | "name">[]> {
    const data = await this.api<{ results: HubSpotContact[] }>(
      "/crm/v3/objects/contacts?limit=50&properties=firstname,lastname,email",
    );
    return data.results.map((c) => ({
      id: c.id,
      name: contactName(c),
    }));
  }

  async getClientData(clientId: string): Promise<ClientData> {
    const props = propMap();
    const properties = [
      "firstname",
      "lastname",
      "email",
      props.riskTolerance,
      props.timeHorizon,
      props.goals,
      props.holdings,
      props.age,
      props.meetingNotes,
    ].join(",");

    const contact = await this.api<HubSpotContact>(
      `/crm/v3/objects/contacts/${encodeURIComponent(clientId)}?properties=${properties}`,
    );

    const profile: ClientProfile = {
      id: contact.id,
      name: contactName(contact),
      age: toIntOrNull(contact.properties[props.age]),
      riskTolerance: contact.properties[props.riskTolerance] ?? "",
      timeHorizonYears: toIntOrNull(contact.properties[props.timeHorizon]),
      goals: contact.properties[props.goals] ?? "",
      existingHoldings: contact.properties[props.holdings] ?? "",
    };

    // Prefer a real Note engagement; fall back to a contact property so a plain
    // CSV import (with a meeting_notes column) is enough to demo.
    let meetingNotes = await this.latestNote(clientId);
    const notesProp = contact.properties[props.meetingNotes];
    if (!meetingNotes.notes && notesProp) {
      meetingNotes = { clientId, date: "", notes: notesProp };
    }

    return { profile, meetingNotes };
  }

  /** Read the most recent Note engagement associated with the contact. */
  private async latestNote(contactId: string) {
    const assoc = await this.api<{ results: { toObjectId?: string; id?: string }[] }>(
      `/crm/v4/objects/contacts/${encodeURIComponent(contactId)}/associations/notes?limit=100`,
    ).catch(() => ({ results: [] as { toObjectId?: string; id?: string }[] }));

    const noteIds = assoc.results
      .map((r) => r.toObjectId ?? r.id)
      .filter((v): v is string => typeof v === "string");

    if (noteIds.length === 0) {
      return { clientId: contactId, date: "", notes: "" };
    }

    const notes = await Promise.all(
      noteIds.map((id) =>
        this.api<HubSpotContact>(
          `/crm/v3/objects/notes/${id}?properties=hs_note_body,hs_timestamp`,
        ).catch(() => null),
      ),
    );

    const valid = notes.filter((n): n is HubSpotContact => n !== null);
    valid.sort((a, b) => {
      const ta = a.properties.hs_timestamp ?? "";
      const tb = b.properties.hs_timestamp ?? "";
      return tb.localeCompare(ta);
    });

    const latest = valid[0];
    if (!latest) {
      return { clientId: contactId, date: "", notes: "" };
    }

    const rawBody = latest.properties.hs_note_body ?? "";
    const ts = latest.properties.hs_timestamp ?? "";
    return {
      clientId: contactId,
      date: ts ? ts.slice(0, 10) : "",
      notes: stripHtml(rawBody),
    };
  }
}

function contactName(c: HubSpotContact): string {
  const first = c.properties.firstname ?? "";
  const last = c.properties.lastname ?? "";
  const name = `${first} ${last}`.trim();
  return name || c.properties.email || `Contact ${c.id}`;
}
