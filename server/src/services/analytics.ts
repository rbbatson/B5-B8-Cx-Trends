import Database from 'better-sqlite3';
import type { DashboardMetrics } from '../types/index.js';

type CountRow = { name: string; count: number };

export function getDashboardMetrics(db: Database.Database): DashboardMetrics {
  const total = (db.prepare('SELECT COUNT(*) as cnt FROM issues').get() as { cnt: number }).cnt;
  const open = (db.prepare('SELECT COUNT(*) as cnt FROM issues WHERE is_open = 1').get() as { cnt: number }).cnt;
  const closed = (db.prepare('SELECT COUNT(*) as cnt FROM issues WHERE is_closed = 1').get() as { cnt: number }).cnt;
  const highPriOpen = (db.prepare(
    "SELECT COUNT(*) as cnt FROM issues WHERE is_open = 1 AND (severity_bucket = 'Critical' OR severity_bucket = 'High')"
  ).get() as { cnt: number }).cnt;

  const avgAge = (db.prepare('SELECT AVG(issue_age_days) as avg FROM issues').get() as { avg: number | null }).avg || 0;

  const topEquip = db.prepare(
    "SELECT equipment_type as name FROM issues WHERE equipment_type != 'Unknown' GROUP BY equipment_type ORDER BY COUNT(*) DESC LIMIT 1"
  ).get() as { name: string } | undefined;

  const topIssueType = db.prepare(
    "SELECT issue_type as name FROM issues WHERE issue_type != 'Unknown / Review Needed' GROUP BY issue_type ORDER BY COUNT(*) DESC LIMIT 1"
  ).get() as { name: string } | undefined;

  const topParty = db.prepare(
    "SELECT responsible_party as name FROM issues WHERE responsible_party != '' GROUP BY responsible_party ORDER BY COUNT(*) DESC LIMIT 1"
  ).get() as { name: string } | undefined;

  const ownerAwareness = (db.prepare(
    "SELECT COUNT(*) as cnt FROM issues WHERE LOWER(owner_awareness_needed) LIKE '%yes%'"
  ).get() as { cnt: number }).cnt;

  return {
    total_issues: total,
    open_issues: open,
    closed_issues: closed,
    high_priority_open: highPriOpen,
    avg_issue_age_days: Math.round(avgAge),
    most_common_equipment_type: topEquip?.name || 'N/A',
    most_common_issue_type: topIssueType?.name || 'N/A',
    most_active_responsible_party: topParty?.name || 'N/A',
    owner_awareness_count: ownerAwareness,
  };
}

export function getIssuesByEquipmentType(db: Database.Database): CountRow[] {
  return db.prepare(
    'SELECT equipment_type as name, COUNT(*) as count FROM issues GROUP BY equipment_type ORDER BY count DESC'
  ).all() as CountRow[];
}

export function getIssuesByIssueType(db: Database.Database): CountRow[] {
  return db.prepare(
    'SELECT issue_type as name, COUNT(*) as count FROM issues GROUP BY issue_type ORDER BY count DESC'
  ).all() as CountRow[];
}

export function getIssuesByBuilding(db: Database.Database): CountRow[] {
  return db.prepare(
    "SELECT CASE WHEN building = '' THEN 'Unspecified' ELSE building END as name, COUNT(*) as count FROM issues GROUP BY building ORDER BY count DESC"
  ).all() as CountRow[];
}

export function getIssuesByResponsibleParty(db: Database.Database): CountRow[] {
  return db.prepare(
    "SELECT CASE WHEN responsible_party = '' THEN 'Unassigned' ELSE responsible_party END as name, COUNT(*) as count FROM issues GROUP BY responsible_party ORDER BY count DESC"
  ).all() as CountRow[];
}

export function getIssuesByCxPhase(db: Database.Database): CountRow[] {
  return db.prepare(
    "SELECT CASE WHEN cx_phase = '' THEN 'Not Set' ELSE cx_phase END as name, COUNT(*) as count FROM issues GROUP BY cx_phase ORDER BY count DESC"
  ).all() as CountRow[];
}

export function getOpenVsClosed(db: Database.Database): { period: string; open: number; closed: number }[] {
  return db.prepare(`
    SELECT trend_period_month as period,
      SUM(CASE WHEN is_open = 1 THEN 1 ELSE 0 END) as open,
      SUM(CASE WHEN is_closed = 1 THEN 1 ELSE 0 END) as closed
    FROM issues
    WHERE trend_period_month != ''
    GROUP BY trend_period_month
    ORDER BY trend_period_month
  `).all() as { period: string; open: number; closed: number }[];
}

export function getIssueTrendOverTime(db: Database.Database, granularity: 'week' | 'month' = 'month'): { period: string; count: number }[] {
  const field = granularity === 'week' ? 'trend_period_week' : 'trend_period_month';
  return db.prepare(`
    SELECT ${field} as period, COUNT(*) as count
    FROM issues
    WHERE ${field} != ''
    GROUP BY ${field}
    ORDER BY ${field}
  `).all() as { period: string; count: number }[];
}

export function getBellCurveData(db: Database.Database): { period: string; count: number; cumulative: number }[] {
  const trend = db.prepare(`
    SELECT trend_period_week as period, COUNT(*) as count
    FROM issues
    WHERE trend_period_week != ''
    GROUP BY trend_period_week
    ORDER BY trend_period_week
  `).all() as { period: string; count: number }[];

  let cumulative = 0;
  return trend.map(row => {
    cumulative += row.count;
    return { ...row, cumulative };
  });
}

export function getAvgDaysOpenByEquipment(db: Database.Database): { name: string; avg_days: number }[] {
  return db.prepare(`
    SELECT equipment_type as name, ROUND(AVG(issue_age_days)) as avg_days
    FROM issues
    GROUP BY equipment_type
    ORDER BY avg_days DESC
  `).all() as { name: string; avg_days: number }[];
}

export function getAvgDaysOpenByParty(db: Database.Database): { name: string; avg_days: number }[] {
  return db.prepare(`
    SELECT CASE WHEN responsible_party = '' THEN 'Unassigned' ELSE responsible_party END as name,
      ROUND(AVG(issue_age_days)) as avg_days
    FROM issues
    GROUP BY responsible_party
    ORDER BY avg_days DESC
  `).all() as { name: string; avg_days: number }[];
}

export function getRepeatIssues(db: Database.Database): { equipment_tag: string; equipment_type: string; issue_type: string; count: number }[] {
  return db.prepare(`
    SELECT equipment_tag, equipment_type, issue_type, COUNT(*) as count
    FROM issues
    WHERE probable_repeat_issue = 1 AND equipment_tag != ''
    GROUP BY equipment_tag, issue_type
    ORDER BY count DESC
    LIMIT 50
  `).all() as { equipment_tag: string; equipment_type: string; issue_type: string; count: number }[];
}

export function getAgingBuckets(db: Database.Database): { bucket: string; count: number }[] {
  return db.prepare(`
    SELECT
      CASE
        WHEN issue_age_days <= 7 THEN '0-7 days'
        WHEN issue_age_days <= 14 THEN '8-14 days'
        WHEN issue_age_days <= 30 THEN '15-30 days'
        ELSE '30+ days'
      END as bucket,
      COUNT(*) as count
    FROM issues
    WHERE is_open = 1
    GROUP BY bucket
    ORDER BY
      CASE bucket
        WHEN '0-7 days' THEN 1
        WHEN '8-14 days' THEN 2
        WHEN '15-30 days' THEN 3
        ELSE 4
      END
  `).all() as { bucket: string; count: number }[];
}

export function getTradePartySummary(db: Database.Database): {
  name: string;
  total: number;
  open: number;
  closed: number;
  avg_closure_days: number;
}[] {
  return db.prepare(`
    SELECT
      CASE WHEN responsible_party = '' THEN 'Unassigned' ELSE responsible_party END as name,
      COUNT(*) as total,
      SUM(CASE WHEN is_open = 1 THEN 1 ELSE 0 END) as open,
      SUM(CASE WHEN is_closed = 1 THEN 1 ELSE 0 END) as closed,
      ROUND(AVG(CASE WHEN is_closed = 1 THEN issue_age_days ELSE NULL END)) as avg_closure_days
    FROM issues
    GROUP BY responsible_party
    ORDER BY total DESC
  `).all() as { name: string; total: number; open: number; closed: number; avg_closure_days: number }[];
}
