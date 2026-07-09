import { ClientData, ClientProfile } from "../types";
import { SalesforceClient } from "./types";

/**
 * Live Salesforce client backed by the Salesforce hosted MCP server.
 *
 * This is a placeholder implementation: wiring the MCP transport requires a
 * Salesforce org (sandbox acceptable) with MCP enabled and this application
 * authenticated as an MCP client. Until those credentials are provided, the
 * factory falls back to the mock. The intended shape is documented here so the
 * live wiring is a drop-in replacement.
 */
export class SalesforceMcpClient implements SalesforceClient {
  readonly name = "salesforce-mcp";

  constructor(
    private readonly config: {
      endpoint: string;
      accessToken: string;
    },
  ) {}

  async listClients(): Promise<Pick<ClientProfile, "id" | "name">[]> {
    // TODO: call the Salesforce MCP "query" tool for Contacts/Accounts the
    // authenticated advisor can see, under the advisor's identity.
    throw new Error(
      "SalesforceMcpClient is not yet wired. Provide MCP credentials to enable live reads.",
    );
  }

  async getClientData(clientId: string): Promise<ClientData> {
    // TODO: call the Salesforce MCP tools to read the client profile + latest
    // meeting notes live, under the authenticated advisor's permissions.
    throw new Error(
      `SalesforceMcpClient is not yet wired (requested ${clientId}). Provide MCP credentials to enable live reads.`,
    );
  }
}
