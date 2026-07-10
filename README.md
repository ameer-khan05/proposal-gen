# Proposal Generation (Focal AI)

Turn a client meeting into a client-ready investment proposal. An advisor generates an
AI-drafted recommendation from client data, refines it field-by-field (manual or
natural-language AI edits), then approves & locks it into a read-only proposal with a
downloadable PDF.

**Runs fully offline on mocks** — no API keys or CRM required. Real Anthropic Claude and
a live CRM (HubSpot today; Salesforce MCP stubbed) swap in via env vars.

## Run locally (demo)

Requires Node.js 20+.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Pick a client (e.g. Margaret Chen), click **Generate
Proposal**, edit fields, **Approve & Lock**, then **Download PDF**.

For a production-mode run instead:

```bash
npm run build
npm start
```

You do not need to deploy/host anything to run against real Claude + HubSpot — the app
makes outbound API calls from wherever it runs. Hosting only matters when you want a
shared public URL.

The SQLite database is created at `./data/focal.db` (gitignored). Delete `data/` to reset
all saved proposals.

## Mock vs. live

Nothing needs configuring for the demo — the app auto-selects mocks when keys are absent:

| Concern     | No env vars (default)                     | With env vars                                   |
| ----------- | ----------------------------------------- | ----------------------------------------------- |
| Client data | `MockCrmClient` (3 sample clients)        | `HubSpotClient` (live HubSpot CRM reads)        |
| LLM         | `MockLlmClient` (deterministic)           | `AnthropicLlmClient` (Claude, structured output)|

The PDF generation, versioning, edit history, and approval/locking are **real production
code** in both modes — mocks only change where data comes from and who writes the draft
text.

To go live locally, copy `.env.example` to `.env` and set:

```
ANTHROPIC_API_KEY=...
HUBSPOT_PRIVATE_APP_TOKEN=...
```

### HubSpot field mapping

`name` comes from the contact's `firstname`/`lastname`, and meeting notes come from the
most recent **Note** engagement associated with the contact. The financial-profile fields
(risk tolerance, time horizon, goals, holdings, age) are read from HubSpot **contact
properties** — usually custom ones. Map them to your property names via env (defaults in
`.env.example`):

```
HUBSPOT_PROP_RISK_TOLERANCE=risk_tolerance
HUBSPOT_PROP_TIME_HORIZON=time_horizon_years
HUBSPOT_PROP_GOALS=investment_goals
HUBSPOT_PROP_HOLDINGS=existing_holdings
HUBSPOT_PROP_AGE=age
```

A missing property degrades to blank — generation still runs from the remaining data and
never invents facts. The Private App needs CRM read scopes:
`crm.objects.contacts.read` plus notes/engagements read.

## Scripts

```bash
npm run dev        # dev server
npm run build      # production build
npm start          # run production build
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
npm test           # vitest unit tests
```

## Layout

```
src/app/                 UI (client list, client workspace) + API routes
src/lib/types.ts         Brief / Client data models + zod schemas
src/lib/db.ts            SQLite persistence (versioning, edit history, approval)
src/lib/briefs.ts        generate / edit-field / approve service layer
src/lib/llm/             LlmClient interface + Mock + Anthropic implementations
src/lib/crm/             CrmClient interface + Mock + HubSpot + Salesforce-MCP (stub)
src/lib/pdf.ts           final-proposal PDF rendering (pdf-lib)
```
