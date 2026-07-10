# Proposal Generation (Focal AI)

Turn a client meeting into a client-ready investment proposal. An advisor generates an
AI-drafted recommendation from client data, refines it field-by-field (manual or
natural-language AI edits), then approves & locks it into a read-only proposal with a
downloadable PDF.

**Runs fully offline on mocks** — no API keys or Salesforce org required. Real Anthropic
Claude and Salesforce MCP swap in via env vars when you're ready.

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

The SQLite database is created at `./data/focal.db` (gitignored). Delete `data/` to reset
all saved proposals.

## Mock vs. live

Nothing needs configuring for the demo — the app auto-selects mocks when keys are absent:

| Concern    | No env vars (default)   | With env vars                         |
| ---------- | ----------------------- | ------------------------------------- |
| Client data| `MockSalesforceClient` (3 sample clients) | `SalesforceMcpClient` (live MCP reads) |
| LLM        | `MockLlmClient` (deterministic) | `AnthropicLlmClient` (Claude, structured output) |

The PDF generation, versioning, edit history, and approval/locking are **real
production code** in both modes — mocks only change where data comes from and who writes
the draft text.

To go live later, copy `.env.example` to `.env` and set:

```
ANTHROPIC_API_KEY=...
SALESFORCE_MCP_ENDPOINT=...
SALESFORCE_MCP_ACCESS_TOKEN=...
```

(The Salesforce MCP transport is currently a documented stub in `src/lib/salesforce/mcp.ts`.)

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
src/lib/salesforce/      SalesforceClient interface + Mock + MCP implementations
src/lib/pdf.ts           final-proposal PDF rendering (pdf-lib)
```
