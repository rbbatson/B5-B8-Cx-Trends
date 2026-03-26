import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { getDb, initializeDatabase } from './db/schema.js';
import { createImportRouter } from './routes/import.js';
import { createIssuesRouter } from './routes/issues.js';
import { createAnalyticsRouter } from './routes/analytics.js';
import { createRulesRouter } from './routes/rules.js';
import { createSeedRouter } from './routes/seed.js';

const PORT = process.env.PORT || 3001;
const app = express();

// Initialize database
const db = getDb();
initializeDatabase(db);

// Ensure upload directory exists
const uploadDir = path.join(process.cwd(), 'data', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Serve static client build
const clientBuild = path.join(process.cwd(), '..', 'client', 'dist');
if (fs.existsSync(clientBuild)) {
  app.use(express.static(clientBuild));
}

// API Routes
app.use('/api/import', createImportRouter(db));
app.use('/api/issues', createIssuesRouter(db));
app.use('/api/analytics', createAnalyticsRouter(db));
app.use('/api/rules', createRulesRouter(db));
app.use('/api/seed', createSeedRouter(db));

// Health check
app.get('/api/health', (_req, res) => {
  const issueCount = (db.prepare('SELECT COUNT(*) as cnt FROM issues').get() as { cnt: number }).cnt;
  res.json({ status: 'ok', issues: issueCount });
});

// SPA fallback
app.get('*', (_req, res) => {
  const indexPath = path.join(clientBuild, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.json({ message: 'ACC Issues Analyzer API is running. Client not built yet. Run: cd client && npm run build' });
  }
});

app.listen(PORT, () => {
  console.log(`\n  ACC Issues Analyzer`);
  console.log(`  Server running at http://localhost:${PORT}`);
  console.log(`  Open in Chrome: http://localhost:${PORT}\n`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close();
  process.exit(0);
});
