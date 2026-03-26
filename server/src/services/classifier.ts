import Database from 'better-sqlite3';
import type { EquipmentRule, IssueTypeRule } from '../types/index.js';

// Extract equipment tag from text using common data center / construction patterns
export function extractEquipmentTag(text: string): string {
  if (!text) return '';

  // Common equipment tag patterns in data center / construction
  const patterns = [
    // Alphanumeric tags like 5DP21ATS9, 6DM23MSB1
    /\b(\d[A-Z]{1,3}\d{1,3}[A-Z]{2,5}\d{1,3})\b/,
    // SKID-style tags
    /\b(SKID[-\s]?[A-Z0-9]+-?\d+)\b/i,
    // Tags like UD1, ATS-1, MSB-2
    /\b([A-Z]{2,5}[-\s]?[A-Z]?\d{1,4}[-\s]?[A-Z]?\d{0,4})\b/,
    // Tags with dashes like AHU-01, RTU-3A
    /\b([A-Z]{2,4}-\d{1,4}[A-Z]?)\b/,
    // Generic equipment tags
    /\b((?:ATS|MSB|PDU|RPP|CRAH|CRAC|CDU|AHU|RTU|UPS|VFD|MCC|SWG|XFMR)[-\s]?\d*[A-Z]?[-\s]?\d*)\b/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[1].toUpperCase().trim();
  }
  return '';
}

// Classify equipment type using rules from DB
export function classifyEquipmentType(
  title: string,
  description: string,
  location: string,
  equipmentTag: string,
  rules: EquipmentRule[]
): string {
  const searchTexts: Record<string, string> = {
    title: (title || '').toLowerCase(),
    description: (description || '').toLowerCase(),
    location: (location || '').toLowerCase(),
    tag: (equipmentTag || '').toLowerCase(),
    any: `${title} ${description} ${location} ${equipmentTag}`.toLowerCase(),
  };

  // Sort by priority (lower = higher priority)
  const sortedRules = [...rules].sort((a, b) => a.priority - b.priority);

  for (const rule of sortedRules) {
    if (!rule.active) continue;
    const field = rule.match_field || 'any';
    const text = searchTexts[field] || searchTexts.any;
    if (text.includes(rule.pattern.toLowerCase())) {
      return rule.equipment_type;
    }
  }

  return 'Unknown';
}

// Classify issue type using rules from DB
export function classifyIssueType(
  title: string,
  description: string,
  comments: string,
  category: string,
  type: string,
  rules: IssueTypeRule[]
): string {
  const searchTexts: Record<string, string> = {
    title: (title || '').toLowerCase(),
    description: (description || '').toLowerCase(),
    comments: (comments || '').toLowerCase(),
    category: (category || '').toLowerCase(),
    type: (type || '').toLowerCase(),
    any: `${title} ${description} ${comments} ${category} ${type}`.toLowerCase(),
  };

  const sortedRules = [...rules].sort((a, b) => a.priority - b.priority);

  for (const rule of sortedRules) {
    if (!rule.active) continue;
    const field = rule.match_field || 'any';
    const text = searchTexts[field] || searchTexts.any;
    if (text.includes(rule.pattern.toLowerCase())) {
      return rule.issue_type;
    }
  }

  return 'Unknown / Review Needed';
}

// Parse location into building, wing, room/area
export function parseLocation(location: string, locationDetails: string): {
  building: string;
  wing: string;
  roomOrArea: string;
} {
  const fullLocation = `${location || ''} ${locationDetails || ''}`.trim();

  let building = '';
  let wing = '';
  let roomOrArea = '';

  // Building patterns
  const buildingMatch = fullLocation.match(/(?:building|bldg|bld)\s*(\d+|[A-Z])/i)
    || fullLocation.match(/\bB(\d+)\b/)
    || fullLocation.match(/^(\d+)\s*[-–>]/);
  if (buildingMatch) {
    building = `Building ${buildingMatch[1]}`;
  }

  // Wing patterns
  const wingMatch = fullLocation.match(/(?:wing)\s*([A-Z0-9]+)/i)
    || fullLocation.match(/\b([A-Z])\s*wing\b/i)
    || fullLocation.match(/\b([A-Z])\s+(?:side|section)\b/i);
  if (wingMatch) {
    wing = `${wingMatch[1].toUpperCase()} Wing`;
  }

  // Room/area patterns
  const roomMatch = fullLocation.match(/(?:room|rm)\s*([A-Z0-9-]+)/i)
    || fullLocation.match(/\b((?:Power|Mech|Elec|Data|Server)\s*(?:Room)?\s*[A-Z]?\d+[A-Z]?)\b/i)
    || fullLocation.match(/\b([A-Z]\d{2,4}[A-Z]?)\b/);
  if (roomMatch) {
    roomOrArea = roomMatch[1].trim();
  }

  // Fallback: use the location as-is if nothing matched
  if (!building && !wing && !roomOrArea && fullLocation) {
    roomOrArea = fullLocation.substring(0, 100);
  }

  return { building, wing, roomOrArea };
}

// Determine severity bucket from priority
export function determineSeverityBucket(priority: string): string {
  const p = (priority || '').toLowerCase().trim();
  if (p.includes('critical') || p.includes('urgent') || p === '1') return 'Critical';
  if (p.includes('high') || p === '2') return 'High';
  if (p.includes('medium') || p.includes('normal') || p === '3') return 'Medium';
  if (p.includes('low') || p === '4') return 'Low';
  if (p.includes('none') || p === '5') return 'None';
  return 'Unset';
}

// Calculate issue age in days
export function calculateIssueAge(createdOn: string, closedAt: string): number {
  if (!createdOn) return 0;
  try {
    const created = new Date(createdOn);
    const end = closedAt ? new Date(closedAt) : new Date();
    if (isNaN(created.getTime())) return 0;
    if (closedAt && isNaN(end.getTime())) return 0;
    return Math.max(0, Math.floor((end.getTime() - created.getTime()) / (1000 * 60 * 60 * 24)));
  } catch {
    return 0;
  }
}

// Determine week period string (YYYY-Www)
export function getWeekPeriod(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    const year = d.getFullYear();
    const startOfYear = new Date(year, 0, 1);
    const days = Math.floor((d.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24));
    const week = Math.ceil((days + startOfYear.getDay() + 1) / 7);
    return `${year}-W${String(week).padStart(2, '0')}`;
  } catch {
    return '';
  }
}

// Determine month period string (YYYY-MM)
export function getMonthPeriod(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  } catch {
    return '';
  }
}

// Determine discipline from equipment type
export function determineDiscipline(equipmentType: string): string {
  const electrical = ['ATS', 'Main Switchboard', 'Switchboard', 'Switchgear', 'Breaker', 'PDU', 'RPP', 'UPS', 'Transformer', 'Panelboard', 'VFD', 'Generator', 'Meter'];
  const mechanical = ['CRAH', 'CRAC', 'CDU', 'AHU', 'RTU', 'Pump', 'Chiller', 'Boiler', 'Valve', 'Actuator', 'Condenser', 'Cooling Tower', 'Fan', 'Damper'];
  const controls = ['BAS Controller', 'Sensor'];
  const fireProt = ['Fire Alarm'];

  if (electrical.includes(equipmentType)) return 'Electrical';
  if (mechanical.includes(equipmentType)) return 'Mechanical';
  if (controls.includes(equipmentType)) return 'Controls';
  if (fireProt.includes(equipmentType)) return 'Fire Protection';
  return 'General';
}

// Process a single issue row and compute all derived fields
export function processIssueRow(
  row: Record<string, string>,
  equipmentRules: EquipmentRule[],
  issueTypeRules: IssueTypeRule[]
): Record<string, unknown> {
  const title = row.title || '';
  const description = row.description || '';
  const location = row.location || '';
  const locationDetails = row.location_details || '';
  const comments = row.comments || '';
  const category = row.category || '';
  const type = row.type || '';
  const createdOn = row.created_on || '';
  const closedAt = row.closed_at || '';
  const status = (row.status || '').toLowerCase();
  const priority = row.issue_priority || '';

  const combinedText = `${title} ${description} ${location}`;
  const equipmentTag = extractEquipmentTag(combinedText);
  const equipmentType = classifyEquipmentType(title, description, location, equipmentTag, equipmentRules);
  const issueType = classifyIssueType(title, description, comments, category, type, issueTypeRules);
  const { building, wing, roomOrArea } = parseLocation(location, locationDetails);

  const isOpen = !['closed', 'resolved', 'done', 'complete', 'completed'].includes(status);
  const isClosed = !isOpen;

  return {
    ...row,
    equipment_tag: equipmentTag,
    equipment_type: equipmentType,
    issue_type: issueType,
    discipline: determineDiscipline(equipmentType),
    severity_bucket: determineSeverityBucket(priority),
    issue_age_days: calculateIssueAge(createdOn, closedAt),
    is_open: isOpen ? 1 : 0,
    is_closed: isClosed ? 1 : 0,
    building,
    wing,
    room_or_area: roomOrArea,
    probable_spare_parts_flag: 0, // Computed after all issues inserted
    probable_repeat_issue: 0,
    trend_period_week: getWeekPeriod(createdOn),
    trend_period_month: getMonthPeriod(createdOn),
  };
}

// Detect repeat issues (title + equipment similarity)
export function detectRepeatIssues(db: Database.Database): void {
  // Flag issues that share similar equipment_tag + issue_type combinations
  db.exec(`
    UPDATE issues SET probable_repeat_issue = 1
    WHERE id IN (
      SELECT i.id FROM issues i
      INNER JOIN (
        SELECT equipment_tag, issue_type, COUNT(*) as cnt
        FROM issues
        WHERE equipment_tag != '' AND issue_type != 'Unknown / Review Needed'
        GROUP BY equipment_tag, issue_type
        HAVING cnt >= 2
      ) dups ON i.equipment_tag = dups.equipment_tag AND i.issue_type = dups.issue_type
      WHERE i.equipment_tag != ''
    )
  `);
}

// Flag issues that likely need spare parts
export function flagSparePartsIssues(db: Database.Database): void {
  const rules = db.prepare('SELECT * FROM spare_part_rules WHERE active = 1').all() as Array<{
    equipment_type: string;
    issue_pattern: string;
    min_occurrences: number;
  }>;

  for (const rule of rules) {
    const pattern = `%${rule.issue_pattern}%`;
    if (rule.equipment_type) {
      db.prepare(`
        UPDATE issues SET probable_spare_parts_flag = 1
        WHERE equipment_type = ? AND (
          LOWER(title) LIKE LOWER(?) OR LOWER(description) LIKE LOWER(?) OR LOWER(issue_type) LIKE LOWER(?)
        )
      `).run(rule.equipment_type, pattern, pattern, pattern);
    } else {
      db.prepare(`
        UPDATE issues SET probable_spare_parts_flag = 1
        WHERE (
          LOWER(title) LIKE LOWER(?) OR LOWER(description) LIKE LOWER(?) OR LOWER(issue_type) LIKE LOWER(?)
        )
      `).run(pattern, pattern, pattern);
    }
  }
}
