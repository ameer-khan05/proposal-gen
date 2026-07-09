import { NextResponse } from "next/server";
import { getBrief } from "@/lib/db";
import { createSalesforceClient } from "@/lib/salesforce";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } },
) {
  const brief = getBrief(params.id);
  if (!brief) {
    return NextResponse.json({ error: "Brief not found" }, { status: 404 });
  }
  const salesforce = createSalesforceClient();
  const client = await salesforce.getClientData(brief.clientId);
  return NextResponse.json({ brief, client });
}
