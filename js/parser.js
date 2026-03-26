/**
 * parser.js — CSV/XLSX file parsing and column normalization for ACC Issues exports
 */

const Parser = (() => {
  // Map of normalized header names to canonical field keys
  // Keys are lowercase trimmed versions of expected ACC column headers
  const COLUMN_MAP = {
    'id': 'id',
    'issue id': 'id',
    'title': 'title',
    'status': 'status',
    'category': 'category',
    'type': 'type',
    'description': 'description',
    'assigned to': 'assignedTo',
    'company': 'company',
    'watchers': 'watchers',
    'created by': 'createdBy',
    'created on': 'createdOn',
    'due date': 'dueDate',
    'start date': 'startDate',
    'location': 'location',
    'location details': 'locationDetails',
    'placement': 'placement',
    'root cause': 'rootCause',
    'published': 'published',
    'updated by': 'updatedBy',
    'updated on': 'updatedOn',
    'closed by': 'closedBy',
    'closed at': 'closedAt',
    'closed on': 'closedAt',
    'comments': 'comments',
    'created on behalf of': 'createdOnBehalfOf',
    'cx phase': 'cxPhase',
    'issue priority': 'issuePriority',
    'priority': 'issuePriority',
    'owner awareness needed? (yes if unsure)': 'ownerAwareness',
    'owner awareness needed': 'ownerAwareness',
    'responsible party': 'responsibleParty',
  };

  /**
   * Parse a file (CSV or XLSX) and return an array of normalized row objects
   */
  function parseFile(file) {
    return new Promise((resolve, reject) => {
      const ext = file.name.split('.').pop().toLowerCase();
      if (ext === 'csv') {
        parseCSV(file).then(resolve).catch(reject);
      } else if (ext === 'xlsx' || ext === 'xls') {
        parseXLSX(file).then(resolve).catch(reject);
      } else {
        reject(new Error('Unsupported file type: .' + ext + '. Please upload a CSV or XLSX file.'));
      }
    });
  }

  function parseCSV(file) {
    return new Promise((resolve, reject) => {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          if (results.errors.length > 0) {
            const errorMsg = results.errors.slice(0, 3).map(e => e.message).join('; ');
            console.warn('CSV parse warnings:', errorMsg);
          }
          try {
            const rows = normalizeRows(results.data);
            resolve(rows);
          } catch (e) {
            reject(e);
          }
        },
        error: (err) => reject(new Error('CSV parsing failed: ' + err.message)),
      });
    });
  }

  function parseXLSX(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const wb = XLSX.read(e.target.result, { type: 'array', cellDates: true });
          const sheetName = wb.SheetNames[0];
          const sheet = wb.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(sheet, { defval: '' });
          const rows = normalizeRows(jsonData);
          resolve(rows);
        } catch (err) {
          reject(new Error('Excel parsing failed: ' + err.message));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsArrayBuffer(file);
    });
  }

  /**
   * Normalize raw parsed rows: map column names to canonical keys, parse dates
   */
  function normalizeRows(rawRows) {
    if (!rawRows || rawRows.length === 0) {
      throw new Error('No data rows found in file.');
    }

    // Build header mapping from the first row's keys
    const rawHeaders = Object.keys(rawRows[0]);
    const headerMap = {};
    rawHeaders.forEach(h => {
      const normalized = h.trim().toLowerCase().replace(/\s+/g, ' ');
      if (COLUMN_MAP[normalized]) {
        headerMap[h] = COLUMN_MAP[normalized];
      } else {
        // Keep unmapped columns with a sanitized key
        headerMap[h] = sanitizeKey(h);
      }
    });

    return rawRows.map((raw, idx) => {
      const row = { _rowIndex: idx + 1 };
      for (const [rawKey, canonKey] of Object.entries(headerMap)) {
        let val = raw[rawKey];
        row[canonKey] = val != null ? String(val).trim() : '';
      }
      // Parse date fields
      row.createdOnDate = parseDate(row.createdOn);
      row.dueDateDate = parseDate(row.dueDate);
      row.closedAtDate = parseDate(row.closedAt);
      row.updatedOnDate = parseDate(row.updatedOn);
      row.startDateDate = parseDate(row.startDate);
      return row;
    });
  }

  function sanitizeKey(header) {
    return header.trim().replace(/[^a-zA-Z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').toLowerCase();
  }

  /**
   * Attempt to parse a date string into a Date object. Returns null on failure.
   */
  function parseDate(val) {
    if (!val) return null;
    // If it's already a Date object (from SheetJS cellDates)
    if (val instanceof Date) return isNaN(val.getTime()) ? null : val;
    const str = String(val).trim();
    if (!str) return null;
    // Try ISO and common formats
    const d = new Date(str);
    if (!isNaN(d.getTime())) return d;
    // Try MM/DD/YYYY
    const parts = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
    if (parts) {
      const year = parts[3].length === 2 ? 2000 + parseInt(parts[3]) : parseInt(parts[3]);
      const d2 = new Date(year, parseInt(parts[1]) - 1, parseInt(parts[2]));
      if (!isNaN(d2.getTime())) return d2;
    }
    return null;
  }

  return { parseFile };
})();
