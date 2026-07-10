import { CrmClient } from "./types";
import { MockCrmClient } from "./mock";
import { HubSpotClient } from "./hubspot";
import { SalesforceMcpClient } from "./salesforce-mcp";

export type { CrmClient } from "./types";

/**
 * Selects the live CRM source from environment configuration, degrading
 * gracefully to the mock when no credentials are present:
 *   1. HubSpot Private App token  -> HubSpotClient
 *   2. Salesforce MCP credentials -> SalesforceMcpClient
 *   3. otherwise                  -> MockCrmClient
 */
export function createCrmClient(): CrmClient {
  const hubspotToken = process.env.HUBSPOT_PRIVATE_APP_TOKEN;
  if (hubspotToken) {
    return new HubSpotClient(hubspotToken);
  }

  const endpoint = process.env.SALESFORCE_MCP_ENDPOINT;
  const accessToken = process.env.SALESFORCE_MCP_ACCESS_TOKEN;
  if (endpoint && accessToken) {
    return new SalesforceMcpClient({ endpoint, accessToken });
  }

  return new MockCrmClient();
}
