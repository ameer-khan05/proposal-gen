import { ClientData, ClientProfile } from "../types";

/**
 * Reads client data live from Salesforce. Implementations MUST NOT keep a local
 * cached copy of client data as a source of truth — every read hits the source.
 */
export interface SalesforceClient {
  readonly name: string;
  /** List clients visible to the authenticated advisor (for navigation). */
  listClients(): Promise<Pick<ClientProfile, "id" | "name">[]>;
  /** Read a single client's profile + latest meeting notes live. */
  getClientData(clientId: string): Promise<ClientData>;
}
