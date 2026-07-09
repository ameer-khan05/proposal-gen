import { NextResponse } from "next/server";
import { createSalesforceClient } from "@/lib/salesforce";
import { getBriefsForClient } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: { clientId: string } },
) {
  const salesforce = createSalesforceClient();
  try {
    const client = await salesforce.getClientData(params.clientId);
    const briefs = getBriefsForClient(params.clientId);
    return NextResponse.json({ client, briefs, source: salesforce.name });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to read client" },
      { status: 404 },
    );
  }
}
