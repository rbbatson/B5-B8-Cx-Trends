/**
 * export.js — CSV export and printable HTML summary export
 */

const Export = (() => {

  /**
   * Export the current filtered issues as a CSV file download
   */
  function exportCSV(issues) {
    if (!issues || issues.length === 0) {
      alert('No data to export.');
      return;
    }

    // Define export columns (original + derived)
    const cols = [
      'id', 'title', 'status', 'category', 'type', 'description',
      'assignedTo', 'company', 'createdBy', 'createdOn', 'dueDate',
      'startDate', 'location', 'locationDetails', 'placement', 'rootCause',
      'updatedBy', 'updatedOn', 'closedBy', 'closedAt', 'cxPhase',
      'issuePriority', 'responsibleParty', 'ownerAwareness',
      // Derived fields
      'equipmentType', 'equipmentTag', 'issueType', 'isOpen', 'issueAge',
      'trendBucket', 'building', 'area',
    ];

    const headers = cols.map(c => csvSafe(c));
    const rows = issues.map(issue => {
      return cols.map(c => {
        let val = issue[c];
        if (val == null) val = '';
        if (typeof val === 'boolean') val = val ? 'Yes' : 'No';
        return csvSafe(String(val));
      }).join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    downloadFile(csv, 'acc-issues-export.csv', 'text/csv');
  }

  /**
   * Export a printable HTML summary in a new tab
   */
  function exportSummary(issues) {
    if (!issues || issues.length === 0) {
      alert('No data to export.');
      return;
    }

    const recs = Recommendations.generate(issues);
    const total = issues.length;
    const open = issues.filter(i => i.isOpen).length;
    const closed = total - open;

    // Count by equipment type
    const equipCounts = countBy(issues, 'equipmentType');
    const issueCounts = countBy(issues, 'issueType');

    const html = `<!DOCTYPE html>
<html><head>
<meta charset="UTF-8">
<title>ACC Issues Summary Report</title>
<style>
  body { font-family: -apple-system, sans-serif; max-width: 900px; margin: 0 auto; padding: 2rem; color: #1f2937; }
  h1 { font-size: 1.4rem; border-bottom: 2px solid #1e293b; padding-bottom: 0.5rem; }
  h2 { font-size: 1.1rem; margin-top: 1.5rem; border-bottom: 1px solid #e5e7eb; padding-bottom: 0.3rem; }
  .metrics { display: flex; gap: 1rem; flex-wrap: wrap; margin: 1rem 0; }
  .metric { background: #f8fafc; border: 1px solid #e5e7eb; padding: 0.75rem 1rem; border-radius: 4px; text-align: center; min-width: 100px; }
  .metric .val { font-size: 1.5rem; font-weight: 700; }
  .metric .lbl { font-size: 0.75rem; color: #6b7280; text-transform: uppercase; }
  table { width: 100%; border-collapse: collapse; margin: 0.5rem 0; font-size: 0.85rem; }
  th { background: #f1f5f9; text-align: left; padding: 0.4rem 0.6rem; border: 1px solid #e5e7eb; font-size: 0.75rem; text-transform: uppercase; }
  td { padding: 0.4rem 0.6rem; border: 1px solid #e5e7eb; }
  .footer { margin-top: 2rem; font-size: 0.75rem; color: #9ca3af; text-align: center; }
  @media print { body { padding: 0; } }
</style>
</head><body>
<h1>ACC Issues Summary Report</h1>
<p>Generated: ${new Date().toLocaleDateString()} | Total Issues: ${total}</p>

<div class="metrics">
  <div class="metric"><div class="val">${total}</div><div class="lbl">Total</div></div>
  <div class="metric"><div class="val">${open}</div><div class="lbl">Open</div></div>
  <div class="metric"><div class="val">${closed}</div><div class="lbl">Closed</div></div>
</div>

<h2>Issues by Equipment Type</h2>
<table><thead><tr><th>Equipment Type</th><th>Count</th></tr></thead><tbody>
${equipCounts.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v}</td></tr>`).join('')}
</tbody></table>

<h2>Issues by Issue Type</h2>
<table><thead><tr><th>Issue Type</th><th>Count</th></tr></thead><tbody>
${issueCounts.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v}</td></tr>`).join('')}
</tbody></table>

<h2>Spare Parts Recommendations</h2>
${recs.length === 0 ? '<p>No recommendations generated.</p>' : `
<table><thead><tr><th>Equipment</th><th>Issue Pattern</th><th>Suggested Spare Part</th><th>Reason</th><th>Count</th></tr></thead><tbody>
${recs.map(r => `<tr><td>${esc(r.equipmentType)}</td><td>${esc(r.issuePattern)}</td><td>${esc(r.sparePart)}</td><td>${esc(r.reason)}</td><td>${r.count}</td></tr>`).join('')}
</tbody></table>`}

<div class="footer">ACC Issues Review Tool — Local Analysis Report</div>
</body></html>`;

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  }

  function countBy(items, field) {
    const counts = {};
    items.forEach(item => {
      const val = item[field] || 'Unknown';
      counts[val] = (counts[val] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }

  function csvSafe(str) {
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function esc(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  return { exportCSV, exportSummary };
})();
