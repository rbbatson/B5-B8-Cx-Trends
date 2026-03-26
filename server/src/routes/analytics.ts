import { Router, Request, Response } from 'express';
import Database from 'better-sqlite3';
import * as analyticsService from '../services/analytics.js';
import { generateRecommendations } from '../services/spareparts.js';

export function createAnalyticsRouter(db: Database.Database): Router {
  const router = Router();

  router.get('/dashboard', (_req: Request, res: Response) => {
    try {
      res.json(analyticsService.getDashboardMetrics(db));
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  router.get('/by-equipment-type', (_req: Request, res: Response) => {
    try { res.json(analyticsService.getIssuesByEquipmentType(db)); }
    catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.get('/by-issue-type', (_req: Request, res: Response) => {
    try { res.json(analyticsService.getIssuesByIssueType(db)); }
    catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.get('/by-building', (_req: Request, res: Response) => {
    try { res.json(analyticsService.getIssuesByBuilding(db)); }
    catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.get('/by-responsible-party', (_req: Request, res: Response) => {
    try { res.json(analyticsService.getIssuesByResponsibleParty(db)); }
    catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.get('/by-cx-phase', (_req: Request, res: Response) => {
    try { res.json(analyticsService.getIssuesByCxPhase(db)); }
    catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.get('/open-vs-closed', (_req: Request, res: Response) => {
    try { res.json(analyticsService.getOpenVsClosed(db)); }
    catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.get('/trend', (req: Request, res: Response) => {
    try {
      const granularity = req.query.granularity === 'week' ? 'week' : 'month';
      res.json(analyticsService.getIssueTrendOverTime(db, granularity));
    } catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.get('/bell-curve', (_req: Request, res: Response) => {
    try { res.json(analyticsService.getBellCurveData(db)); }
    catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.get('/avg-days-by-equipment', (_req: Request, res: Response) => {
    try { res.json(analyticsService.getAvgDaysOpenByEquipment(db)); }
    catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.get('/avg-days-by-party', (_req: Request, res: Response) => {
    try { res.json(analyticsService.getAvgDaysOpenByParty(db)); }
    catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.get('/repeat-issues', (_req: Request, res: Response) => {
    try { res.json(analyticsService.getRepeatIssues(db)); }
    catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.get('/aging-buckets', (_req: Request, res: Response) => {
    try { res.json(analyticsService.getAgingBuckets(db)); }
    catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.get('/trade-summary', (_req: Request, res: Response) => {
    try { res.json(analyticsService.getTradePartySummary(db)); }
    catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  router.get('/spare-parts', (_req: Request, res: Response) => {
    try { res.json(generateRecommendations(db)); }
    catch (error) { res.status(500).json({ error: (error as Error).message }); }
  });

  return router;
}
