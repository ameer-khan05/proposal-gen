import { NextResponse } from "next/server";
import { createCrmClient } from "@/lib/crm";
import { getBriefsForClient } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: { clientId: string } },
) {
  const crm = createCrmClient();
  try {
    const client = await crm.getClientData(params.clientId);
    const briefs = getBriefsForClient(params.clientId);
    return NextResponse.json({ client, briefs, source: crm.name });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to read client" },
      { status: 404 },
    );
  }
}
