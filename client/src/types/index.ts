export interface Issue {
  id: number;
  import_id: string;
  acc_issue_id: string;
  title: string;
  status: string;
  category: string;
  type: string;
  description: string;
  assigned_to: string;
  company: string;
  watchers: string;
  created_by: string;
  created_on: string;
  due_date: string;
  start_date: string;
  location: string;
  location_details: string;
  placement: string;
  root_cause: string;
  published: string;
  updated_by: string;
  updated_on: string;
  closed_by: string;
  closed_at: string;
  comments: string;
  created_on_behalf_of: string;
  cx_phase: string;
  issue_priority: string;
  owner_awareness_needed: string;
  responsible_party: string;
  equipment_tag: string;
  equipment_type: string;
  issue_type: string;
  discipline: string;
  severity_bucket: string;
  issue_age_days: number;
  is_open: number;
  is_closed: number;
  building: string;
  wing: string;
  room_or_area: string;
  probable_spare_parts_flag: number;
  probable_repeat_issue: number;
  trend_period_week: string;
  trend_period_month: string;
}

export interface DashboardMetrics {
  total_issues: number;
  open_issues: number;
  closed_issues: number;
  high_priority_open: number;
  avg_issue_age_days: number;
  most_common_equipment_type: string;
  most_common_issue_type: string;
  most_active_responsible_party: string;
  owner_awareness_count: number;
}

export interface ChartDataPoint {
  name: string;
  count: number;
}

export interface TrendDataPoint {
  period: string;
  count: number;
}

export interface OpenClosedDataPoint {
  period: string;
  open: number;
  closed: number;
}

export interface BellCurveDataPoint {
  period: string;
  count: number;
  cumulative: number;
}

export interface SparePartRecommendation {
  equipment_type: string;
  issue_pattern: string;
  recommended_part: string;
  reason: string;
  confidence: string;
  frequency: number;
  affected_issues: number;
}

export interface RepeatIssue {
  equipment_tag: string;
  equipment_type: string;
  issue_type: string;
  count: number;
}

export interface TradePartySummary {
  name: string;
  total: number;
  open: number;
  closed: number;
  avg_closure_days: number;
}

export interface FilterOptions {
  statuses: string[];
  equipment_types: string[];
  issue_types: string[];
  buildings: string[];
  responsible_parties: string[];
  cx_phases: string[];
  severity_buckets: string[];
  companies: string[];
}

export interface ImportPreview {
  tempPath: string;
  filename: string;
  fileType: string;
  headers: string[];
  mapping: Record<string, string>;
  sampleRows: Record<string, string>[];
  totalRows: number;
}
