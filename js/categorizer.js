/**
 * categorizer.js — Rules-based equipment type and issue type classification
 *
 * Edit the EQUIPMENT_RULES and ISSUE_TYPE_RULES arrays to adjust categorization.
 * Rules are evaluated in order; the first match wins.
 * Each rule has: keywords (array of strings to match) and category (output label).
 */

const Categorizer = (() => {

  // ── Equipment Type Rules ──
  // Scans Title + Description + Location + Location Details (case-insensitive)
  const EQUIPMENT_RULES = [
    { keywords: ['\\bats\\b', 'auto.?transfer.?switch'],   category: 'ATS' },
    { keywords: ['\\bmsb\\b', 'switchboard', 'switchgear'], category: 'MSB / Switchgear' },
    { keywords: ['\\bpdu\\b', '\\brpp\\b', 'power.?distribution'], category: 'PDU / RPP' },
    { keywords: ['\\bcrah\\b', '\\bcrac\\b', 'air.?handler', 'computer.?room.?a'], category: 'Cooling Equipment' },
    { keywords: ['\\bcdu\\b', 'coolant.?distribution'],    category: 'CDU' },
    { keywords: ['\\bups\\b', 'uninterruptible'],          category: 'UPS' },
    { keywords: ['breaker', 'circuit.?breaker', '\\bcb\\b'], category: 'Breaker' },
    { keywords: ['transformer', '\\bxfmr\\b'],             category: 'Transformer' },
    { keywords: ['generator', 'genset', '\\bgen\\b'],      category: 'Generator' },
    { keywords: ['\\bbms\\b', 'building.?management', 'building.?automation'], category: 'BMS' },
    { keywords: ['chiller'],                                category: 'Chiller' },
    { keywords: ['\\bpump\\b', 'pumping'],                  category: 'Pump' },
    { keywords: ['\\bvalve\\b', 'actuator'],                category: 'Valve / Actuator' },
    { keywords: ['\\bpanel\\b', 'panelboard', 'distribution.?panel'], category: 'Panelboard' },
    { keywords: ['fire.?alarm', 'fire.?suppression', 'sprinkler', 'fire.?protection'], category: 'Fire Protection' },
    { keywords: ['\\bvfd\\b', 'variable.?frequency'],       category: 'VFD' },
    { keywords: ['busway', 'bus.?duct'],                    category: 'Busway' },
    { keywords: ['lighting', '\\blight\\b'],                category: 'Lighting' },
  ];

  // ── Issue Type Rules ──
  // Scans Title + Description (case-insensitive)
  const ISSUE_TYPE_RULES = [
    { keywords: ['label', 'nameplate', 'engrav', 'placard', 'marking'],
      category: 'Labeling' },
    { keywords: ['missing', 'absent', 'not.?installed', 'not.?provided', 'lacking'],
      category: 'Missing Component' },
    { keywords: ['torque', '\\blug\\b', 'connection', 'terminal', '\\bloose\\b', 'tighten'],
      category: 'Torque / Connection' },
    { keywords: ['control', '\\bplc\\b', '\\bbms\\b', 'sequence', 'programming', 'logic'],
      category: 'Controls Issue' },
    { keywords: ['sensor', 'probe', 'transducer', 'meter', 'device', 'gauge', 'instrument'],
      category: 'Sensor / Device' },
    { keywords: ['leak', '\\bflow\\b', 'pressure', '\\bpipe\\b', 'piping', 'fitting'],
      category: 'Leak / Flow / Pressure' },
    { keywords: ['startup', 'energiz', 'power.?on', 'de.?energiz', 'switching'],
      category: 'Startup / Energization' },
    { keywords: ['commission', '\\bcx\\b', 'functional.?test', 'functional.?performance'],
      category: 'Commissioning Deficiency' },
    { keywords: ['install', 'mount', 'align', 'routing', 'support', 'anchor', 'seismic'],
      category: 'Installation Defect' },
    { keywords: ['punch', 'cosmetic', 'paint', 'dent', 'scratch', 'clean', 'finish', 'touch.?up'],
      category: 'Punch / Cosmetic' },
    { keywords: ['safety', 'arc.?flash', 'guard', 'lockout', '\\bloto\\b', 'hazard', 'ppe'],
      category: 'Safety Issue' },
    { keywords: ['document', 'drawing', 'submittal', 'o\\&m', 'manual', 'as.?built', 'record'],
      category: 'Documentation Deficiency' },
  ];

  // ── Equipment Tag Pattern ──
  // Matches tags like ATS-1A, PDU-2B, CRAH-03, MSB-A1, etc.
  const TAG_PATTERN = /\b([A-Z]{2,5}[-\s]?[A-Z0-9]{1,4}(?:[-\s][A-Z0-9]{1,4})?)\b/;

  /**
   * Enrich a parsed row with derived fields
   */
  function categorizeRow(row) {
    const textForEquipment = [row.title, row.description, row.location, row.locationDetails].join(' ');
    const textForIssue = [row.title, row.description].join(' ');

    // Equipment type
    row.equipmentType = matchFirstRule(textForEquipment, EQUIPMENT_RULES) || 'Unknown';

    // Issue type
    row.issueType = matchFirstRule(textForIssue, ISSUE_TYPE_RULES) || 'Unknown';

    // Equipment tag
    row.equipmentTag = extractTag(textForEquipment);

    // Open/closed flag
    const statusLower = (row.status || '').toLowerCase();
    row.isOpen = !['closed', 'resolved', 'void', 'not applicable'].includes(statusLower);

    // Issue age in days
    const refDate = row.isOpen ? new Date() : (row.closedAtDate || new Date());
    if (row.createdOnDate) {
      row.issueAge = Math.max(0, Math.floor((refDate - row.createdOnDate) / (1000 * 60 * 60 * 24)));
    } else {
      row.issueAge = null;
    }

    // Trend date bucket (YYYY-MM)
    if (row.createdOnDate) {
      const y = row.createdOnDate.getFullYear();
      const m = String(row.createdOnDate.getMonth() + 1).padStart(2, '0');
      row.trendBucket = `${y}-${m}`;
    } else {
      row.trendBucket = 'Unknown';
    }

    // Week bucket for bell-curve (YYYY-Www)
    if (row.createdOnDate) {
      row.weekBucket = getWeekBucket(row.createdOnDate);
    } else {
      row.weekBucket = 'Unknown';
    }

    // Building / area from location
    const loc = (row.location || '') + ' ' + (row.locationDetails || '');
    row.building = extractBuilding(loc);
    row.area = extractArea(loc);

    return row;
  }

  /**
   * Match text against a rules array. Returns category of first matching rule, or null.
   */
  function matchFirstRule(text, rules) {
    if (!text) return null;
    const lower = text.toLowerCase();
    for (const rule of rules) {
      for (const kw of rule.keywords) {
        const regex = new RegExp(kw, 'i');
        if (regex.test(lower)) {
          return rule.category;
        }
      }
    }
    return null;
  }

  function extractTag(text) {
    if (!text) return '';
    const upper = text.toUpperCase();
    const match = upper.match(TAG_PATTERN);
    return match ? match[1] : '';
  }

  function getWeekBucket(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNum = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return `${d.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`;
  }

  function extractBuilding(loc) {
    if (!loc) return '';
    // Look for patterns like "Building A", "Bldg 1", "B5", "B8"
    const m = loc.match(/\b(?:building|bldg\.?)\s*([A-Z0-9]+)/i) ||
              loc.match(/\b(B\d+)\b/);
    return m ? m[1].toUpperCase() : '';
  }

  function extractArea(loc) {
    if (!loc) return '';
    // Look for patterns like "Wing A", "Data Hall 1", "Floor 2", "Room 101"
    const m = loc.match(/\b(?:wing|hall|floor|room|area|level)\s*([A-Z0-9\-]+)/i);
    return m ? m[0] : '';
  }

  /**
   * Categorize all rows
   */
  function categorizeAll(rows) {
    return rows.map(row => categorizeRow(row));
  }

  return { categorizeAll, categorizeRow, EQUIPMENT_RULES, ISSUE_TYPE_RULES };
})();
