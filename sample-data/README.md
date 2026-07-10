# Sample HubSpot demo data

`hubspot-clients.csv` — 6 fake advisory clients you can import into HubSpot to demo the
proposal generator against real HubSpot reads.

## 1. Create the custom contact properties (one-time)

The financial-profile columns are **custom contact properties**. Create them before
importing (Settings → Properties → Contact properties → Create property):

| Property (internal name) | Label            | Field type            |
| ------------------------ | ---------------- | --------------------- |
| `risk_tolerance`         | Risk Tolerance   | Single-line text      |
| `time_horizon_years`     | Time Horizon (yrs)| Number               |
| `investment_goals`       | Investment Goals | Multi-line text       |
| `existing_holdings`      | Existing Holdings| Multi-line text       |
| `age`                    | Age              | Number                |
| `meeting_notes`          | Meeting Notes    | Multi-line text       |

Internal names must match exactly (or override them via the `HUBSPOT_PROP_*` env vars).

## 2. Import the CSV

Contacts → Import → Start an import → File from computer → choose
`hubspot-clients.csv` → object = **Contacts**. Map each column to the property of the
same name (First Name/Last Name/Email map to the standard fields). Finish the import.

## 3. Point the app at HubSpot

Set `HUBSPOT_PRIVATE_APP_TOKEN` in `.env` (see the main README), then `npm run dev`.
The client list will show these imported contacts, and generating a proposal reads their
profile + `meeting_notes` live from HubSpot.

> Notes can also come from a real HubSpot **Note** engagement on the contact; the
> `meeting_notes` property is a fallback so a plain CSV import is enough to demo.
