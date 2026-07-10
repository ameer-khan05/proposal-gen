import { NextResponse } from "next/server";
import { createCrmClient } from "@/lib/crm";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const crm = createCrmClient();
  const clients = await crm.listClients();
  return NextResponse.json({ clients, source: crm.name });
}
