/**
 * table.js — Data table with sorting, filtering, search, and pagination
 */

const DataTable = (() => {
  const PAGE_SIZE = 50;
  let currentPage = 1;
  let sortColumn = null;
  let sortDirection = 'asc';

  // Columns to display in the table
  const COLUMNS = [
    { key: 'id',               label: 'ID',               width: '60px' },
    { key: 'title',            label: 'Title',             width: '200px' },
    { key: 'status',           label: 'Status',            width: '90px' },
    { key: 'equipmentType',    label: 'Equip Type',        width: '120px' },
    { key: 'equipmentTag',     label: 'Equip Tag',         width: '90px' },
    { key: 'issueType',        label: 'Issue Type',        width: '140px' },
    { key: 'issuePriority',    label: 'Priority',          width: '80px' },
    { key: 'responsibleParty', label: 'Responsible Party', width: '130px' },
    { key: 'company',          label: 'Company',           width: '120px' },
    { key: 'cxPhase',          label: 'CX Phase',          width: '90px' },
    { key: 'createdOn',        label: 'Created',           width: '90px' },
    { key: 'issueAge',         label: 'Age (days)',        width: '70px' },
    { key: 'location',         label: 'Location',          width: '140px' },
    { key: 'assignedTo',       label: 'Assigned To',       width: '120px' },
  ];

  function render(issues) {
    currentPage = 1;
    renderHead();
    renderBody(issues);
    renderPagination(issues);
    updateCount(issues.length);
  }

  function renderHead() {
    const thead = document.getElementById('table-head');
    thead.innerHTML = '<tr>' + COLUMNS.map(col => {
      const arrow = sortColumn === col.key
        ? (sortDirection === 'asc' ? ' ▲' : ' ▼')
        : ' ⇅';
      const activeClass = sortColumn === col.key ? 'active' : '';
      return `<th data-col="${col.key}" style="min-width:${col.width}">
        ${col.label}<span class="sort-arrow ${activeClass}">${arrow}</span>
      </th>`;
    }).join('') + '</tr>';

    // Attach sort handlers
    thead.querySelectorAll('th').forEach(th => {
      th.addEventListener('click', () => {
        const col = th.getAttribute('data-col');
        if (sortColumn === col) {
          sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
        } else {
          sortColumn = col;
          sortDirection = 'asc';
        }
        // Re-render with current filtered issues
        if (window.appState) {
          const sorted = sortIssues(window.appState.filteredIssues);
          renderHead();
          renderBody(sorted);
          renderPagination(sorted);
        }
      });
    });
  }

  function renderBody(issues) {
    const sorted = sortIssues(issues);
    const start = (currentPage - 1) * PAGE_SIZE;
    const page = sorted.slice(start, start + PAGE_SIZE);
    const tbody = document.getElementById('table-body');

    if (page.length === 0) {
      tbody.innerHTML = `<tr><td colspan="${COLUMNS.length}" style="text-align:center;padding:2rem;color:#6b7280;">No issues match the current filters.</td></tr>`;
      return;
    }

    tbody.innerHTML = page.map(row => {
      return '<tr>' + COLUMNS.map(col => {
        let val = row[col.key];
        if (val == null) val = '';

        // Format status as badge
        if (col.key === 'status') {
          const cls = row.isOpen ? 'status-open' : 'status-closed';
          return `<td><span class="${cls}">${escHtml(String(val))}</span></td>`;
        }
        // Format age
        if (col.key === 'issueAge') {
          return `<td>${val != null ? val : ''}</td>`;
        }
        return `<td title="${escHtml(String(val))}">${escHtml(String(val))}</td>`;
      }).join('') + '</tr>';
    }).join('');
  }

  function renderPagination(issues) {
    const sorted = sortIssues(issues);
    const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
    const container = document.getElementById('pagination');

    if (sorted.length <= PAGE_SIZE) {
      container.innerHTML = '';
      return;
    }

    let html = '';
    html += `<button ${currentPage <= 1 ? 'disabled' : ''} data-page="${currentPage - 1}">← Prev</button>`;

    // Show page numbers (max 7 visible)
    const pages = getPageRange(currentPage, totalPages, 7);
    pages.forEach(p => {
      if (p === '...') {
        html += `<span class="page-info">…</span>`;
      } else {
        html += `<button class="${p === currentPage ? 'active' : ''}" data-page="${p}">${p}</button>`;
      }
    });

    html += `<button ${currentPage >= totalPages ? 'disabled' : ''} data-page="${currentPage + 1}">Next →</button>`;
    html += `<span class="page-info">${sorted.length} issues</span>`;

    container.innerHTML = html;

    container.querySelectorAll('button[data-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = parseInt(btn.getAttribute('data-page'));
        if (p >= 1 && p <= totalPages) {
          currentPage = p;
          renderBody(sorted);
          renderPagination(issues);
          document.getElementById('table-section').scrollIntoView({ behavior: 'smooth' });
        }
      });
    });
  }

  function getPageRange(current, total, maxVisible) {
    if (total <= maxVisible) return Array.from({ length: total }, (_, i) => i + 1);
    const pages = [];
    const half = Math.floor(maxVisible / 2);
    let start = Math.max(2, current - half);
    let end = Math.min(total - 1, current + half);
    if (current <= half + 1) end = Math.min(total - 1, maxVisible - 1);
    if (current >= total - half) start = Math.max(2, total - maxVisible + 2);

    pages.push(1);
    if (start > 2) pages.push('...');
    for (let i = start; i <= end; i++) pages.push(i);
    if (end < total - 1) pages.push('...');
    pages.push(total);
    return pages;
  }

  function sortIssues(issues) {
    if (!sortColumn) return issues;
    const sorted = [...issues];
    sorted.sort((a, b) => {
      let va = a[sortColumn];
      let vb = b[sortColumn];
      // Handle nulls
      if (va == null) va = '';
      if (vb == null) vb = '';
      // Numeric sort for age
      if (sortColumn === 'issueAge') {
        va = Number(va) || 0;
        vb = Number(vb) || 0;
        return sortDirection === 'asc' ? va - vb : vb - va;
      }
      // String sort
      va = String(va).toLowerCase();
      vb = String(vb).toLowerCase();
      if (va < vb) return sortDirection === 'asc' ? -1 : 1;
      if (va > vb) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
    return sorted;
  }

  function updateCount(count) {
    document.getElementById('table-count').textContent = count + ' issues';
  }

  function escHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  return { render, COLUMNS };
})();
