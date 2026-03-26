// Core issue record as stored in SQLite
export interface IssueRecord {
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
  // Derived fields
  equipment_tag: string;
  equipment_type: string;
  issue_type: string;
  discipline: string;
  severity_bucket: string;
  issue_age_days: number;
  is_open: number; // 0 or 1
  is_closed: number; // 0 or 1
  building: string;
  wing: string;
  room_or_area: string;
  probable_spare_parts_flag: number;
  probable_repeat_issue: number;
  trend_period_week: string;
  trend_period_month: string;
}

// Column mapping for ACC imports
export interface ColumnMapping {
  [accColumnName: string]: string; // maps to our normalized field name
}

export interface ImportSession {
  id: string;
  filename: string;
  imported_at: string;
  row_count: number;
  status: string;
}

export interface SavedView {
  id: string;
  name: string;
  filters: string; // JSON
  sort: string; // JSON
  visible_columns: string; // JSON
  group_by: string;
  created_at: string;
}

export interface EquipmentRule {
  id: number;
  pattern: string;
  equipment_type: string;
  match_field: string; // 'title', 'description', 'location', 'tag'
  priority: number;
  active: number;
}

export interface IssueTypeRule {
  id: number;
  pattern: string;
  issue_type: string;
  match_field: string;
  priority: number;
  active: number;
}

export interface SparePartRule {
  id: number;
  equipment_type: string;
  issue_pattern: string;
  recommended_part: string;
  reason: string;
  min_occurrences: number;
  confidence: string; // 'high', 'medium', 'low'
  active: number;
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

// ACC export column names (as they appear in the export file)
export const ACC_COLUMN_MAP: ColumnMapping = {
  'ID': 'acc_issue_id',
  'Title': 'title',
  'Status': 'status',
  'Category': 'category',
  'Type': 'type',
  'Description': 'description',
  'Assigned to': 'assigned_to',
  'Company': 'company',
  'Watchers': 'watchers',
  'Created by': 'created_by',
  'Created on': 'created_on',
  'Due date': 'due_date',
  'Start date': 'start_date',
  'Location': 'location',
  'Location details': 'location_details',
  'Placement': 'placement',
  'Root cause': 'root_cause',
  'Published': 'published',
  'Updated by': 'updated_by',
  'Updated on': 'updated_on',
  'Closed by': 'closed_by',
  'Closed at': 'closed_at',
  'Comments': 'comments',
  'Created On Behalf of': 'created_on_behalf_of',
  'CX Phase': 'cx_phase',
  'Issue Priority': 'issue_priority',
  'Owner Awareness Needed? (YES if unsure)': 'owner_awareness_needed',
  'Responsible Party': 'responsible_party',
};
