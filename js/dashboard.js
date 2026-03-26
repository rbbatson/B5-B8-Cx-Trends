/**
 * dashboard.js — Summary metric cards
 */

const Dashboard = (() => {

  function render(issues) {
    const container = document.getElementById('metric-cards');
    const metrics = calculate(issues);

    container.innerHTML = metrics.map(m => `
      <div class="metric-card${m.highlight ? ' highlight' : ''}">
        <div class="metric-value">${m.value}</div>
        <div class="metric-label">${m.label}</div>
        ${m.detail ? `<div class="metric-detail" title="${escHtml(m.detail)}">${escHtml(m.detail)}</div>` : ''}
      </div>
    `).join('');
  }

  function calculate(issues) {
    const total = issues.length;
    const open = issues.filter(i => i.isOpen).length;
    const closed = total - open;
    const highPriority = issues.filter(i => {
      const p = (i.issuePriority || '').toLowerCase();
      return p.includes('high') || p.includes('critical') || p.includes('urgent');
    }).length;

    const equipMode = mode(issues, 'equipmentType');
    const issueMode = mode(issues, 'issueType');
    const respMode = mode(issues, 'responsibleParty');

    return [
      { value: total, label: 'Total Issues', highlight: true },
      { value: open, label: 'Open Issues', highlight: false },
      { value: closed, label: 'Closed Issues', highlight: false },
      { value: highPriority, label: 'High Priority', highlight: highPriority > 0 },
      { value: equipMode.count, label: 'Top Equipment Type', detail: equipMode.name || 'N/A' },
      { value: issueMode.count, label: 'Top Issue Type', detail: issueMode.name || 'N/A' },
      { value: respMode.count, label: 'Most Active Party', detail: respMode.name || 'N/A' },
    ];
  }

  /**
   * Find the most common value for a field (ignoring blanks/Unknown)
   */
  function mode(items, field) {
    const counts = {};
    items.forEach(item => {
      const val = item[field] || '';
      if (val && val !== 'Unknown') {
        counts[val] = (counts[val] || 0) + 1;
      }
    });
    let maxName = '';
    let maxCount = 0;
    for (const [name, count] of Object.entries(counts)) {
      if (count > maxCount) { maxCount = count; maxName = name; }
    }
    return { name: maxName, count: maxCount };
  }

  function escHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  return { render };
})();
