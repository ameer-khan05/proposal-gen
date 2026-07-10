import { NextResponse } from "next/server";
import { getBrief } from "@/lib/db";
import { createCrmClient } from "@/lib/crm";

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
  const crm = createCrmClient();
  const client = await crm.getClientData(brief.clientId);
  return NextResponse.json({ brief, client });
}
