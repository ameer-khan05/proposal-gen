import { NextResponse } from "next/server";
import { z } from "zod";
import { approveAndLock } from "@/lib/briefs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.object({ approvedBy: z.string().min(1) });

export async function POST(
  request: Request,
  { params }: { params: { id: string } },
) {
  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "approvedBy is required" }, { status: 400 });
  }
  try {
    const brief = approveAndLock(params.id, parsed.data.approvedBy);
    return NextResponse.json({ brief });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Approval failed" },
      { status: 400 },
    );
  }
}
