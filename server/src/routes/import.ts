import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import Database from 'better-sqlite3';
import { previewImport, parseExcelFile, parseCsvFile, importData } from '../services/importer.js';

const upload = multer({
  dest: path.join(process.cwd(), 'data', 'uploads'),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (['.xlsx', '.xls', '.csv'].includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only .xlsx, .xls, and .csv files are accepted'));
    }
  },
});

export function createImportRouter(db: Database.Database): Router {
  const router = Router();

  // Upload and preview
  router.post('/preview', upload.single('file'), (req: Request, res: Response) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No file uploaded' });
        return;
      }

      const ext = path.extname(req.file.originalname).toLowerCase();
      const fileType = ext === '.csv' ? 'csv' : 'xlsx';

      const preview = previewImport(req.file.path, fileType as 'xlsx' | 'csv');
      res.json({
        tempPath: req.file.path,
        filename: req.file.originalname,
        fileType,
        ...preview,
      });
    } catch (error) {
      res.status(500).json({ error: `Preview failed: ${(error as Error).message}` });
    }
  });

  // Confirm import
  router.post('/confirm', (req: Request, res: Response) => {
    try {
      const { tempPath, filename, fileType, mapping } = req.body;

      if (!tempPath || !filename || !mapping) {
        res.status(400).json({ error: 'Missing required fields' });
        return;
      }

      if (!fs.existsSync(tempPath)) {
        res.status(400).json({ error: 'Temp file not found. Please re-upload.' });
        return;
      }

      const rows = fileType === 'csv' ? parseCsvFile(tempPath) : parseExcelFile(tempPath);
      const result = importData(db, rows, mapping, filename);

      // Clean up temp file
      try { fs.unlinkSync(tempPath); } catch { /* ignore */ }

      res.json({
        success: true,
        importId: result.importId,
        rowCount: result.rowCount,
      });
    } catch (error) {
      res.status(500).json({ error: `Import failed: ${(error as Error).message}` });
    }
  });

  // List past imports
  router.get('/history', (_req: Request, res: Response) => {
    try {
      const imports = db.prepare('SELECT * FROM imports ORDER BY imported_at DESC').all();
      res.json(imports);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Delete an import and its issues
  router.delete('/:importId', (req: Request, res: Response) => {
    try {
      const { importId } = req.params;
      db.prepare('DELETE FROM issues WHERE import_id = ?').run(importId);
      db.prepare('DELETE FROM imports WHERE id = ?').run(importId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Get/save column mappings
  router.get('/mappings', (_req: Request, res: Response) => {
    const mappings = db.prepare('SELECT * FROM column_mappings ORDER BY created_at DESC').all();
    res.json(mappings);
  });

  router.post('/mappings', (req: Request, res: Response) => {
    const { id, name, mapping } = req.body;
    db.prepare('INSERT OR REPLACE INTO column_mappings (id, name, mapping) VALUES (?, ?, ?)').run(
      id, name, JSON.stringify(mapping)
    );
    res.json({ success: true });
  });

  return router;
}
