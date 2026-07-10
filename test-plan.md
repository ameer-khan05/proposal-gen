# Test Plan — Proposal Generation (proposal-gen PR #1)

Env: Next.js prod server on mocks at http://localhost:3000. Fresh SQLite DB.
Client under test: **Margaret Chen** (conservative, id `0035000001AaBbCc`).

## Flow: generate → AI edit (single-field) → manual edit → approve & lock → PDF

1. **Home lists Salesforce clients.** Go to `/`.
   - PASS: list shows "Margaret Chen", "Devon Alvarez", "Priya Nair"; header notes "Client source: Salesforce (mock)".

2. **Client workspace shows live-read record.** Click "Margaret Chen".
   - PASS: "Salesforce record (read live)" panel shows Risk tolerance "Conservative", Time horizon "7 years", her goals + meeting notes text. A "Generate Proposal" button is present (no brief yet).

3. **Generate draft.** Click "Generate Proposal".
   - PASS: draft appears with badge **"Draft · v1"** and three fields — Recommended Allocation, Product Options, Supporting Notes. Allocation text mentions a conservative split (e.g. "30% equities, 60% fixed income"); Supporting Notes references her actual goals (grounding). "Approve & Lock" button present.

4. **AI single-field edit changes ONLY that field + increments version.** On Recommended Allocation, click "AI edit", type `shift toward more conservative fixed income`, click "Apply AI edit".
   - PASS: badge becomes **"Draft · v2"**. Allocation now ends with `[Revised per advisor instruction — "shift toward more conservative fixed income"]`. Product Options and Supporting Notes text is **byte-for-byte unchanged** from step 3.
   - (Adversarial: if edit scope leaked, other fields would change or version would jump >1.)

5. **Manual edit increments version.** On Supporting Notes, click "Edit", replace text with `Advisor hand-written note.`, click "Save".
   - PASS: badge becomes **"Draft · v3"**; Supporting Notes shows exactly `Advisor hand-written note.`; Allocation still shows its v2 revised text.

6. **Approve requires read-only confirmation.** Click "Approve & Lock".
   - PASS: confirmation text states the proposal becomes "final and read-only" and is irreversible; an advisor-name input appears. Type `Ada Advisor`, click "Confirm Approve & Lock".

7. **Final proposal is locked with approval record.**
   - PASS: badge becomes **"Final · v3"**; NO Edit/AI-edit/Approve buttons remain; Disclosures section shown; Approval record shows "Approved by: Ada Advisor", "Approved version: 3", a timestamp. "Download PDF" link present.

8. **PDF download.** Click "Download PDF" (verify via direct GET to `/api/briefs/<id>/pdf`).
   - PASS: response is a valid PDF (Content-Type application/pdf, `%PDF` header), non-trivial size.
