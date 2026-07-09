"use client";

import { useState } from "react";
import {
  Brief,
  BriefFieldKey,
  BRIEF_FIELD_KEYS,
  BRIEF_FIELD_LABELS,
  ClientData,
} from "@/lib/types";
import { DISCLOSURES } from "@/lib/disclosures";

export default function ClientWorkspace({
  client,
  initialBrief,
}: {
  client: ClientData;
  initialBrief: Brief | null;
}) {
  const [brief, setBrief] = useState<Brief | null>(initialBrief);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/briefs/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId: client.profile.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      setBrief(data.brief);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">
          {client.profile.name}
        </h1>
        <p className="text-xs text-slate-400">{client.profile.id}</p>
      </header>

      <ClientSummary client={client} />

      {error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {!brief && (
        <button
          onClick={generate}
          disabled={busy}
          className="rounded-md bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
        >
          {busy ? "Generating…" : "Generate Proposal"}
        </button>
      )}

      {brief && brief.status === "draft" && (
        <DraftReview
          brief={brief}
          client={client}
          onBriefChange={setBrief}
          onError={setError}
        />
      )}

      {brief && brief.status === "final" && (
        <FinalProposal brief={brief} client={client} />
      )}
    </div>
  );
}

function ClientSummary({ client }: { client: ClientData }) {
  return (
    <section className="mb-6 rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="mb-3 text-xs font-medium uppercase tracking-wide text-slate-500">
        Salesforce record (read live)
      </h2>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
        <Field label="Risk tolerance" value={client.profile.riskTolerance} />
        <Field
          label="Time horizon"
          value={
            client.profile.timeHorizonYears
              ? `${client.profile.timeHorizonYears} years`
              : "—"
          }
        />
        <Field label="Goals" value={client.profile.goals} span />
        <Field
          label="Existing holdings"
          value={client.profile.existingHoldings}
          span
        />
        <Field label="Meeting notes" value={client.meetingNotes.notes} span />
      </dl>
    </section>
  );
}

function Field({
  label,
  value,
  span,
}: {
  label: string;
  value: string;
  span?: boolean;
}) {
  return (
    <div className={span ? "col-span-2" : ""}>
      <dt className="text-xs text-slate-400">{label}</dt>
      <dd className="text-slate-800">{value}</dd>
    </div>
  );
}

function DraftReview({
  brief,
  client,
  onBriefChange,
  onError,
}: {
  brief: Brief;
  client: ClientData;
  onBriefChange: (b: Brief) => void;
  onError: (e: string | null) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [approvedBy, setApprovedBy] = useState("");
  const [busy, setBusy] = useState(false);

  const approve = async () => {
    setBusy(true);
    onError(null);
    try {
      const res = await fetch(`/api/briefs/${brief.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approvedBy: approvedBy || "Advisor" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Approval failed");
      onBriefChange(data.brief);
    } catch (e) {
      onError(e instanceof Error ? e.message : "Approval failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">
          Draft recommendation
        </h2>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
          Draft · v{brief.version}
        </span>
      </div>

      <div className="space-y-4">
        {BRIEF_FIELD_KEYS.map((key) => (
          <EditableField
            key={key}
            fieldKey={key}
            brief={brief}
            onBriefChange={onBriefChange}
            onError={onError}
          />
        ))}
      </div>

      <div className="mt-8 rounded-lg border border-slate-200 bg-slate-50 p-5">
        {!confirming ? (
          <button
            onClick={() => setConfirming(true)}
            className="rounded-md bg-emerald-600 px-5 py-2.5 font-medium text-white transition hover:bg-emerald-700"
          >
            Approve &amp; Lock
          </button>
        ) : (
          <div>
            <p className="mb-3 text-sm text-slate-700">
              This will lock the proposal as <strong>final and read-only</strong>.
              This action is irreversible — further changes require generating a new
              proposal.
            </p>
            <label className="mb-3 block text-sm">
              <span className="mb-1 block text-slate-600">Approving advisor</span>
              <input
                value={approvedBy}
                onChange={(e) => setApprovedBy(e.target.value)}
                placeholder="Your name"
                className="w-full max-w-xs rounded-md border border-slate-300 px-3 py-2"
              />
            </label>
            <div className="flex gap-3">
              <button
                onClick={approve}
                disabled={busy}
                className="rounded-md bg-emerald-600 px-5 py-2.5 font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
              >
                {busy ? "Locking…" : "Confirm Approve & Lock"}
              </button>
              <button
                onClick={() => setConfirming(false)}
                className="rounded-md border border-slate-300 px-5 py-2.5 font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
      <p className="mt-3 text-xs text-slate-400">
        Client: {client.profile.name}
      </p>
    </section>
  );
}

function EditableField({
  fieldKey,
  brief,
  onBriefChange,
  onError,
}: {
  fieldKey: BriefFieldKey;
  brief: Brief;
  onBriefChange: (b: Brief) => void;
  onError: (e: string | null) => void;
}) {
  const [mode, setMode] = useState<"view" | "manual" | "ai">("view");
  const [manualValue, setManualValue] = useState(brief.fields[fieldKey]);
  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (body: Record<string, unknown>) => {
    setBusy(true);
    onError(null);
    try {
      const res = await fetch(`/api/briefs/${brief.id}/edit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ field: fieldKey, ...body }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Edit failed");
      onBriefChange(data.brief);
      setInstruction("");
      setMode("view");
    } catch (e) {
      onError(e instanceof Error ? e.message : "Edit failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-medium text-slate-900">
          {BRIEF_FIELD_LABELS[fieldKey]}
        </h3>
        {mode === "view" && (
          <div className="flex gap-2">
            <button
              onClick={() => {
                setManualValue(brief.fields[fieldKey]);
                setMode("manual");
              }}
              className="text-xs text-slate-500 hover:text-slate-800"
            >
              Edit
            </button>
            <button
              onClick={() => setMode("ai")}
              className="text-xs text-blue-600 hover:text-blue-800"
            >
              AI edit
            </button>
          </div>
        )}
      </div>

      {mode === "view" && (
        <p className="whitespace-pre-wrap text-sm text-slate-700">
          {brief.fields[fieldKey]}
        </p>
      )}

      {mode === "manual" && (
        <div>
          <textarea
            value={manualValue}
            onChange={(e) => setManualValue(e.target.value)}
            rows={4}
            className="w-full rounded-md border border-slate-300 p-3 text-sm"
          />
          <div className="mt-2 flex gap-2">
            <button
              onClick={() => submit({ mode: "manual", value: manualValue })}
              disabled={busy}
              className="rounded-md bg-slate-800 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              Save
            </button>
            <button
              onClick={() => setMode("view")}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {mode === "ai" && (
        <div>
          <p className="mb-2 whitespace-pre-wrap text-sm text-slate-500">
            {brief.fields[fieldKey]}
          </p>
          <input
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder='e.g. "shift toward more conservative fixed income"'
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="mt-2 flex gap-2">
            <button
              onClick={() => submit({ mode: "ai", instruction })}
              disabled={busy || !instruction.trim()}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {busy ? "Applying…" : "Apply AI edit"}
            </button>
            <button
              onClick={() => setMode("view")}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700"
            >
              Cancel
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Only this field will change.
          </p>
        </div>
      )}
    </div>
  );
}

function FinalProposal({
  brief,
  client,
}: {
  brief: Brief;
  client: ClientData;
}) {
  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Final proposal</h2>
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800">
          Final · v{brief.approval?.approvedVersion ?? brief.version}
        </span>
      </div>

      <div className="space-y-4">
        {BRIEF_FIELD_KEYS.map((key) => (
          <div
            key={key}
            className="rounded-lg border border-slate-200 bg-white p-5"
          >
            <h3 className="mb-2 font-medium text-slate-900">
              {BRIEF_FIELD_LABELS[key]}
            </h3>
            <p className="whitespace-pre-wrap text-sm text-slate-700">
              {brief.fields[key]}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-5 text-xs text-slate-500">
        <h3 className="mb-2 font-medium uppercase tracking-wide">Disclosures</h3>
        <p className="whitespace-pre-wrap">
          {DISCLOSURES.replace(/^Disclosures\s*/, "")}
        </p>
      </div>

      {brief.approval && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
          <h3 className="mb-2 font-medium uppercase tracking-wide">
            Approval record
          </h3>
          <p>Approved by: {brief.approval.approvedBy}</p>
          <p>Approved version: {brief.approval.approvedVersion}</p>
          <p>Timestamp: {brief.approval.timestamp}</p>
        </div>
      )}

      <a
        href={`/api/briefs/${brief.id}/pdf`}
        className="mt-6 inline-block rounded-md bg-slate-800 px-5 py-2.5 font-medium text-white transition hover:bg-slate-900"
      >
        Download PDF
      </a>
      <p className="mt-3 text-xs text-slate-400">
        Client: {client.profile.name} · Source record {client.profile.id}
      </p>
    </section>
  );
}
