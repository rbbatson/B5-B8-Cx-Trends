/**
 * charts.js — All 7 charts using Chart.js
 */

const Charts = (() => {
  // Store chart instances for cleanup on re-render
  const instances = {};

  // Color palette
  const COLORS = [
    '#2563eb', '#dc2626', '#059669', '#d97706', '#7c3aed',
    '#db2777', '#0891b2', '#65a30d', '#ea580c', '#4f46e5',
    '#0d9488', '#c026d3', '#ca8a04', '#e11d48', '#2dd4bf',
    '#6366f1', '#f43f5e', '#14b8a6', '#f59e0b', '#8b5cf6',
  ];

  function renderAll(issues) {
    renderEquipmentChart(issues);
    renderIssueTypeChart(issues);
    renderOpenClosedChart(issues);
    renderTrendChart(issues);
    renderResponsibleChart(issues);
    renderCxPhaseChart(issues);
    renderBellCurve(issues);
  }

  function destroyChart(id) {
    if (instances[id]) {
      instances[id].destroy();
      delete instances[id];
    }
  }

  function countBy(items, field) {
    const counts = {};
    items.forEach(item => {
      const val = item[field] || 'Unknown';
      counts[val] = (counts[val] || 0) + 1;
    });
    // Sort by count descending
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }

  // 1. Equipment Type — horizontal bar
  function renderEquipmentChart(issues) {
    const id = 'chart-equipment';
    destroyChart(id);
    const data = countBy(issues, 'equipmentType');
    const labels = data.map(d => d[0]);
    const values = data.map(d => d[1]);

    instances[id] = new Chart(document.getElementById(id), {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Issues',
          data: values,
          backgroundColor: COLORS.slice(0, labels.length),
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { x: { beginAtZero: true, ticks: { precision: 0 } } },
      }
    });
  }

  // 2. Issue Type — horizontal bar
  function renderIssueTypeChart(issues) {
    const id = 'chart-issue-type';
    destroyChart(id);
    const data = countBy(issues, 'issueType');
    const labels = data.map(d => d[0]);
    const values = data.map(d => d[1]);

    instances[id] = new Chart(document.getElementById(id), {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Issues',
          data: values,
          backgroundColor: COLORS.slice(0, labels.length),
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { x: { beginAtZero: true, ticks: { precision: 0 } } },
      }
    });
  }

  // 3. Open vs Closed — doughnut
  function renderOpenClosedChart(issues) {
    const id = 'chart-open-closed';
    destroyChart(id);
    const open = issues.filter(i => i.isOpen).length;
    const closed = issues.length - open;

    instances[id] = new Chart(document.getElementById(id), {
      type: 'doughnut',
      data: {
        labels: ['Open', 'Closed'],
        datasets: [{
          data: [open, closed],
          backgroundColor: ['#d97706', '#059669'],
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
        },
      }
    });
  }

  // 4. Trend Over Time — line chart by month
  function renderTrendChart(issues) {
    const id = 'chart-trend';
    destroyChart(id);
    const counts = {};
    issues.forEach(i => {
      if (i.trendBucket && i.trendBucket !== 'Unknown') {
        counts[i.trendBucket] = (counts[i.trendBucket] || 0) + 1;
      }
    });
    const sorted = Object.entries(counts).sort((a, b) => a[0].localeCompare(b[0]));
    const labels = sorted.map(d => d[0]);
    const values = sorted.map(d => d[1]);

    instances[id] = new Chart(document.getElementById(id), {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Issues Created',
          data: values,
          borderColor: '#2563eb',
          backgroundColor: 'rgba(37,99,235,0.1)',
          fill: true,
          tension: 0.3,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { title: { display: true, text: 'Month' } },
          y: { beginAtZero: true, ticks: { precision: 0 }, title: { display: true, text: 'Count' } },
        },
      }
    });
  }

  // 5. Responsible Party — bar (top 10)
  function renderResponsibleChart(issues) {
    const id = 'chart-responsible';
    destroyChart(id);
    const data = countBy(issues, 'responsibleParty').slice(0, 10);
    const labels = data.map(d => d[0]);
    const values = data.map(d => d[1]);

    instances[id] = new Chart(document.getElementById(id), {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Issues',
          data: values,
          backgroundColor: COLORS.slice(0, labels.length),
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { maxRotation: 45, minRotation: 0 } },
          y: { beginAtZero: true, ticks: { precision: 0 } },
        },
      }
    });
  }

  // 6. CX Phase — bar
  function renderCxPhaseChart(issues) {
    const id = 'chart-cx-phase';
    destroyChart(id);
    const data = countBy(issues, 'cxPhase');
    const labels = data.map(d => d[0]);
    const values = data.map(d => d[1]);

    instances[id] = new Chart(document.getElementById(id), {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Issues',
          data: values,
          backgroundColor: COLORS.slice(0, labels.length),
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
      }
    });
  }

  // 7. Bell-Curve — histogram by week + smoothed trend line
  function renderBellCurve(issues) {
    const id = 'chart-bell-curve';
    destroyChart(id);

    // Count issues per week
    const counts = {};
    issues.forEach(i => {
      if (i.weekBucket && i.weekBucket !== 'Unknown') {
        counts[i.weekBucket] = (counts[i.weekBucket] || 0) + 1;
      }
    });
    const sorted = Object.entries(counts).sort((a, b) => a[0].localeCompare(b[0]));
    if (sorted.length === 0) return;

    const labels = sorted.map(d => d[0]);
    const values = sorted.map(d => d[1]);

    // Compute smoothed line (simple moving average, window=3)
    const smoothed = movingAverage(values, 3);

    instances[id] = new Chart(document.getElementById(id), {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            type: 'bar',
            label: 'Issues per Week',
            data: values,
            backgroundColor: 'rgba(37,99,235,0.4)',
            borderColor: '#2563eb',
            borderWidth: 1,
            order: 2,
          },
          {
            type: 'line',
            label: 'Smoothed Trend',
            data: smoothed,
            borderColor: '#dc2626',
            backgroundColor: 'transparent',
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.4,
            order: 1,
          },
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
        },
        scales: {
          x: { title: { display: true, text: 'Week' }, ticks: { maxRotation: 45, autoSkip: true, maxTicksLimit: 20 } },
          y: { beginAtZero: true, ticks: { precision: 0 }, title: { display: true, text: 'Issue Count' } },
        },
      }
    });
  }

  function movingAverage(data, window) {
    const result = [];
    for (let i = 0; i < data.length; i++) {
      const start = Math.max(0, i - Math.floor(window / 2));
      const end = Math.min(data.length, i + Math.ceil(window / 2) + 1);
      const slice = data.slice(start, end);
      result.push(slice.reduce((a, b) => a + b, 0) / slice.length);
    }
    return result;
  }

  return { renderAll };
})();
