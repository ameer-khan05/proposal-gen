import { NextResponse } from "next/server";
import { createSalesforceClient } from "@/lib/salesforce";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const salesforce = createSalesforceClient();
  const clients = await salesforce.listClients();
  return NextResponse.json({ clients, source: salesforce.name });
}
