import { Router, Request, Response } from 'express';
import Database from 'better-sqlite3';

export function createRulesRouter(db: Database.Database): Router {
  const router = Router();

  // Equipment rules
  router.get('/equipment', (_req: Request, res: Response) => {
    try {
      const rules = db.prepare('SELECT * FROM equipment_rules ORDER BY priority, pattern').all();
      res.json(rules);
    } catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.post('/equipment', (req: Request, res: Response) => {
    try {
      const { pattern, equipment_type, match_field, priority } = req.body;
      const result = db.prepare(
        'INSERT INTO equipment_rules (pattern, equipment_type, match_field, priority) VALUES (?, ?, ?, ?)'
      ).run(pattern, equipment_type, match_field || 'any', priority || 10);
      res.json({ id: result.lastInsertRowid });
    } catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.put('/equipment/:id', (req: Request, res: Response) => {
    try {
      const { pattern, equipment_type, match_field, priority, active } = req.body;
      db.prepare(
        'UPDATE equipment_rules SET pattern = ?, equipment_type = ?, match_field = ?, priority = ?, active = ? WHERE id = ?'
      ).run(pattern, equipment_type, match_field || 'any', priority || 10, active ?? 1, req.params.id);
      res.json({ success: true });
    } catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.delete('/equipment/:id', (req: Request, res: Response) => {
    try {
      db.prepare('DELETE FROM equipment_rules WHERE id = ?').run(req.params.id);
      res.json({ success: true });
    } catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  // Issue type rules
  router.get('/issue-type', (_req: Request, res: Response) => {
    try {
      const rules = db.prepare('SELECT * FROM issue_type_rules ORDER BY priority, pattern').all();
      res.json(rules);
    } catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.post('/issue-type', (req: Request, res: Response) => {
    try {
      const { pattern, issue_type, match_field, priority } = req.body;
      const result = db.prepare(
        'INSERT INTO issue_type_rules (pattern, issue_type, match_field, priority) VALUES (?, ?, ?, ?)'
      ).run(pattern, issue_type, match_field || 'any', priority || 10);
      res.json({ id: result.lastInsertRowid });
    } catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.put('/issue-type/:id', (req: Request, res: Response) => {
    try {
      const { pattern, issue_type, match_field, priority, active } = req.body;
      db.prepare(
        'UPDATE issue_type_rules SET pattern = ?, issue_type = ?, match_field = ?, priority = ?, active = ? WHERE id = ?'
      ).run(pattern, issue_type, match_field || 'any', priority || 10, active ?? 1, req.params.id);
      res.json({ success: true });
    } catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.delete('/issue-type/:id', (req: Request, res: Response) => {
    try {
      db.prepare('DELETE FROM issue_type_rules WHERE id = ?').run(req.params.id);
      res.json({ success: true });
    } catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  // Spare part rules
  router.get('/spare-parts', (_req: Request, res: Response) => {
    try {
      const rules = db.prepare('SELECT * FROM spare_part_rules ORDER BY equipment_type, issue_pattern').all();
      res.json(rules);
    } catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.post('/spare-parts', (req: Request, res: Response) => {
    try {
      const { equipment_type, issue_pattern, recommended_part, reason, min_occurrences, confidence } = req.body;
      const result = db.prepare(
        'INSERT INTO spare_part_rules (equipment_type, issue_pattern, recommended_part, reason, min_occurrences, confidence) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(equipment_type || '', issue_pattern, recommended_part, reason || '', min_occurrences || 3, confidence || 'medium');
      res.json({ id: result.lastInsertRowid });
    } catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.put('/spare-parts/:id', (req: Request, res: Response) => {
    try {
      const { equipment_type, issue_pattern, recommended_part, reason, min_occurrences, confidence, active } = req.body;
      db.prepare(
        'UPDATE spare_part_rules SET equipment_type = ?, issue_pattern = ?, recommended_part = ?, reason = ?, min_occurrences = ?, confidence = ?, active = ? WHERE id = ?'
      ).run(equipment_type || '', issue_pattern, recommended_part, reason || '', min_occurrences || 3, confidence || 'medium', active ?? 1, req.params.id);
      res.json({ success: true });
    } catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.delete('/spare-parts/:id', (req: Request, res: Response) => {
    try {
      db.prepare('DELETE FROM spare_part_rules WHERE id = ?').run(req.params.id);
      res.json({ success: true });
    } catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  // Saved views
  router.get('/views', (_req: Request, res: Response) => {
    try {
      const views = db.prepare('SELECT * FROM saved_views ORDER BY created_at DESC').all();
      res.json(views);
    } catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.post('/views', (req: Request, res: Response) => {
    try {
      const { id, name, filters, sort, visible_columns, group_by } = req.body;
      db.prepare(
        'INSERT OR REPLACE INTO saved_views (id, name, filters, sort, visible_columns, group_by) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(id, name, JSON.stringify(filters || {}), JSON.stringify(sort || []), JSON.stringify(visible_columns || []), group_by || '');
      res.json({ success: true });
    } catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.delete('/views/:id', (req: Request, res: Response) => {
    try {
      db.prepare('DELETE FROM saved_views WHERE id = ?').run(req.params.id);
      res.json({ success: true });
    } catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  // Re-classify all issues using current rules
  router.post('/reclassify', (_req: Request, res: Response) => {
    try {
      const { processIssueRow } = require('../services/classifier.js');
      const equipRules = db.prepare('SELECT * FROM equipment_rules WHERE active = 1').all();
      const issueRules = db.prepare('SELECT * FROM issue_type_rules WHERE active = 1').all();
      const issues = db.prepare('SELECT * FROM issues WHERE equipment_type_override IS NULL').all() as Record<string, string>[];

      const update = db.prepare(`
        UPDATE issues SET equipment_tag = ?, equipment_type = ?, issue_type = ?, discipline = ?,
          severity_bucket = ?, issue_age_days = ?, is_open = ?, is_closed = ?, building = ?, wing = ?,
          room_or_area = ?, trend_period_week = ?, trend_period_month = ?
        WHERE id = ?
      `);

      const reclassify = db.transaction(() => {
        for (const issue of issues) {
          const processed = processIssueRow(issue, equipRules, issueRules);
          update.run(
            processed.equipment_tag, processed.equipment_type, processed.issue_type,
            processed.discipline, processed.severity_bucket, processed.issue_age_days,
            processed.is_open, processed.is_closed, processed.building, processed.wing,
            processed.room_or_area, processed.trend_period_week, processed.trend_period_month,
            issue.id
          );
        }
      });

      reclassify();

      // Re-run post-processing
      const { detectRepeatIssues, flagSparePartsIssues } = require('../services/classifier.js');
      detectRepeatIssues(db);
      flagSparePartsIssues(db);

      res.json({ success: true, reclassified: issues.length });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  return router;
}
