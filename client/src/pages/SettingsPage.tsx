import { useEffect, useState } from 'react';
import * as api from '../services/api';

interface Rule {
  id: number;
  pattern: string;
  equipment_type?: string;
  issue_type?: string;
  match_field: string;
  priority: number;
  active: number;
}

interface SpareRule {
  id: number;
  equipment_type: string;
  issue_pattern: string;
  recommended_part: string;
  reason: string;
  min_occurrences: number;
  confidence: string;
  active: number;
}

type TabId = 'equipment' | 'issue-type' | 'spare-parts';

export default function SettingsPage() {
  const [tab, setTab] = useState<TabId>('equipment');
  const [equipRules, setEquipRules] = useState<Rule[]>([]);
  const [issueRules, setIssueRules] = useState<Rule[]>([]);
  const [spareRules, setSpareRules] = useState<SpareRule[]>([]);
  const [reclassifying, setReclassifying] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadRules();
  }, []);

  async function loadRules() {
    const [eq, it, sp] = await Promise.all([
      api.getEquipmentRules(),
      api.getIssueTypeRules(),
      api.getSparePartRules(),
    ]);
    setEquipRules(eq as Rule[]);
    setIssueRules(it as Rule[]);
    setSpareRules(sp as SpareRule[]);
  }

  const handleReclassify = async () => {
    setReclassifying(true);
    setMessage('');
    try {
      const res = await api.reclassifyAll() as { reclassified: number };
      setMessage(`Reclassified ${res.reclassified} issues using current rules.`);
    } catch (err) {
      setMessage(`Error: ${(err as Error).message}`);
    } finally {
      setReclassifying(false);
    }
  };

  const handleDeleteEquipRule = async (id: number) => {
    await api.deleteEquipmentRule(id);
    setEquipRules(r => r.filter(x => x.id !== id));
  };

  const handleDeleteIssueRule = async (id: number) => {
    await api.deleteIssueTypeRule(id);
    setIssueRules(r => r.filter(x => x.id !== id));
  };

  const handleDeleteSpareRule = async (id: number) => {
    await api.deleteSparePartRule(id);
    setSpareRules(r => r.filter(x => x.id !== id));
  };

  const [newEquip, setNewEquip] = useState({ pattern: '', equipment_type: '', match_field: 'any', priority: 10 });
  const [newIssue, setNewIssue] = useState({ pattern: '', issue_type: '', match_field: 'any', priority: 10 });
  const [newSpare, setNewSpare] = useState({ equipment_type: '', issue_pattern: '', recommended_part: '', reason: '', min_occurrences: 3, confidence: 'medium' });

  const addEquipRule = async () => {
    if (!newEquip.pattern || !newEquip.equipment_type) return;
    await api.addEquipmentRule(newEquip);
    setNewEquip({ pattern: '', equipment_type: '', match_field: 'any', priority: 10 });
    loadRules();
  };

  const addIssueRule = async () => {
    if (!newIssue.pattern || !newIssue.issue_type) return;
    await api.addIssueTypeRule(newIssue);
    setNewIssue({ pattern: '', issue_type: '', match_field: 'any', priority: 10 });
    loadRules();
  };

  const addSpareRule = async () => {
    if (!newSpare.issue_pattern || !newSpare.recommended_part) return;
    await api.addSparePartRule(newSpare);
    setNewSpare({ equipment_type: '', issue_pattern: '', recommended_part: '', reason: '', min_occurrences: 3, confidence: 'medium' });
    loadRules();
  };

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <button className="btn btn-primary" onClick={handleReclassify} disabled={reclassifying}>
          {reclassifying ? 'Reclassifying...' : 'Re-classify All Issues'}
        </button>
        {message && <span style={{ marginLeft: 12, color: 'var(--color-success)' }}>{message}</span>}
      </div>

      <div className="tabs">
        <div className={`tab ${tab === 'equipment' ? 'active' : ''}`} onClick={() => setTab('equipment')}>Equipment Rules ({equipRules.length})</div>
        <div className={`tab ${tab === 'issue-type' ? 'active' : ''}`} onClick={() => setTab('issue-type')}>Issue Type Rules ({issueRules.length})</div>
        <div className={`tab ${tab === 'spare-parts' ? 'active' : ''}`} onClick={() => setTab('spare-parts')}>Spare Parts Rules ({spareRules.length})</div>
      </div>

      {tab === 'equipment' && (
        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header">Add Equipment Rule</div>
            <div className="card-body" style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Pattern</label>
                <input className="form-input" value={newEquip.pattern} onChange={e => setNewEquip({ ...newEquip, pattern: e.target.value })} placeholder="e.g. ATS" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Equipment Type</label>
                <input className="form-input" value={newEquip.equipment_type} onChange={e => setNewEquip({ ...newEquip, equipment_type: e.target.value })} placeholder="e.g. ATS" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Match Field</label>
                <select className="form-select" value={newEquip.match_field} onChange={e => setNewEquip({ ...newEquip, match_field: e.target.value })}>
                  <option value="any">Any</option>
                  <option value="title">Title</option>
                  <option value="description">Description</option>
                  <option value="location">Location</option>
                  <option value="tag">Tag</option>
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Priority</label>
                <input className="form-input" type="number" value={newEquip.priority} onChange={e => setNewEquip({ ...newEquip, priority: parseInt(e.target.value) })} style={{ width: 70 }} />
              </div>
              <button className="btn btn-primary btn-sm" onClick={addEquipRule}>Add</button>
            </div>
          </div>

          <table className="data-table">
            <thead>
              <tr>
                <th>Pattern</th>
                <th>Equipment Type</th>
                <th>Match Field</th>
                <th>Priority</th>
                <th>Active</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {equipRules.map(r => (
                <tr key={r.id}>
                  <td><code>{r.pattern}</code></td>
                  <td>{r.equipment_type}</td>
                  <td>{r.match_field}</td>
                  <td>{r.priority}</td>
                  <td><span className={`badge ${r.active ? 'badge-success' : 'badge-gray'}`}>{r.active ? 'Yes' : 'No'}</span></td>
                  <td><button className="btn btn-sm btn-danger" onClick={() => handleDeleteEquipRule(r.id)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'issue-type' && (
        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header">Add Issue Type Rule</div>
            <div className="card-body" style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Pattern</label>
                <input className="form-input" value={newIssue.pattern} onChange={e => setNewIssue({ ...newIssue, pattern: e.target.value })} placeholder="e.g. torque" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Issue Type</label>
                <input className="form-input" value={newIssue.issue_type} onChange={e => setNewIssue({ ...newIssue, issue_type: e.target.value })} placeholder="e.g. Electrical Connection / Torque" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Match Field</label>
                <select className="form-select" value={newIssue.match_field} onChange={e => setNewIssue({ ...newIssue, match_field: e.target.value })}>
                  <option value="any">Any</option>
                  <option value="title">Title</option>
                  <option value="description">Description</option>
                  <option value="comments">Comments</option>
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Priority</label>
                <input className="form-input" type="number" value={newIssue.priority} onChange={e => setNewIssue({ ...newIssue, priority: parseInt(e.target.value) })} style={{ width: 70 }} />
              </div>
              <button className="btn btn-primary btn-sm" onClick={addIssueRule}>Add</button>
            </div>
          </div>

          <table className="data-table">
            <thead>
              <tr>
                <th>Pattern</th>
                <th>Issue Type</th>
                <th>Match Field</th>
                <th>Priority</th>
                <th>Active</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {issueRules.map(r => (
                <tr key={r.id}>
                  <td><code>{r.pattern}</code></td>
                  <td>{r.issue_type}</td>
                  <td>{r.match_field}</td>
                  <td>{r.priority}</td>
                  <td><span className={`badge ${r.active ? 'badge-success' : 'badge-gray'}`}>{r.active ? 'Yes' : 'No'}</span></td>
                  <td><button className="btn btn-sm btn-danger" onClick={() => handleDeleteIssueRule(r.id)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'spare-parts' && (
        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header">Add Spare Part Rule</div>
            <div className="card-body" style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Equipment Type (optional)</label>
                <input className="form-input" value={newSpare.equipment_type} onChange={e => setNewSpare({ ...newSpare, equipment_type: e.target.value })} placeholder="Leave blank for all" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Issue Pattern</label>
                <input className="form-input" value={newSpare.issue_pattern} onChange={e => setNewSpare({ ...newSpare, issue_pattern: e.target.value })} placeholder="e.g. leak" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Recommended Part</label>
                <input className="form-input" value={newSpare.recommended_part} onChange={e => setNewSpare({ ...newSpare, recommended_part: e.target.value })} placeholder="e.g. Seal kits" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Reason</label>
                <input className="form-input" value={newSpare.reason} onChange={e => setNewSpare({ ...newSpare, reason: e.target.value })} placeholder="Why recommend this" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Min Count</label>
                <input className="form-input" type="number" value={newSpare.min_occurrences} onChange={e => setNewSpare({ ...newSpare, min_occurrences: parseInt(e.target.value) })} style={{ width: 70 }} />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Confidence</label>
                <select className="form-select" value={newSpare.confidence} onChange={e => setNewSpare({ ...newSpare, confidence: e.target.value })}>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <button className="btn btn-primary btn-sm" onClick={addSpareRule}>Add</button>
            </div>
          </div>

          <table className="data-table">
            <thead>
              <tr>
                <th>Equipment Type</th>
                <th>Issue Pattern</th>
                <th>Recommended Part</th>
                <th>Reason</th>
                <th>Min Count</th>
                <th>Confidence</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {spareRules.map(r => (
                <tr key={r.id}>
                  <td>{r.equipment_type || <em>All</em>}</td>
                  <td><code>{r.issue_pattern}</code></td>
                  <td>{r.recommended_part}</td>
                  <td style={{ maxWidth: 250, fontSize: 11 }}>{r.reason}</td>
                  <td>{r.min_occurrences}</td>
                  <td><span className={`badge confidence-${r.confidence}`}>{r.confidence}</span></td>
                  <td><button className="btn btn-sm btn-danger" onClick={() => handleDeleteSpareRule(r.id)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
