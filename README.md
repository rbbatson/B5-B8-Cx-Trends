# ACC Issues Analyzer

A local-first desktop tool for analyzing Autodesk Construction Cloud (ACC) Issues exports. Built for a single user on Windows, runs in Chrome via localhost.

## Quick Start

```bash
# Install all dependencies
npm run install:all

# Run in development mode (frontend + backend)
npm run dev
```

Then open **http://localhost:3000** in Google Chrome.

## Production Build

```bash
# Build frontend and start server
npm run setup
npm start
```

Then open **http://localhost:3001** in Google Chrome.

## Features

- **Import** ACC Issues exports (.xlsx, .csv) with drag-and-drop
- **Auto-classify** equipment type and issue type using rule-based engines
- **Dashboard** with summary cards, charts, and aging buckets
- **Spreadsheet-style grid** with sorting, filtering, search, and detail panel
- **10+ interactive charts** including trend lines, bell-curve distribution, and CX phase breakdown
- **Spare parts recommendations** based on recurring issue patterns
- **Editable classification rules** for equipment, issue types, and spare parts
- **Manual override** for equipment/issue type on individual issues
- **Print-friendly** layouts for dashboards and reports
- **CSV export** for filtered issue lists
- **Local SQLite storage** - all data stays on your machine

## Tech Stack

| Component | Technology |
|-----------|------------|
| Frontend | React 18 + TypeScript + Vite |
| Data Grid | AG Grid Community |
| Charts | Recharts |
| Backend | Node.js + Express + TypeScript |
| Database | SQLite (better-sqlite3) |
| File Parsing | xlsx + papaparse |

## Pages

1. **Dashboard** - Summary cards, key charts, aging buckets
2. **Import** - Drag-and-drop upload, column mapping preview, import history
3. **Issues Grid** - AG Grid with filters, search, detail panel, CSV export
4. **Analytics** - All 10+ chart types including bell-curve distribution
5. **Spare Parts** - Recommendation table with confidence levels
6. **Settings** - Editable equipment/issue type/spare part rules, re-classify

## Project Structure

```
acc-issues-analyzer/
├── client/                 # React frontend
│   └── src/
│       ├── pages/          # Dashboard, Import, Issues, Analytics, SpareParts, Settings
│       ├── services/       # API client
│       ├── types/          # TypeScript interfaces
│       └── styles/         # Global CSS with print styles
├── server/                 # Express backend
│   └── src/
│       ├── db/             # SQLite schema and initialization
│       ├── routes/         # API endpoints
│       ├── services/       # Classifier, importer, analytics, spare parts
│       └── types/          # Shared types and ACC column mapping
└── package.json            # Root with dev/build scripts
```

## Sample Data

Click "Load Sample Data" on the Dashboard or Import page to load 25 realistic ACC issues for testing.
