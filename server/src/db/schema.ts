import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DATA_DIR = path.join(process.cwd(), 'data');

export function getDb(): Database.Database {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const dbPath = path.join(DATA_DIR, 'acc_issues.db');
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  return db;
}

export function initializeDatabase(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS imports (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      imported_at TEXT NOT NULL DEFAULT (datetime('now')),
      row_count INTEGER DEFAULT 0,
      status TEXT DEFAULT 'completed'
    );

    CREATE TABLE IF NOT EXISTS issues (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      import_id TEXT NOT NULL,
      acc_issue_id TEXT DEFAULT '',
      title TEXT DEFAULT '',
      status TEXT DEFAULT '',
      category TEXT DEFAULT '',
      type TEXT DEFAULT '',
      description TEXT DEFAULT '',
      assigned_to TEXT DEFAULT '',
      company TEXT DEFAULT '',
      watchers TEXT DEFAULT '',
      created_by TEXT DEFAULT '',
      created_on TEXT DEFAULT '',
      due_date TEXT DEFAULT '',
      start_date TEXT DEFAULT '',
      location TEXT DEFAULT '',
      location_details TEXT DEFAULT '',
      placement TEXT DEFAULT '',
      root_cause TEXT DEFAULT '',
      published TEXT DEFAULT '',
      updated_by TEXT DEFAULT '',
      updated_on TEXT DEFAULT '',
      closed_by TEXT DEFAULT '',
      closed_at TEXT DEFAULT '',
      comments TEXT DEFAULT '',
      created_on_behalf_of TEXT DEFAULT '',
      cx_phase TEXT DEFAULT '',
      issue_priority TEXT DEFAULT '',
      owner_awareness_needed TEXT DEFAULT '',
      responsible_party TEXT DEFAULT '',
      -- Derived fields
      equipment_tag TEXT DEFAULT '',
      equipment_type TEXT DEFAULT 'Unknown',
      issue_type TEXT DEFAULT 'Unknown',
      discipline TEXT DEFAULT '',
      severity_bucket TEXT DEFAULT '',
      issue_age_days INTEGER DEFAULT 0,
      is_open INTEGER DEFAULT 1,
      is_closed INTEGER DEFAULT 0,
      building TEXT DEFAULT '',
      wing TEXT DEFAULT '',
      room_or_area TEXT DEFAULT '',
      probable_spare_parts_flag INTEGER DEFAULT 0,
      probable_repeat_issue INTEGER DEFAULT 0,
      trend_period_week TEXT DEFAULT '',
      trend_period_month TEXT DEFAULT '',
      -- Manual overrides
      equipment_type_override TEXT DEFAULT NULL,
      issue_type_override TEXT DEFAULT NULL,
      FOREIGN KEY (import_id) REFERENCES imports(id)
    );

    CREATE INDEX IF NOT EXISTS idx_issues_import ON issues(import_id);
    CREATE INDEX IF NOT EXISTS idx_issues_status ON issues(status);
    CREATE INDEX IF NOT EXISTS idx_issues_equipment_type ON issues(equipment_type);
    CREATE INDEX IF NOT EXISTS idx_issues_issue_type ON issues(issue_type);
    CREATE INDEX IF NOT EXISTS idx_issues_building ON issues(building);
    CREATE INDEX IF NOT EXISTS idx_issues_responsible ON issues(responsible_party);
    CREATE INDEX IF NOT EXISTS idx_issues_cx_phase ON issues(cx_phase);
    CREATE INDEX IF NOT EXISTS idx_issues_created ON issues(created_on);

    CREATE TABLE IF NOT EXISTS equipment_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pattern TEXT NOT NULL,
      equipment_type TEXT NOT NULL,
      match_field TEXT DEFAULT 'any',
      priority INTEGER DEFAULT 10,
      active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS issue_type_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pattern TEXT NOT NULL,
      issue_type TEXT NOT NULL,
      match_field TEXT DEFAULT 'any',
      priority INTEGER DEFAULT 10,
      active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS spare_part_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      equipment_type TEXT DEFAULT '',
      issue_pattern TEXT NOT NULL,
      recommended_part TEXT NOT NULL,
      reason TEXT DEFAULT '',
      min_occurrences INTEGER DEFAULT 3,
      confidence TEXT DEFAULT 'medium',
      active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS saved_views (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      filters TEXT DEFAULT '{}',
      sort TEXT DEFAULT '[]',
      visible_columns TEXT DEFAULT '[]',
      group_by TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS column_mappings (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      mapping TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  // Seed default rules if tables are empty
  const ruleCount = db.prepare('SELECT COUNT(*) as cnt FROM equipment_rules').get() as { cnt: number };
  if (ruleCount.cnt === 0) {
    seedDefaultRules(db);
  }
}

function seedDefaultRules(db: Database.Database): void {
  const equipRules = db.prepare(
    'INSERT INTO equipment_rules (pattern, equipment_type, match_field, priority) VALUES (?, ?, ?, ?)'
  );

  const defaultEquipmentRules: [string, string, string, number][] = [
    ['ATS', 'ATS', 'any', 10],
    ['MSB', 'Main Switchboard', 'any', 10],
    ['switchboard', 'Switchboard', 'any', 20],
    ['switchgear', 'Switchgear', 'any', 20],
    ['breaker', 'Breaker', 'any', 30],
    ['PDU', 'PDU', 'any', 10],
    ['RPP', 'RPP', 'any', 10],
    ['CRAH', 'CRAH', 'any', 10],
    ['CRAC', 'CRAC', 'any', 10],
    ['CDU', 'CDU', 'any', 10],
    ['pump', 'Pump', 'any', 30],
    ['AHU', 'AHU', 'any', 10],
    ['RTU', 'RTU', 'any', 10],
    ['BAS', 'BAS Controller', 'any', 20],
    ['generator', 'Generator', 'any', 20],
    ['genset', 'Generator', 'any', 20],
    ['UPS', 'UPS', 'any', 10],
    ['transformer', 'Transformer', 'any', 20],
    ['panelboard', 'Panelboard', 'any', 20],
    ['panel board', 'Panelboard', 'any', 20],
    ['panel', 'Panelboard', 'any', 40],
    ['VFD', 'VFD', 'any', 10],
    ['chiller', 'Chiller', 'any', 20],
    ['boiler', 'Boiler', 'any', 20],
    ['valve', 'Valve', 'any', 30],
    ['actuator', 'Actuator', 'any', 30],
    ['sensor', 'Sensor', 'any', 30],
    ['meter', 'Meter', 'any', 30],
    ['condenser', 'Condenser', 'any', 20],
    ['cooling tower', 'Cooling Tower', 'any', 20],
    ['fire alarm', 'Fire Alarm', 'any', 20],
    ['damper', 'Damper', 'any', 30],
    ['fan', 'Fan', 'any', 30],
  ];

  const insertMany = db.transaction(() => {
    for (const rule of defaultEquipmentRules) {
      equipRules.run(...rule);
    }
  });
  insertMany();

  const issueRules = db.prepare(
    'INSERT INTO issue_type_rules (pattern, issue_type, match_field, priority) VALUES (?, ?, ?, ?)'
  );

  const defaultIssueTypeRules: [string, string, string, number][] = [
    ['label', 'Labeling', 'any', 10],
    ['phenolic', 'Labeling', 'any', 10],
    ['nameplate', 'Labeling', 'any', 10],
    ['torque', 'Electrical Connection / Torque', 'any', 10],
    ['lug', 'Electrical Connection / Torque', 'any', 20],
    ['connection loose', 'Electrical Connection / Torque', 'any', 10],
    ['loose connection', 'Electrical Connection / Torque', 'any', 10],
    ['damaged', 'Mechanical Damage', 'any', 20],
    ['dent', 'Mechanical Damage', 'any', 20],
    ['scratch', 'Mechanical Damage', 'any', 20],
    ['broken', 'Mechanical Damage', 'any', 20],
    ['missing', 'Missing Component', 'any', 20],
    ['not installed', 'Missing Component', 'any', 20],
    ['controls', 'Controls / Programming', 'any', 20],
    ['programming', 'Controls / Programming', 'any', 20],
    ['BAS', 'Controls / Programming', 'any', 30],
    ['sensor', 'Sensor / Device Issue', 'any', 20],
    ['transducer', 'Sensor / Device Issue', 'any', 20],
    ['trip', 'Breaker / Trip / Power Issue', 'any', 20],
    ['breaker trip', 'Breaker / Trip / Power Issue', 'any', 10],
    ['power issue', 'Breaker / Trip / Power Issue', 'any', 10],
    ['leak', 'Leak / Pressure / Flow', 'any', 10],
    ['pressure', 'Leak / Pressure / Flow', 'any', 20],
    ['flow', 'Leak / Pressure / Flow', 'any', 30],
    ['startup', 'Startup / Energization Issue', 'any', 20],
    ['energization', 'Startup / Energization Issue', 'any', 10],
    ['energize', 'Startup / Energization Issue', 'any', 20],
    ['commissioning', 'Commissioning Defect', 'any', 20],
    ['Cx', 'Commissioning Defect', 'any', 30],
    ['punch', 'Punch / Finish', 'any', 10],
    ['cosmetic', 'Punch / Finish', 'any', 20],
    ['finish', 'Punch / Finish', 'any', 30],
    ['paint', 'Punch / Finish', 'any', 20],
    ['safety', 'Safety Issue', 'any', 10],
    ['hazard', 'Safety Issue', 'any', 10],
    ['arc flash', 'Safety Issue', 'any', 10],
    ['documentation', 'Documentation / O&M / Turnover', 'any', 20],
    ['O&M', 'Documentation / O&M / Turnover', 'any', 10],
    ['manual', 'Documentation / O&M / Turnover', 'any', 30],
    ['submittal', 'Documentation / O&M / Turnover', 'any', 20],
    ['turnover', 'Documentation / O&M / Turnover', 'any', 10],
    ['test button', 'Missing Component', 'any', 10],
    ['gap', 'Punch / Finish', 'any', 30],
    ['open gap', 'Punch / Finish', 'any', 10],
    ['communication', 'Controls / Programming', 'any', 20],
    ['installation', 'Installation Defect', 'any', 20],
    ['install', 'Installation Defect', 'any', 30],
  ];

  const insertIssueRules = db.transaction(() => {
    for (const rule of defaultIssueTypeRules) {
      issueRules.run(...rule);
    }
  });
  insertIssueRules();

  const spareRules = db.prepare(
    'INSERT INTO spare_part_rules (equipment_type, issue_pattern, recommended_part, reason, min_occurrences, confidence) VALUES (?, ?, ?, ?, ?, ?)'
  );

  const defaultSparePartRules: [string, string, string, string, number, string][] = [
    ['Breaker', 'missing test button', 'Breaker test button kits', 'Recurring missing test buttons on breakers', 2, 'high'],
    ['Breaker', 'trip', 'Spare breakers (matching amperage)', 'Recurring breaker trip issues', 3, 'medium'],
    ['', 'label', 'Phenolic label kits / engraved labels', 'Recurring labeling deficiencies', 3, 'high'],
    ['', 'torque', 'Torque wrench set + spare lugs', 'Recurring torque/connection issues suggest QA review and spare hardware', 3, 'medium'],
    ['', 'loose connection', 'Connection hardware / lugs / terminals', 'Recurring loose connections', 3, 'medium'],
    ['', 'sensor', 'Spare sensors (temp, pressure, humidity)', 'Recurring sensor failures', 2, 'medium'],
    ['', 'controls', 'Spare relays / controllers / field devices', 'Recurring controls failures', 3, 'medium'],
    ['Valve', 'leak', 'Valve seal kits / actuator repair kits', 'Recurring valve leak issues', 2, 'high'],
    ['Actuator', 'actuator', 'Spare actuators / seal kits', 'Recurring actuator issues', 2, 'medium'],
    ['CRAH', 'fault', 'Filters, sensors, belts, control parts', 'Recurring cooling equipment faults', 2, 'medium'],
    ['CRAC', 'fault', 'Filters, sensors, belts, control parts', 'Recurring cooling equipment faults', 2, 'medium'],
    ['CDU', 'fault', 'Filters, sensors, belts, control parts', 'Recurring cooling equipment faults', 2, 'medium'],
    ['ATS', 'transfer', 'ATS control boards / contact kits', 'Recurring ATS transfer issues', 2, 'high'],
    ['UPS', 'battery', 'UPS battery modules', 'Recurring UPS battery issues', 2, 'high'],
    ['Generator', 'startup', 'Starter motor / fuel system parts', 'Recurring generator startup issues', 2, 'medium'],
    ['Pump', 'leak', 'Pump seal kits / gaskets', 'Recurring pump leaks', 2, 'high'],
    ['Pump', 'vibration', 'Pump bearings / coupling kits', 'Recurring pump vibration issues', 2, 'medium'],
    ['', 'damaged', 'Replacement cover plates / trim / hardware', 'Recurring mechanical damage', 5, 'low'],
    ['VFD', 'fault', 'Spare VFD (matching HP)', 'Recurring VFD faults', 2, 'medium'],
    ['Transformer', 'overheating', 'Cooling fans / thermal sensors', 'Recurring transformer overheating', 2, 'high'],
  ];

  const insertSpareRules = db.transaction(() => {
    for (const rule of defaultSparePartRules) {
      spareRules.run(...rule);
    }
  });
  insertSpareRules();
}
