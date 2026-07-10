import Link from "next/link";
import { notFound } from "next/navigation";
import { createCrmClient } from "@/lib/crm";
import { getBriefsForClient } from "@/lib/db";
import ClientWorkspace from "./ClientWorkspace";

export const dynamic = "force-dynamic";

export default async function ClientPage({
  params,
}: {
  params: { clientId: string };
}) {
  const crm = createCrmClient();
  let clientData;
  try {
    clientData = await crm.getClientData(params.clientId);
  } catch {
    notFound();
  }
  const briefs = getBriefsForClient(params.clientId);
  // Surface the most recent brief (draft or final) as the active one.
  const activeBrief = briefs[0] ?? null;

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <Link href="/" className="text-sm text-blue-600">
        ← All clients
      </Link>
      <ClientWorkspace
        client={clientData}
        initialBrief={activeBrief}
      />
    </main>
  );
}
