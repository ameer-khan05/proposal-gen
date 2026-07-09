import { NextResponse } from "next/server";
import { z } from "zod";
import { BRIEF_FIELD_KEYS } from "@/lib/types";
import { editFieldManually, editFieldWithAi } from "@/lib/briefs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("manual"),
    field: z.enum(BRIEF_FIELD_KEYS),
    value: z.string(),
  }),
  z.object({
    mode: z.literal("ai"),
    field: z.enum(BRIEF_FIELD_KEYS),
    instruction: z.string().min(1),
  }),
]);

export async function POST(
  request: Request,
  { params }: { params: { id: string } },
) {
  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid edit request" }, { status: 400 });
  }
  try {
    const brief =
      parsed.data.mode === "manual"
        ? editFieldManually(params.id, parsed.data.field, parsed.data.value)
        : await editFieldWithAi(params.id, parsed.data.field, parsed.data.instruction);
    return NextResponse.json({ brief });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Edit failed" },
      { status: 400 },
    );
  }
}
