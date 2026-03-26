/**
 * app.js — Main application initialization, file upload handling, filtering, global state
 */

// ── Global State ──
window.appState = {
  rawData: [],
  issues: [],
  filteredIssues: [],
  filters: {},
};

(function init() {
  setupDragDrop();
  setupFileInput();
  setupFilters();
  setupExportButtons();
})();

// ── File Upload ──

function setupDragDrop() {
  const dropZone = document.getElementById('drop-zone');

  ['dragenter', 'dragover'].forEach(evt => {
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.classList.add('drag-over');
    });
  });

  ['dragleave', 'drop'].forEach(evt => {
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.classList.remove('drag-over');
    });
  });

  dropZone.addEventListener('drop', (e) => {
    const files = e.dataTransfer.files;
    if (files.length > 0) handleFile(files[0]);
  });
}

function setupFileInput() {
  document.getElementById('file-input').addEventListener('change', (e) => {
    if (e.target.files.length > 0) handleFile(e.target.files[0]);
  });
}

async function handleFile(file) {
  const status = document.getElementById('upload-status');
  status.className = 'upload-status loading';
  status.textContent = `Parsing ${file.name}...`;

  try {
    const rawData = await Parser.parseFile(file);
    appState.rawData = rawData;
    appState.issues = Categorizer.categorizeAll(rawData);
    appState.filteredIssues = [...appState.issues];
    appState.filters = {};

    status.className = 'upload-status success';
    status.textContent = `Loaded ${appState.issues.length} issues from ${file.name}`;

    showMainContent();
    populateFilterOptions();
    renderAll();
  } catch (err) {
    status.className = 'upload-status error';
    status.textContent = `Error: ${err.message}`;
    console.error('Parse error:', err);
  }
}

// ── Display ──

function showMainContent() {
  document.getElementById('main-content').style.display = 'block';
  document.getElementById('btn-print').style.display = '';
  document.getElementById('btn-export-csv').style.display = '';
  document.getElementById('btn-export-summary').style.display = '';
}

function renderAll() {
  Dashboard.render(appState.filteredIssues);
  DataTable.render(appState.filteredIssues);
  Charts.renderAll(appState.filteredIssues);
  Recommendations.render(appState.filteredIssues);
}

// ── Filters ──

function setupFilters() {
  const filterIds = [
    'filter-search', 'filter-status', 'filter-equipment', 'filter-issue-type',
    'filter-responsible', 'filter-company', 'filter-cx-phase', 'filter-priority',
    'filter-date-from', 'filter-date-to',
  ];

  filterIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      const event = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(event, applyFilters);
    }
  });

  document.getElementById('btn-clear-filters').addEventListener('click', clearFilters);
}

function populateFilterOptions() {
  populateSelect('filter-status', uniqueValues('status'));
  populateSelect('filter-equipment', uniqueValues('equipmentType'));
  populateSelect('filter-issue-type', uniqueValues('issueType'));
  populateSelect('filter-responsible', uniqueValues('responsibleParty'));
  populateSelect('filter-company', uniqueValues('company'));
  populateSelect('filter-cx-phase', uniqueValues('cxPhase'));
  populateSelect('filter-priority', uniqueValues('issuePriority'));
}

function populateSelect(selectId, values) {
  const select = document.getElementById(selectId);
  // Keep the "All" option
  select.innerHTML = '<option value="">All</option>';
  values.forEach(v => {
    if (v) {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = v;
      select.appendChild(opt);
    }
  });
}

function uniqueValues(field) {
  const vals = new Set();
  appState.issues.forEach(i => {
    const v = i[field];
    if (v) vals.add(v);
  });
  return [...vals].sort();
}

function applyFilters() {
  const search = document.getElementById('filter-search').value.toLowerCase().trim();
  const status = document.getElementById('filter-status').value;
  const equipment = document.getElementById('filter-equipment').value;
  const issueType = document.getElementById('filter-issue-type').value;
  const responsible = document.getElementById('filter-responsible').value;
  const company = document.getElementById('filter-company').value;
  const cxPhase = document.getElementById('filter-cx-phase').value;
  const priority = document.getElementById('filter-priority').value;
  const dateFrom = document.getElementById('filter-date-from').value;
  const dateTo = document.getElementById('filter-date-to').value;

  let filtered = appState.issues;

  if (search) {
    filtered = filtered.filter(i => {
      const text = [i.id, i.title, i.description, i.status, i.equipmentType,
        i.issueType, i.responsibleParty, i.company, i.location, i.assignedTo,
        i.cxPhase, i.issuePriority, i.equipmentTag].join(' ').toLowerCase();
      return text.includes(search);
    });
  }
  if (status) filtered = filtered.filter(i => i.status === status);
  if (equipment) filtered = filtered.filter(i => i.equipmentType === equipment);
  if (issueType) filtered = filtered.filter(i => i.issueType === issueType);
  if (responsible) filtered = filtered.filter(i => i.responsibleParty === responsible);
  if (company) filtered = filtered.filter(i => i.company === company);
  if (cxPhase) filtered = filtered.filter(i => i.cxPhase === cxPhase);
  if (priority) filtered = filtered.filter(i => i.issuePriority === priority);
  if (dateFrom) {
    const from = new Date(dateFrom);
    filtered = filtered.filter(i => i.createdOnDate && i.createdOnDate >= from);
  }
  if (dateTo) {
    const to = new Date(dateTo);
    to.setHours(23, 59, 59, 999);
    filtered = filtered.filter(i => i.createdOnDate && i.createdOnDate <= to);
  }

  appState.filteredIssues = filtered;

  // Update summary
  const summary = document.getElementById('filter-summary');
  if (filtered.length < appState.issues.length) {
    summary.textContent = `Showing ${filtered.length} of ${appState.issues.length} issues`;
  } else {
    summary.textContent = '';
  }

  renderAll();
}

function clearFilters() {
  document.getElementById('filter-search').value = '';
  document.getElementById('filter-status').value = '';
  document.getElementById('filter-equipment').value = '';
  document.getElementById('filter-issue-type').value = '';
  document.getElementById('filter-responsible').value = '';
  document.getElementById('filter-company').value = '';
  document.getElementById('filter-cx-phase').value = '';
  document.getElementById('filter-priority').value = '';
  document.getElementById('filter-date-from').value = '';
  document.getElementById('filter-date-to').value = '';
  document.getElementById('filter-summary').textContent = '';

  appState.filteredIssues = [...appState.issues];
  renderAll();
}

// ── Export Buttons ──

function setupExportButtons() {
  document.getElementById('btn-export-csv').addEventListener('click', () => {
    Export.exportCSV(appState.filteredIssues);
  });
  document.getElementById('btn-export-summary').addEventListener('click', () => {
    Export.exportSummary(appState.filteredIssues);
  });
}
