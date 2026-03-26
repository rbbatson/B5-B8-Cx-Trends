import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, Legend,
} from 'recharts';
import type { DashboardMetrics, ChartDataPoint, OpenClosedDataPoint } from '../types';
import * as api from '../services/api';

const COLORS = ['#2563eb', '#16a34a', '#f59e0b', '#dc2626', '#8b5cf6', '#06b6d4', '#ec4899', '#f97316', '#14b8a6', '#6366f1'];

export default function DashboardPage() {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [byEquipment, setByEquipment] = useState<ChartDataPoint[]>([]);
  const [byIssueType, setByIssueType] = useState<ChartDataPoint[]>([]);
  const [openClosed, setOpenClosed] = useState<OpenClosedDataPoint[]>([]);
  const [aging, setAging] = useState<{ bucket: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [empty, setEmpty] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const health = await api.getHealth() as { issues: number };
      if (health.issues === 0) {
        setEmpty(true);
        setLoading(false);
        return;
      }
      const [m, eq, it, oc, ag] = await Promise.all([
        api.getDashboardMetrics(),
        api.getByEquipmentType(),
        api.getByIssueType(),
        api.getOpenVsClosed(),
        api.getAgingBuckets(),
      ]);
      setMetrics(m as DashboardMetrics);
      setByEquipment(eq as ChartDataPoint[]);
      setByIssueType(it as ChartDataPoint[]);
      setOpenClosed(oc as OpenClosedDataPoint[]);
      setAging(ag as { bucket: string; count: number }[]);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <div className="loading">Loading dashboard...</div>;

  if (empty) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">{'\u26A0'}</div>
        <div className="empty-state-title">No issues imported yet</div>
        <p>Import ACC Issues data or load sample data to get started.</p>
        <div className="btn-group" style={{ justifyContent: 'center', marginTop: 16 }}>
          <button className="btn btn-primary" onClick={() => navigate('/import')}>Import Data</button>
          <button className="btn" onClick={async () => {
            await api.seedData();
            loadData();
          }}>Load Sample Data</button>
        </div>
      </div>
    );
  }

  if (!metrics) return null;

  return (
    <div>
      <div className="summary-cards">
        <div className="summary-card summary-card--primary">
          <div className="summary-card-label">Total Issues</div>
          <div className="summary-card-value">{metrics.total_issues}</div>
        </div>
        <div className="summary-card summary-card--warning">
          <div className="summary-card-label">Open Issues</div>
          <div className="summary-card-value">{metrics.open_issues}</div>
        </div>
        <div className="summary-card summary-card--success">
          <div className="summary-card-label">Closed Issues</div>
          <div className="summary-card-value">{metrics.closed_issues}</div>
        </div>
        <div className="summary-card summary-card--danger">
          <div className="summary-card-label">High Priority Open</div>
          <div className="summary-card-value">{metrics.high_priority_open}</div>
        </div>
        <div className="summary-card">
          <div className="summary-card-label">Avg Issue Age</div>
          <div className="summary-card-value">{metrics.avg_issue_age_days}<span style={{ fontSize: 14, fontWeight: 400 }}> days</span></div>
        </div>
        <div className="summary-card">
          <div className="summary-card-label">Top Equipment Type</div>
          <div className="summary-card-value" style={{ fontSize: 18 }}>{metrics.most_common_equipment_type}</div>
        </div>
        <div className="summary-card">
          <div className="summary-card-label">Top Issue Type</div>
          <div className="summary-card-value" style={{ fontSize: 18 }}>{metrics.most_common_issue_type}</div>
        </div>
        <div className="summary-card">
          <div className="summary-card-label">Top Responsible Party</div>
          <div className="summary-card-value" style={{ fontSize: 18 }}>{metrics.most_active_responsible_party}</div>
        </div>
        <div className="summary-card summary-card--warning">
          <div className="summary-card-label">Owner Awareness Needed</div>
          <div className="summary-card-value">{metrics.owner_awareness_count}</div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <div className="chart-card-title">Issues by Equipment Type</div>
          <div className="chart-card-body">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byEquipment.slice(0, 12)} layout="vertical" margin={{ left: 100 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={95} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563eb" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-card">
          <div className="chart-card-title">Issues by Issue Type</div>
          <div className="chart-card-body">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byIssueType.slice(0, 12)} layout="vertical" margin={{ left: 140 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={135} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#16a34a" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-card">
          <div className="chart-card-title">Open vs Closed Over Time</div>
          <div className="chart-card-body">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={openClosed}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="open" stackId="1" stroke="#f59e0b" fill="#fef3c7" />
                <Area type="monotone" dataKey="closed" stackId="1" stroke="#16a34a" fill="#dcfce7" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-card">
          <div className="chart-card-title">Open Issue Aging</div>
          <div className="chart-card-body">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={aging}
                  dataKey="count"
                  nameKey="bucket"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={({ bucket, count }: { bucket: string; count: number }) => `${bucket}: ${count}`}
                >
                  {aging.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
