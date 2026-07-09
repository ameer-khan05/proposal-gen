import { ClientData, ClientProfile } from "../types";
import { SalesforceClient } from "./types";

/**
 * Mock Salesforce source used when live MCP credentials are absent.
 * Data is defined inline (simulating the Salesforce records) and every call
 * returns a fresh copy — no local mutable cache acts as a source of truth.
 */
const MOCK_CLIENTS: ClientData[] = [
  {
    profile: {
      id: "0035000001AaBbCc",
      name: "Margaret Chen",
      age: 58,
      riskTolerance: "Conservative",
      timeHorizonYears: 7,
      goals: "Preserve capital for retirement in ~7 years; generate stable income.",
      existingHoldings: "Large cash position (~40%), company stock, a legacy bond fund.",
    },
    meetingNotes: {
      clientId: "0035000001AaBbCc",
      date: "2026-07-01",
      notes:
        "Margaret is anxious about market volatility after recent headlines. Wants to reduce single-stock concentration in her employer's shares. Prioritizes downside protection over growth.",
    },
  },
  {
    profile: {
      id: "0035000001DdEeFf",
      name: "Devon Alvarez",
      age: 34,
      riskTolerance: "Aggressive Growth",
      timeHorizonYears: 25,
      goals: "Maximize long-term growth for early financial independence.",
      existingHoldings: "Mostly cash from a recent liquidity event; small crypto position.",
    },
    meetingNotes: {
      clientId: "0035000001DdEeFf",
      date: "2026-07-05",
      notes:
        "Devon just sold a startup stake and has significant cash to deploy. Comfortable with volatility, wants global equity exposure and is open to emerging markets. Long horizon, no near-term liquidity needs.",
    },
  },
  {
    profile: {
      id: "0035000001GgHhIi",
      name: "Priya Nair",
      age: 46,
      riskTolerance: "Moderate",
      timeHorizonYears: 15,
      goals: "Fund two children's college in ~10 years and grow retirement savings.",
      existingHoldings: "Balanced 60/40 portfolio, a 529 plan, and modest cash reserves.",
    },
    meetingNotes: {
      clientId: "0035000001GgHhIi",
      date: "2026-07-07",
      notes:
        "Priya wants a clear split between education goals and retirement. Moderate risk, prefers low-cost index exposure. Interested in tax-efficient placement of assets.",
    },
  },
];

function findClient(clientId: string): ClientData {
  const match = MOCK_CLIENTS.find((c) => c.profile.id === clientId);
  if (!match) {
    throw new Error(`Client ${clientId} not found in Salesforce`);
  }
  // Return a deep copy so callers cannot mutate the simulated source of truth.
  return structuredClone(match);
}

export class MockSalesforceClient implements SalesforceClient {
  readonly name = "mock";

  async listClients(): Promise<Pick<ClientProfile, "id" | "name">[]> {
    return MOCK_CLIENTS.map((c) => ({ id: c.profile.id, name: c.profile.name }));
  }

  async getClientData(clientId: string): Promise<ClientData> {
    return findClient(clientId);
  }
}
