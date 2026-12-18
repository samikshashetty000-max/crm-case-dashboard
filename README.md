# Casebook: CRM support case dashboard

[![CI and deploy](https://github.com/samikshashetty000-max/crm-case-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/samikshashetty000-max/crm-case-dashboard/actions/workflows/ci.yml)

**Live app: https://samikshashetty000-max.github.io/crm-case-dashboard/**

A customer-service dashboard of the kind support teams use in Dynamics 365 Customer Service or Salesforce Service Cloud, built from scratch as a single-page app. It runs entirely in the browser on synthetic data, and your edits are saved in local storage.

![Dashboard](docs/dashboard.png)

## Features

- **Overview dashboard**: open, breached and at-risk counts, resolutions in the last 7 days, median time to resolve and SLA hit rate. Every number links to the filtered queue behind it.
- **Charts built by hand in SVG**: created vs resolved per day with a crosshair tooltip, direct end labels and a table view; bar lists by status, priority and owner.
- **SLA engine**: targets by priority (Critical 4h, High 8h, Normal 24h, Low 72h). Open cases are on track, at risk (last quarter of the window, minimum 2h) or breached, with live countdowns; resolved cases are met or missed.
- **Case queue**: search, filters for status, priority, owner and SLA, sortable columns and pagination. All filter state lives in the URL, so any view can be bookmarked or shared. Press `/` to jump to search.
- **Case detail**: change status, priority and owner; every change is written to the case timeline; add internal notes.
- **New case form** with inline validation, focus management and an account picker.
- **Accessible and responsive**: semantic tables and landmarks, keyboard support, skip link, colour never used alone (icons and labels on every status), light and dark themes.

![Case detail](docs/case.png)

## Stack

React 19, TypeScript, Vite, React Router (hash routing so deep links work on GitHub Pages), Vitest and Testing Library, oxlint. No UI or chart libraries. GitHub Actions runs lint, type check, tests and build on every push and pull request, then publishes `main` to GitHub Pages.

```
src/
  lib/types.ts       domain model and SLA targets
  lib/sla.ts         SLA state and countdowns
  lib/data.ts        seeded synthetic data generator
  lib/metrics.ts     KPIs and chart series
  lib/filters.ts     queue filtering, sorting and URL sync
  lib/state.ts       reducer for case updates, persisted to localStorage
  components/        chart, bar list, badges, layout
  pages/             dashboard, queue, case detail, new case
```

## Run locally

```bash
npm ci
npm run dev     # http://localhost:5173/crm-case-dashboard/
npm test
npm run build
```

## Data

All data is generated in the browser from a fixed seed. Company names are Microsoft's fictional sample companies (Contoso, Fabrikam, Northwind and so on), people are invented, and all email addresses use example.com. Use **Reset demo data** in the sidebar to start fresh.

## License

MIT
