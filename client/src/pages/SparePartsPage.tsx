import { useEffect, useState } from 'react';
import type { SparePartRecommendation } from '../types';
import * as api from '../services/api';

export default function SparePartsPage() {
  const [recs, setRecs] = useState<SparePartRecommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterEquip, setFilterEquip] = useState('');
  const [filterConf, setFilterConf] = useState('');

  useEffect(() => {
    api.getSparePartsRecs()
      .then(r => setRecs(r as SparePartRecommendation[]))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Generating recommendations...</div>;

  const filtered = recs.filter(r => {
    if (filterEquip && r.equipment_type !== filterEquip) return false;
    if (filterConf && r.confidence !== filterConf) return false;
    return true;
  });

  const equipTypes = [...new Set(recs.map(r => r.equipment_type))].sort();

  return (
    <div>
      <p style={{ color: 'var(--color-text-secondary)', marginBottom: 16 }}>
        Recommendations are generated from recurring issue patterns using transparent, editable rules.
        Adjust rules on the Settings page.
      </p>

      <div className="filters-bar no-print">
        <select className="form-select" value={filterEquip} onChange={e => setFilterEquip(e.target.value)}>
          <option value="">All Equipment Types</option>
          {equipTypes.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="form-select" value={filterConf} onChange={e => setFilterConf(e.target.value)}>
          <option value="">All Confidence</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <button className="btn btn-sm" onClick={() => { setFilterEquip(''); setFilterConf(''); }}>Clear</button>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-title">No recommendations generated</div>
          <p>Import more data or adjust spare part rules in Settings.</p>
        </div>
      ) : (
        <div className="card">
          <div className="card-body" style={{ padding: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Equipment Type</th>
                  <th>Issue Pattern</th>
                  <th>Recommended Spare Part</th>
                  <th>Reason</th>
                  <th>Confidence</th>
                  <th>Frequency</th>
                  <th>Affected Units</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, i) => (
                  <tr key={i}>
                    <td><strong>{r.equipment_type}</strong></td>
                    <td><code>{r.issue_pattern}</code></td>
                    <td>{r.recommended_part}</td>
                    <td style={{ maxWidth: 300, fontSize: 11 }}>{r.reason}</td>
                    <td>
                      <span className={`badge confidence-${r.confidence}`}>
                        {r.confidence}
                      </span>
                    </td>
                    <td><strong>{r.frequency}</strong></td>
                    <td>{r.affected_issues}</td>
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
