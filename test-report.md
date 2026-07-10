# Test Report — Proposal Generation (proposal-gen PR #1)

**How tested:** Ran the Next.js production server locally on mocks (no live creds) and exercised the full advisor flow through the browser UI, recorded end-to-end.

**Result:** All 6 tests passed. No issues found.

Client under test: **Margaret Chen** (conservative, Salesforce id `0035000001AaBbCc`).

---

## Assertions

- ✅ **Home lists Salesforce clients** — `/` shows Margaret Chen, Devon Alvarez, Priya Nair; header notes "Client source: Salesforce (mock)".
- ✅ **Client workspace shows live-read record** — Risk tolerance "Conservative", Time horizon "7 years", plus goals / holdings / meeting notes from the source record.
- ✅ **Generate draft (grounded, v1)** — Badge "Draft · v1"; allocation "30% equities, 60% fixed income, 10% cash … conservative risk profile over a 7-year horizon"; Supporting Notes cite her actual goals + meeting notes.
- ✅ **AI edit is single-field + version bump** — AI-edited Allocation with "shift toward more conservative fixed income". Badge → "Draft · v2"; Allocation gained the revision line; **Product Options and Supporting Notes byte-for-byte unchanged**.
- ✅ **Manual edit + version bump** — Manually replaced Supporting Notes with "Advisor hand-written note.". Badge → "Draft · v3"; allocation's v2 revision persisted.
- ✅ **Approve & Lock with confirmation → final read-only** — Confirmation stated the proposal becomes "final and read-only" and is "irreversible". After confirming as "Ada Advisor": badge → "Final · v3", all Edit/AI-edit/Approve buttons gone, Disclosures shown, Approval record = Approved by Ada Advisor / Approved version 3 / timestamp.
- ✅ **Download PDF** — Downloaded `proposal-Margaret-Chen.pdf`, valid `%PDF-1.7` header, 2404 bytes.

---

## Evidence

### Home — mock Salesforce client list
![home](/home/ubuntu/screenshots/ss_53cec547.png)

### Client workspace — live-read Salesforce record
![client](/home/ubuntu/screenshots/ss_86cefde5.png)

### Generated draft (Draft · v1), grounded in client data
![draft v1](/home/ubuntu/screenshots/ss_7fc81f10.png)

### AI edit applied — Draft · v2, ONLY Allocation changed
![ai edit v2](/home/ubuntu/screenshots/ss_50d99793.png)

### Manual edit applied — Draft · v3, Supporting Notes = "Advisor hand-written note."
![manual v3](/home/ubuntu/screenshots/ss_7d67c36a.png)

### Approve & Lock confirmation (states read-only / irreversible)
![confirm](/home/ubuntu/screenshots/ss_664a16a8.png)

### Final proposal — locked, disclosures + approval record
![final](/home/ubuntu/screenshots/ss_7aabb2a2.png)

### PDF downloaded (valid %PDF-1.7)
![pdf](/home/ubuntu/screenshots/ss_3de076d3.png)

---

## Notes / caveats
- Tested entirely on **mocks** (MockLlmClient + MockSalesforceClient) since no Anthropic/Salesforce MCP creds are provisioned. The single-field-scope and grounding behaviors are enforced in app code and covered by unit tests; live-model behavior (real Claude structured output, real Salesforce MCP reads) was **not** exercised and should be re-verified once creds are wired.
- The mock AI edit deterministically appends a revision line rather than semantically rewriting — this still proves the single-field scoping and versioning (the property under test), but the *content quality* of edits can only be judged with the live model.
- `pdftoppm` was unavailable on the box, so the PDF was validated by header/size via shell rather than rendered to an image.
