import { getBrief } from "@/lib/db";
import { createCrmClient } from "@/lib/crm";
import { renderProposalPdf } from "@/lib/pdf";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } },
) {
  const brief = getBrief(params.id);
  if (!brief) {
    return new Response("Brief not found", { status: 404 });
  }
  if (brief.status !== "final") {
    return new Response("Only final proposals can be downloaded as PDF", {
      status: 400,
    });
  }
  const crm = createCrmClient();
  const client = await crm.getClientData(brief.clientId);
  const pdf = await renderProposalPdf(brief, client);

  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="proposal-${client.profile.name.replace(/\s+/g, "-")}.pdf"`,
    },
  });
}
