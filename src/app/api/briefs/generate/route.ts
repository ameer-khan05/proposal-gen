import { NextResponse } from "next/server";
import { z } from "zod";
import { generateBriefForClient } from "@/lib/briefs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.object({ clientId: z.string().min(1) });

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "clientId is required" }, { status: 400 });
  }
  try {
    const { brief, client } = await generateBriefForClient(parsed.data.clientId);
    return NextResponse.json({ brief, client });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Generation failed" },
      { status: 500 },
    );
  }
}
