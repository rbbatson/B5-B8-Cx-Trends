import { Router, Request, Response } from 'express';
import Database from 'better-sqlite3';

export function createIssuesRouter(db: Database.Database): Router {
  const router = Router();

  // Get all issues with filtering, sorting, pagination
  router.get('/', (req: Request, res: Response) => {
    try {
      const {
        page = '1',
        limit = '100',
        sort = 'created_on',
        order = 'DESC',
        search = '',
        status,
        equipment_type,
        issue_type,
        building,
        responsible_party,
        cx_phase,
        is_open,
        severity_bucket,
        import_id,
      } = req.query;

      const conditions: string[] = [];
      const params: unknown[] = [];

      if (search) {
        conditions.push('(title LIKE ? OR description LIKE ? OR acc_issue_id LIKE ? OR equipment_tag LIKE ?)');
        const searchParam = `%${search}%`;
        params.push(searchParam, searchParam, searchParam, searchParam);
      }
      if (status) { conditions.push('status = ?'); params.push(status); }
      if (equipment_type) { conditions.push('equipment_type = ?'); params.push(equipment_type); }
      if (issue_type) { conditions.push('issue_type = ?'); params.push(issue_type); }
      if (building) { conditions.push('building = ?'); params.push(building); }
      if (responsible_party) { conditions.push('responsible_party = ?'); params.push(responsible_party); }
      if (cx_phase) { conditions.push('cx_phase = ?'); params.push(cx_phase); }
      if (is_open !== undefined) { conditions.push('is_open = ?'); params.push(is_open); }
      if (severity_bucket) { conditions.push('severity_bucket = ?'); params.push(severity_bucket); }
      if (import_id) { conditions.push('import_id = ?'); params.push(import_id); }

      const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      // Validate sort column
      const allowedSort = [
        'id', 'acc_issue_id', 'title', 'status', 'category', 'type', 'equipment_type',
        'issue_type', 'company', 'responsible_party', 'cx_phase', 'issue_priority',
        'created_on', 'due_date', 'closed_at', 'building', 'issue_age_days', 'severity_bucket',
      ];
      const sortCol = allowedSort.includes(sort as string) ? sort : 'created_on';
      const sortOrder = (order as string).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

      const pageNum = Math.max(1, parseInt(page as string, 10));
      const limitNum = Math.min(1000, Math.max(1, parseInt(limit as string, 10)));
      const offset = (pageNum - 1) * limitNum;

      const totalResult = db.prepare(`SELECT COUNT(*) as cnt FROM issues ${where}`).get(...params) as { cnt: number };

      const issues = db.prepare(
        `SELECT * FROM issues ${where} ORDER BY ${sortCol} ${sortOrder} LIMIT ? OFFSET ?`
      ).all(...params, limitNum, offset);

      res.json({
        issues,
        total: totalResult.cnt,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(totalResult.cnt / limitNum),
      });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Get single issue
  router.get('/:id', (req: Request, res: Response) => {
    try {
      const issue = db.prepare('SELECT * FROM issues WHERE id = ?').get(req.params.id);
      if (!issue) {
        res.status(404).json({ error: 'Issue not found' });
        return;
      }
      res.json(issue);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Update issue (manual override)
  router.patch('/:id', (req: Request, res: Response) => {
    try {
      const { equipment_type_override, issue_type_override } = req.body;
      const updates: string[] = [];
      const params: unknown[] = [];

      if (equipment_type_override !== undefined) {
        updates.push('equipment_type_override = ?', 'equipment_type = ?');
        params.push(equipment_type_override, equipment_type_override);
      }
      if (issue_type_override !== undefined) {
        updates.push('issue_type_override = ?', 'issue_type = ?');
        params.push(issue_type_override, issue_type_override);
      }

      if (updates.length > 0) {
        params.push(req.params.id);
        db.prepare(`UPDATE issues SET ${updates.join(', ')} WHERE id = ?`).run(...params);
      }

      const issue = db.prepare('SELECT * FROM issues WHERE id = ?').get(req.params.id);
      res.json(issue);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Get distinct values for filters
  router.get('/filters/options', (_req: Request, res: Response) => {
    try {
      const getDistinct = (col: string) =>
        (db.prepare(`SELECT DISTINCT ${col} as value FROM issues WHERE ${col} != '' ORDER BY ${col}`).all() as { value: string }[])
          .map(r => r.value);

      res.json({
        statuses: getDistinct('status'),
        equipment_types: getDistinct('equipment_type'),
        issue_types: getDistinct('issue_type'),
        buildings: getDistinct('building'),
        responsible_parties: getDistinct('responsible_party'),
        cx_phases: getDistinct('cx_phase'),
        severity_buckets: getDistinct('severity_bucket'),
        companies: getDistinct('company'),
      });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Export filtered issues as CSV
  router.get('/export/csv', (req: Request, res: Response) => {
    try {
      // Re-use the same filter logic
      const { search, status, equipment_type, issue_type, building, responsible_party } = req.query;
      const conditions: string[] = [];
      const params: unknown[] = [];

      if (search) {
        conditions.push('(title LIKE ? OR description LIKE ?)');
        params.push(`%${search}%`, `%${search}%`);
      }
      if (status) { conditions.push('status = ?'); params.push(status); }
      if (equipment_type) { conditions.push('equipment_type = ?'); params.push(equipment_type); }
      if (issue_type) { conditions.push('issue_type = ?'); params.push(issue_type); }
      if (building) { conditions.push('building = ?'); params.push(building); }
      if (responsible_party) { conditions.push('responsible_party = ?'); params.push(responsible_party); }

      const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const issues = db.prepare(`SELECT * FROM issues ${where} ORDER BY created_on DESC`).all(...params) as Record<string, unknown>[];

      if (issues.length === 0) {
        res.status(404).json({ error: 'No issues found' });
        return;
      }

      const headers = Object.keys(issues[0]);
      const csvRows = [
        headers.join(','),
        ...issues.map(row =>
          headers.map(h => {
            const val = String(row[h] ?? '');
            return val.includes(',') || val.includes('"') || val.includes('\n')
              ? `"${val.replace(/"/g, '""')}"` : val;
          }).join(',')
        ),
      ];

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=issues_export.csv');
      res.send(csvRows.join('\n'));
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  return router;
}
