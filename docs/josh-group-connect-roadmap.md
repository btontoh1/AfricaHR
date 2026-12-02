# Josh Group Connect — Roadmap & Status

This document tracks Frank's "JOSH GROUP Connect" proposal against what's actually
built in ParotHR, so future work (in any session) can pick this up without
re-deriving the gap analysis or losing track of what's done. Update this file's
status column whenever a related feature ships — treat it as the single source
of truth for this initiative, alongside the Nx task list.

## Background

Frank (external consultant) proposed building "JOSH GROUP Connect" — a private
intranet covering all seven JOSH GROUP businesses, with a CEO BI dashboard, on
top of the existing "Josh Travels Executive Hub" (ParotHR). His full proposal
is reproduced in condensed form below, by module, with a build-status column.

JOSH GROUP's seven businesses: Josh Travels, Josh Training Institute,
Josh Homes/Construction, Star Trek Car Hire, Mikro Lift Microcredit,
Loopers Club Network, Kwantuni.com.

Frank's proposed 3-stage build order:
1. **Management foundation** — company workspaces, staff structure, access
   permissions, SOP register, weekly reports, action tracking.
2. **Performance management** — staff targets, KPI scorecards, appraisals,
   consolidated CEO dashboard.
3. **Connected BI** — integrate accounting/ops systems, automate refreshes,
   validated alerts and trends.

## Status legend

✅ Built and shipped · 🟡 Partial / foundation exists · ❌ Not built

## Core modules vs. ParotHR reality (as of 2026-12-01)

| Frank's module | Status | What exists / what's missing |
|---|---|---|
| **CEO BI dashboard** | ✅ v1 shipped | New `/ceo-dashboard` page (TENANT_ADMIN only, enforced server-side via `CEO_DASHBOARD_VIEW`): financial snapshot (revenue/expenses/net profit/cash) and KPI achievement per organization, one combined pending-approvals feed (Finance journal entries + Leave requests), and AR/AP outstanding with overdue flagged - each section degrades independently if its add-on isn't enabled. Still v1-scoped: organizations shown side-by-side, no blended group total (see "Open decisions" below); no drill-down "what changed/why" narrative yet (phase 2). |
| **Company workspaces** (7 businesses) | ✅ v1 shipped | New `/organizations/:id/workspace` page per `Organization`, reusing the CEO Dashboard's aggregation filtered to one company: financial snapshot, KPI achievement, pending approvals (journal entries + leave), AR/AP outstanding, plus that company's recent Policies and Announcements ("documents"). Access matches Frank's design exactly: `TENANT_ADMIN` reaches any company's workspace via "View workspace" on its org detail page; `ORG_ADMIN` ("company manager") gets a direct nav link to only their own, enforced server-side (`COMPANY_WORKSPACE_VIEW` + `assertOrganizationScope` - verified a cross-org direct hit is denied). This is also the first surface where `ORG_ADMIN` gets any Finance/Leave visibility at all, scoped strictly to their own company. Now also shows this company's overdue Action Register items (see "Approvals and follow-ups" row below). |
| **SOP and policy centre** | ✅ Built | Policies module: versioning (supersedes chain), audience targeting (group/company/department), staff read-receipts, plus an **owner** (any employee) and a **review date** - both set at upload and editable afterward (`PATCH .../policies/:id`) without needing a new version, since ownership/review-due-ness can change without the document itself changing. A weekly cron (`PolicyReviewReminderService`, same cadence/pattern as the weekly-report reminder) nags the owner in-app once the review date has passed, repeating weekly until it's pushed out. |
| **Staff targets and KPIs** | ✅ Built | KPI Scorecards module: per-employee targets, weighted KPIs, weekly submission, scored dashboard. This is the strongest match to Frank's ask — engine is ready, Josh Group's specific scorecards (below) just need to be entered. |
| **Appraisals and development** | ✅ Built | Performance Reviews: self-rating + manager rating tied to a review cycle. Review cycles can now be marked Standard or Probation (e.g. "end of probation" reviews). Manager assessment captures training needs and a development plan. Employees get a formal, one-time right of response once their review is completed. |
| **Approvals and follow-ups** | ✅ v1 shipped | New Action Register (`ACTION_ITEM_MANAGE`): standalone follow-up items (title, assignee, due date, status) per company, distinct from the Finance journal-entry approval gate (still the only money-approval mechanism - see Delegation of Authority). `TENANT_ADMIN` manages any company's items, `ORG_ADMIN` only their own (`assertOrganizationScope`); every employee sees and completes their own assigned items via a self-service "My Actions" page. Open, past-due items surface as "Overdue action items" on both the CEO Dashboard and Company Workspace, linking back to the item's own company. Still v1-scoped: no reassignment history, no reminder notifications for approaching/past due dates (unlike Weekly Reports' reminder cron). |
| **Management reporting** | ✅ Built | Weekly Reports (manager review + hierarchical rollup) covers reporting cadence. New: a Meeting Minutes register (title, date, attendees, notes) with decisions recorded against each meeting - each decision optionally owned and due-dated, tracked through to done. New: a Correspondence log (inbound/outbound, counterpart, subject, date, owner, open/closed status). Both company-level only, same scoping as Action Register (`TENANT_ADMIN` manages any company, `ORG_ADMIN` only their own). |
| **Access by responsibility, enforced server-side** | ✅ Built, solid | Role + organization + department scoping enforced in the backend (not just hidden menu items) — exactly as Frank specified. HR records get extra restriction via HR Case Records' per-case access grants. |

## Department KPI scorecards Frank drafted (Josh Travels)

None of these are in the system yet — the KPI Scorecard module can hold
exactly this shape (KPI / measurement / target / weight), so entering them is
primarily configuration, not new code, **except** where noted.

| Scorecard | Status | Notes |
|---|---|---|
| Sales team (6 KPIs) | ❌ Not entered | Booking value and gross profit must stay separate line items (per Frank) — straightforward with existing KPI fields. |
| Travel operations (6 KPIs) | ❌ Not entered | "Avoidable financial losses" KPI needs confirmed ticketing errors + preventable ADMs tracked separately from airline/embassy-caused delays — may need a small custom field to flag "controllable vs not." |
| Accounts & Finance (7 KPIs) | ❌ Not entered | Ties into the Monday accounts dashboard Frank describes (cash/bank balances, collections, supplier payments due, cash-flow forecast, exceptions) — likely folds into CEO Dashboard phase 2 (org-level drill-down) rather than a standalone screen. |
| Marketing (6 KPIs) | ❌ Not entered | Needs an agreed definition of "qualified lead" and booking attribution with Sales — a business decision, not a system gap. |
| Tours (6 KPIs) | ❌ Not entered | "Tour readiness" and "post-tour reconciliation" are closest to existing concepts (checklist + reconciliation) but not modeled yet. |
| HR (6 KPIs) | ❌ Not entered | |
| Administration (6 KPIs) | ❌ Not entered | "Asset and service-provider management" overlaps with Inventory's existing Company Assets register — reuse, don't duplicate. |
| School Director (8 KPIs) | ❌ Not entered | For Josh Training Institute. Enrolment/fee-collection KPIs would need Training Institute-specific data (enrolments, fee schedules) — currently no dedicated Training Institute module; KPIs could track manually-entered figures until one exists. |
| School Administrative Secretary (7 KPIs) | ❌ Not entered | Same dependency as above. |

## Per-company operating measures (beyond Josh Travels)

Not yet built as dedicated reports. The generic KPI Scorecard system can
represent any of these once targets are agreed, but none have pre-built
reports:

- **Josh Training Institute**: enrolments, fee collections, attendance, completion, course profitability
- **Josh Homes/Construction**: project progress, budget variance, commitments, collections, defects
- **Star Trek Car Hire**: vehicle utilization, revenue per vehicle, maintenance cost, downtime
- **Mikro Lift Microcredit**: loan portfolio, collections, arrears, credit losses, profitability
- **Loopers Club Network**: membership, repeat bookings, trip margin, traveller satisfaction
- **Kwantuni.com**: measures still to be agreed (business model unconfirmed per Frank)

## CEO Dashboard v1 — scope (shipped 2026-12-01)

Frank's "first screen" must answer 5 questions: are we meeting targets, are we
profitable and collecting cash, which companies/departments need attention,
what decisions need my approval, who has outstanding commitments. Every
figure needs its reporting period, source, and last-update time, with
drill-down into what changed / why / proposed action.

**Phase 1 (this build)** — aggregate existing data into one screen, read-only:
1. Financial snapshot per organization + combined: cash/bank position, P&L
   summary for the current period (reuses Finance reports).
2. KPI/targets snapshot: aggregate scorecard achievement % per org/department,
   flagging who's below target (reuses KPI Scorecards + dashboard data).
3. Pending approvals feed: combine Finance journal-entry approvals, leave
   approvals, and other DoA-gated items the CEO can act on into one list.
4. Outstanding commitments: AR aging (unpaid customer invoices) and AP aging
   (vendor bills due) from Invoicing/AP.
5. Every figure tagged with its reporting period and source module.

**Phase 2 (later)** — drill-down detail + "what changed / why / next action"
narratives. This needs a new lightweight capability (a short note a manager
can attach to an underperforming line item) since there's no automatic
"explain this variance" logic possible without that human input.

**Explicitly out of scope for v1**: true group-level consolidation with
intercompany elimination and multi-currency normalization (Frank flags this
as a prerequisite decision to make with Baffour before combining numbers
across businesses) — v1 will show per-organization figures side by side
rather than one blended group number.

## Open decisions for Baffour (not system gaps — business decisions)

- Staff structure, current software (SharePoint/Power BI already in use?),
  and KPI definitions — Frank recommends confirming these before the pilot.
- How group companies should treat intercompany transactions for
  consolidated reporting.
- Whether to pilot on Josh Travels first (Frank's recommendation) before
  rolling out to the other six businesses.
