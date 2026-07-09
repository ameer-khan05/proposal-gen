import { SalesforceClient } from "./types";
import { MockSalesforceClient } from "./mock";
import { SalesforceMcpClient } from "./mcp";

export type { SalesforceClient } from "./types";

/**
 * Returns the live Salesforce MCP client when MCP credentials are present,
 * otherwise the mock source. Missing credentials degrade gracefully.
 */
export function createSalesforceClient(): SalesforceClient {
  const endpoint = process.env.SALESFORCE_MCP_ENDPOINT;
  const accessToken = process.env.SALESFORCE_MCP_ACCESS_TOKEN;
  if (endpoint && accessToken) {
    return new SalesforceMcpClient({ endpoint, accessToken });
  }
  return new MockSalesforceClient();
}
