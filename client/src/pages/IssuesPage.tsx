import { useEffect, useState, useCallback } from 'react';
import { AgGridReact } from 'ag-grid-react';
import type { ColDef, GridReadyEvent, GridApi } from 'ag-grid-community';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';
import type { Issue, FilterOptions } from '../types';
import * as api from '../services/api';

const defaultColumns: ColDef<Issue>[] = [
  { field: 'acc_issue_id', headerName: 'ACC ID', width: 100, pinned: 'left' },
  { field: 'title', headerName: 'Title', width: 280, pinned: 'left' },
  {
    field: 'status', headerName: 'Status', width: 100,
    cellStyle: (params) => {
      const val = (params.value || '').toLowerCase();
      if (val === 'open') return { color: '#f59e0b', fontWeight: 600 };
      if (val === 'closed') return { color: '#16a34a', fontWeight: 600 };
      return null;
    }
  },
  { field: 'equipment_tag', headerName: 'Equip Tag', width: 120 },
  { field: 'equipment_type', headerName: 'Equip Type', width: 130 },
  { field: 'issue_type', headerName: 'Issue Type', width: 180 },
  { field: 'severity_bucket', headerName: 'Priority', width: 100,
    cellStyle: (params) => {
      const val = (params.value || '').toLowerCase();
      if (val === 'critical') return { color: '#dc2626', fontWeight: 700 };
      if (val === 'high') return { color: '#f59e0b', fontWeight: 600 };
      return null;
    }
  },
  { field: 'company', headerName: 'Company', width: 140 },
  { field: 'responsible_party', headerName: 'Responsible Party', width: 150 },
  { field: 'cx_phase', headerName: 'CX Phase', width: 200 },
  { field: 'building', headerName: 'Building', width: 120 },
  { field: 'wing', headerName: 'Wing', width: 100 },
  { field: 'room_or_area', headerName: 'Area', width: 140 },
  { field: 'created_on', headerName: 'Created', width: 110 },
  { field: 'due_date', headerName: 'Due Date', width: 110 },
  { field: 'closed_at', headerName: 'Closed At', width: 110 },
  { field: 'issue_age_days', headerName: 'Age (days)', width: 100,
    cellStyle: (params) => {
      const val = params.value as number;
      if (val > 30) return { color: '#dc2626', fontWeight: 600 } as const;
      if (val > 14) return { color: '#f59e0b', fontWeight: 400 } as const;
      return null;
    }
  },
  { field: 'category', headerName: 'Category', width: 120 },
  { field: 'type', headerName: 'Type', width: 130 },
  { field: 'discipline', headerName: 'Discipline', width: 110 },
  { field: 'assigned_to', headerName: 'Assigned To', width: 140 },
  { field: 'root_cause', headerName: 'Root Cause', width: 160 },
  { field: 'owner_awareness_needed', headerName: 'Owner Aware', width: 110 },
];

export default function IssuesPage() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [filterOptions, setFilterOptions] = useState<FilterOptions | null>(null);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [gridApi, setGridApi] = useState<GridApi | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadIssues = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {
        page: String(page),
        limit: '200',
        ...filters,
      };
      if (search) params.search = search;

      const res = await api.getIssues(params) as { issues: Issue[]; total: number };
      setIssues(res.issues);
      setTotal(res.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, filters, search]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  useEffect(() => {
    api.getFilterOptions().then(o => setFilterOptions(o as FilterOptions)).catch(() => {});
  }, []);

  const onGridReady = (params: GridReadyEvent) => {
    setGridApi(params.api);
  };

  const handleRowClick = (event: { data: Issue | undefined }) => {
    if (event.data) setSelectedIssue(event.data);
  };

  const handleExport = async () => {
    try {
      const res = await api.exportCsv(filters);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'issues_export.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export failed', err);
    }
  };

  const handleOverride = async (field: string, value: string) => {
    if (!selectedIssue) return;
    await api.updateIssue(selectedIssue.id, { [field]: value });
    loadIssues();
    setSelectedIssue(prev => prev ? { ...prev, [field.replace('_override', '')]: value } : null);
  };

  const totalPages = Math.ceil(total / 200);

  return (
    <div>
      <div className="filters-bar no-print">
        <input
          className="form-input"
          placeholder="Search issues..."
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          style={{ minWidth: 220 }}
        />
        {filterOptions && (
          <>
            <select className="form-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
              <option value="">All Statuses</option>
              {filterOptions.statuses.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="form-select" value={filters.equipment_type || ''} onChange={e => setFilters(f => ({ ...f, equipment_type: e.target.value }))}>
              <option value="">All Equipment</option>
              {filterOptions.equipment_types.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="form-select" value={filters.issue_type || ''} onChange={e => setFilters(f => ({ ...f, issue_type: e.target.value }))}>
              <option value="">All Issue Types</option>
              {filterOptions.issue_types.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="form-select" value={filters.building || ''} onChange={e => setFilters(f => ({ ...f, building: e.target.value }))}>
              <option value="">All Buildings</option>
              {filterOptions.buildings.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="form-select" value={filters.responsible_party || ''} onChange={e => setFilters(f => ({ ...f, responsible_party: e.target.value }))}>
              <option value="">All Parties</option>
              {filterOptions.responsible_parties.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </>
        )}
        <button className="btn btn-sm" onClick={() => { setFilters({}); setSearch(''); setPage(1); }}>Clear</button>
        <button className="btn btn-sm" onClick={handleExport}>Export CSV</button>
      </div>

      <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginBottom: 8 }}>
        Showing {issues.length} of {total} issues {totalPages > 1 && `(page ${page}/${totalPages})`}
      </div>

      <div className="ag-theme-alpine" style={{ height: 'calc(100vh - 250px)', width: '100%' }}>
        <AgGridReact<Issue>
          rowData={issues}
          columnDefs={defaultColumns}
          defaultColDef={{
            sortable: true,
            filter: true,
            resizable: true,
          }}
          onGridReady={onGridReady}
          onRowClicked={handleRowClick}
          rowSelection="single"
          animateRows
          suppressCellFocus
        />
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', gap: 8, marginTop: 12, alignItems: 'center' }} className="no-print">
          <button className="btn btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</button>
          <span style={{ fontSize: 12 }}>Page {page} of {totalPages}</span>
          <button className="btn btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
        </div>
      )}

      {selectedIssue && (
        <div className="detail-panel">
          <div className="detail-panel-header">
            <strong>{selectedIssue.acc_issue_id} - {selectedIssue.title}</strong>
            <button className="btn btn-sm" onClick={() => setSelectedIssue(null)}>Close</button>
          </div>
          <div className="detail-panel-body">
            <div className="detail-field">
              <div className="detail-field-label">Status</div>
              <div className="detail-field-value">
                <span className={`badge ${selectedIssue.status.toLowerCase() === 'open' ? 'badge-warning' : 'badge-success'}`}>
                  {selectedIssue.status}
                </span>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Priority</div>
              <div className="detail-field-value">
                <span className={`badge ${selectedIssue.severity_bucket === 'Critical' ? 'badge-danger' : selectedIssue.severity_bucket === 'High' ? 'badge-warning' : 'badge-gray'}`}>
                  {selectedIssue.issue_priority || 'Not set'}
                </span>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Description</div>
              <div className="detail-field-value">{selectedIssue.description || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Equipment Tag</div>
              <div className="detail-field-value">{selectedIssue.equipment_tag || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Equipment Type (editable)</div>
              <select
                className="form-select"
                value={selectedIssue.equipment_type}
                onChange={e => handleOverride('equipment_type_override', e.target.value)}
              >
                {(filterOptions?.equipment_types || []).map(t => <option key={t} value={t}>{t}</option>)}
                <option value="Unknown">Unknown</option>
              </select>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Issue Type (editable)</div>
              <select
                className="form-select"
                value={selectedIssue.issue_type}
                onChange={e => handleOverride('issue_type_override', e.target.value)}
              >
                {(filterOptions?.issue_types || []).map(t => <option key={t} value={t}>{t}</option>)}
                <option value="Unknown / Review Needed">Unknown / Review Needed</option>
              </select>
            </div>
            {[
              ['Category', selectedIssue.category],
              ['Type', selectedIssue.type],
              ['Company', selectedIssue.company],
              ['Responsible Party', selectedIssue.responsible_party],
              ['Assigned To', selectedIssue.assigned_to],
              ['Location', selectedIssue.location],
              ['Location Details', selectedIssue.location_details],
              ['Building', selectedIssue.building],
              ['Wing', selectedIssue.wing],
              ['Area', selectedIssue.room_or_area],
              ['CX Phase', selectedIssue.cx_phase],
              ['Root Cause', selectedIssue.root_cause],
              ['Created On', selectedIssue.created_on],
              ['Due Date', selectedIssue.due_date],
              ['Closed At', selectedIssue.closed_at],
              ['Issue Age', `${selectedIssue.issue_age_days} days`],
              ['Owner Awareness', selectedIssue.owner_awareness_needed],
              ['Comments', selectedIssue.comments],
            ].map(([label, value]) => (
              <div className="detail-field" key={label}>
                <div className="detail-field-label">{label}</div>
                <div className="detail-field-value">{value || '-'}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
