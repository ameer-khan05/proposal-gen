import Link from "next/link";
import { createSalesforceClient } from "@/lib/salesforce";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const salesforce = createSalesforceClient();
  const clients = await salesforce.listClients();

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-slate-900">Focal AI</h1>
        <p className="mt-1 text-slate-500">
          Proposal Generation for Financial Advisors
        </p>
        <p className="mt-2 text-xs uppercase tracking-wide text-slate-400">
          Client source: Salesforce ({salesforce.name})
        </p>
      </div>

      <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-slate-500">
        Clients
      </h2>
      <ul className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white">
        {clients.map((client) => (
          <li key={client.id}>
            <Link
              href={`/clients/${client.id}`}
              className="flex items-center justify-between px-5 py-4 transition hover:bg-slate-50"
            >
              <div>
                <div className="font-medium text-slate-900">{client.name}</div>
                <div className="text-xs text-slate-400">{client.id}</div>
              </div>
              <span className="text-sm text-blue-600">Open →</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
