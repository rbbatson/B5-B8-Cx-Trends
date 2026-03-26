import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import fs from 'fs';
import Database from 'better-sqlite3';
import { v4 as uuidv4 } from 'uuid';
import { ACC_COLUMN_MAP } from '../types/index.js';
import type { EquipmentRule, IssueTypeRule } from '../types/index.js';
import { processIssueRow, detectRepeatIssues, flagSparePartsIssues } from './classifier.js';

interface ParsedRow {
  [key: string]: string;
}

// Parse Excel file into array of row objects
export function parseExcelFile(filePath: string): ParsedRow[] {
  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  return data.map(row => {
    const normalized: ParsedRow = {};
    for (const [key, value] of Object.entries(row)) {
      normalized[key.trim()] = String(value ?? '').trim();
    }
    return normalized;
  });
}

// Parse CSV file into array of row objects
export function parseCsvFile(filePath: string): ParsedRow[] {
  const content = fs.readFileSync(filePath, 'utf-8');
  const result = Papa.parse<Record<string, string>>(content, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h: string) => h.trim(),
    transform: (v: string) => (v ?? '').trim(),
  });
  return result.data;
}

// Auto-detect column mapping from file headers
export function detectColumnMapping(headers: string[]): Record<string, string> {
  const mapping: Record<string, string> = {};

  for (const header of headers) {
    const trimmed = header.trim();

    // Direct match
    if (ACC_COLUMN_MAP[trimmed]) {
      mapping[trimmed] = ACC_COLUMN_MAP[trimmed];
      continue;
    }

    // Case-insensitive match
    const lowerHeader = trimmed.toLowerCase();
    for (const [accCol, field] of Object.entries(ACC_COLUMN_MAP)) {
      if (accCol.toLowerCase() === lowerHeader) {
        mapping[trimmed] = field;
        break;
      }
    }

    // Fuzzy match on common variations
    if (!mapping[trimmed]) {
      const fuzzyMap: Record<string, string> = {
        'issue id': 'acc_issue_id',
        'issue_id': 'acc_issue_id',
        'issueid': 'acc_issue_id',
        'issue title': 'title',
        'issue status': 'status',
        'issue category': 'category',
        'issue type': 'type',
        'issue description': 'description',
        'assignee': 'assigned_to',
        'assigned': 'assigned_to',
        'created date': 'created_on',
        'create date': 'created_on',
        'date created': 'created_on',
        'due': 'due_date',
        'closed date': 'closed_at',
        'close date': 'closed_at',
        'date closed': 'closed_at',
        'resolved date': 'closed_at',
        'location detail': 'location_details',
        'priority': 'issue_priority',
        'responsible': 'responsible_party',
        'owner awareness': 'owner_awareness_needed',
        'phase': 'cx_phase',
      };
      for (const [fuzzy, field] of Object.entries(fuzzyMap)) {
        if (lowerHeader.includes(fuzzy)) {
          mapping[trimmed] = field;
          break;
        }
      }
    }
  }

  return mapping;
}

// Apply column mapping to normalize row data
function applyMapping(row: ParsedRow, mapping: Record<string, string>): ParsedRow {
  const normalized: ParsedRow = {};

  // Initialize all fields to empty string
  for (const field of Object.values(ACC_COLUMN_MAP)) {
    normalized[field] = '';
  }

  // Map values
  for (const [sourceCol, targetField] of Object.entries(mapping)) {
    if (row[sourceCol] !== undefined) {
      normalized[targetField] = row[sourceCol];
    }
  }

  return normalized;
}

// Import parsed data into SQLite
export function importData(
  db: Database.Database,
  rows: ParsedRow[],
  mapping: Record<string, string>,
  filename: string
): { importId: string; rowCount: number } {
  const importId = uuidv4();

  // Get classification rules
  const equipmentRules = db.prepare('SELECT * FROM equipment_rules WHERE active = 1').all() as EquipmentRule[];
  const issueTypeRules = db.prepare('SELECT * FROM issue_type_rules WHERE active = 1').all() as IssueTypeRule[];

  // Create import record
  db.prepare('INSERT INTO imports (id, filename, row_count) VALUES (?, ?, ?)').run(importId, filename, rows.length);

  // Prepare insert statement
  const fields = [
    'import_id', 'acc_issue_id', 'title', 'status', 'category', 'type', 'description',
    'assigned_to', 'company', 'watchers', 'created_by', 'created_on', 'due_date', 'start_date',
    'location', 'location_details', 'placement', 'root_cause', 'published', 'updated_by',
    'updated_on', 'closed_by', 'closed_at', 'comments', 'created_on_behalf_of', 'cx_phase',
    'issue_priority', 'owner_awareness_needed', 'responsible_party',
    'equipment_tag', 'equipment_type', 'issue_type', 'discipline', 'severity_bucket',
    'issue_age_days', 'is_open', 'is_closed', 'building', 'wing', 'room_or_area',
    'probable_spare_parts_flag', 'probable_repeat_issue', 'trend_period_week', 'trend_period_month'
  ];

  const placeholders = fields.map(() => '?').join(', ');
  const insert = db.prepare(`INSERT INTO issues (${fields.join(', ')}) VALUES (${placeholders})`);

  const insertAll = db.transaction(() => {
    for (const row of rows) {
      const normalized = applyMapping(row, mapping);
      const processed = processIssueRow(normalized, equipmentRules, issueTypeRules);
      const values = fields.map(f => {
        if (f === 'import_id') return importId;
        return processed[f] ?? '';
      });
      insert.run(...values);
    }
  });

  insertAll();

  // Post-processing: detect repeats and spare parts flags
  detectRepeatIssues(db);
  flagSparePartsIssues(db);

  return { importId, rowCount: rows.length };
}

// Preview import: return first N rows with detected mapping
export function previewImport(
  filePath: string,
  fileType: 'xlsx' | 'csv',
  maxRows = 10
): {
  headers: string[];
  mapping: Record<string, string>;
  sampleRows: ParsedRow[];
  totalRows: number;
} {
  const allRows = fileType === 'xlsx' ? parseExcelFile(filePath) : parseCsvFile(filePath);
  const headers = allRows.length > 0 ? Object.keys(allRows[0]) : [];
  const mapping = detectColumnMapping(headers);

  return {
    headers,
    mapping,
    sampleRows: allRows.slice(0, maxRows),
    totalRows: allRows.length,
  };
}
