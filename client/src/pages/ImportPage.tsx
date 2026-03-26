import { useState, useCallback, useEffect } from 'react';
import type { ImportPreview } from '../types';
import * as api from '../services/api';

export default function ImportPage() {
  const [dragActive, setDragActive] = useState(false);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ importId: string; rowCount: number } | null>(null);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<Array<{ id: string; filename: string; imported_at: string; row_count: number }>>([]);

  useEffect(() => {
    api.getImportHistory().then(h => setHistory(h as typeof history)).catch(() => {});
  }, [result]);

  const handleFile = useCallback(async (file: File) => {
    setError('');
    setResult(null);
    try {
      const data = await api.uploadPreview(file) as ImportPreview;
      setPreview(data);
      setMapping(data.mapping);
    } catch (err) {
      setError(`Failed to preview file: ${(err as Error).message}`);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleConfirm = async () => {
    if (!preview) return;
    setImporting(true);
    setError('');
    try {
      const res = await api.confirmImport({
        tempPath: preview.tempPath,
        filename: preview.filename,
        fileType: preview.fileType,
        mapping,
      }) as { importId: string; rowCount: number };
      setResult(res);
      setPreview(null);
    } catch (err) {
      setError(`Import failed: ${(err as Error).message}`);
    } finally {
      setImporting(false);
    }
  };

  const handleDeleteImport = async (id: string) => {
    await api.deleteImport(id);
    setHistory(h => h.filter(i => i.id !== id));
  };

  const normalizedFields = [
    'acc_issue_id', 'title', 'status', 'category', 'type', 'description',
    'assigned_to', 'company', 'watchers', 'created_by', 'created_on',
    'due_date', 'start_date', 'location', 'location_details', 'placement',
    'root_cause', 'published', 'updated_by', 'updated_on', 'closed_by',
    'closed_at', 'comments', 'created_on_behalf_of', 'cx_phase',
    'issue_priority', 'owner_awareness_needed', 'responsible_party',
  ];

  return (
    <div>
      {result && (
        <div className="card" style={{ marginBottom: 20, borderColor: '#16a34a' }}>
          <div className="card-body" style={{ color: '#166534' }}>
            Import successful! {result.rowCount} issues imported.
          </div>
        </div>
      )}

      {error && (
        <div className="card" style={{ marginBottom: 20, borderColor: '#dc2626' }}>
          <div className="card-body" style={{ color: '#991b1b' }}>{error}</div>
        </div>
      )}

      {!preview && (
        <>
          <div
            className={`drop-zone ${dragActive ? 'drop-zone--active' : ''}`}
            onDragOver={e => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => document.getElementById('file-input')?.click()}
          >
            <div className="drop-zone-icon">{'\u21EA'}</div>
            <div className="drop-zone-text">Drag & drop an ACC Issues export file here</div>
            <div className="drop-zone-sub">Supports .xlsx, .xls, and .csv files</div>
            <input
              id="file-input"
              type="file"
              accept=".xlsx,.xls,.csv"
              style={{ display: 'none' }}
              onChange={handleFileInput}
            />
          </div>

          <div style={{ marginTop: 16, textAlign: 'center' }}>
            <button className="btn" onClick={async () => {
              try {
                await api.seedData();
                setResult({ importId: 'seed', rowCount: 25 });
              } catch (err) {
                setError((err as Error).message);
              }
            }}>
              Load Sample Data (25 issues)
            </button>
          </div>
        </>
      )}

      {preview && (
        <div>
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header">
              File: {preview.filename} ({preview.totalRows} rows detected)
            </div>
            <div className="card-body">
              <h3 style={{ margin: '0 0 12px', fontSize: 14 }}>Column Mapping</h3>
              <p style={{ fontSize: 12, color: 'var(--color-text-secondary)', margin: '0 0 12px' }}>
                Review and adjust how source columns map to normalized fields.
              </p>

              <div style={{ maxHeight: 400, overflowY: 'auto' }}>
                {preview.headers.map(header => (
                  <div key={header} className="mapping-row">
                    <div style={{ fontFamily: 'monospace', fontSize: 12 }}>{header}</div>
                    <div className="mapping-arrow">{'\u2192'}</div>
                    <select
                      className="form-select"
                      value={mapping[header] || ''}
                      onChange={e => setMapping(m => ({ ...m, [header]: e.target.value }))}
                    >
                      <option value="">(skip)</option>
                      {normalizedFields.map(f => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header">Preview (first {preview.sampleRows.length} rows)</div>
            <div className="preview-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    {preview.headers.map(h => <th key={h}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {preview.sampleRows.map((row, i) => (
                    <tr key={i}>
                      {preview.headers.map(h => (
                        <td key={h} style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {row[h]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="btn-group">
            <button className="btn btn-primary" onClick={handleConfirm} disabled={importing}>
              {importing ? 'Importing...' : `Confirm Import (${preview.totalRows} rows)`}
            </button>
            <button className="btn" onClick={() => setPreview(null)}>Cancel</button>
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="card" style={{ marginTop: 24 }}>
          <div className="card-header">Import History</div>
          <div className="card-body">
            <table className="data-table">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Rows</th>
                  <th>Imported At</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {history.map(h => (
                  <tr key={h.id}>
                    <td>{h.filename}</td>
                    <td>{h.row_count}</td>
                    <td>{new Date(h.imported_at).toLocaleString()}</td>
                    <td>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDeleteImport(h.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
