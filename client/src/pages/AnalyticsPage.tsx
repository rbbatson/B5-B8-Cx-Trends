import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, AreaChart, Area, Legend, PieChart, Pie, Cell,
  ComposedChart,
} from 'recharts';
import type {
  ChartDataPoint, TrendDataPoint, OpenClosedDataPoint, BellCurveDataPoint,
  RepeatIssue, TradePartySummary,
} from '../types';
import * as api from '../services/api';

const COLORS = ['#2563eb', '#16a34a', '#f59e0b', '#dc2626', '#8b5cf6', '#06b6d4', '#ec4899', '#f97316', '#14b8a6', '#6366f1'];

export default function AnalyticsPage() {
  const [granularity, setGranularity] = useState<'month' | 'week'>('month');
  const [byEquipment, setByEquipment] = useState<ChartDataPoint[]>([]);
  const [byIssueType, setByIssueType] = useState<ChartDataPoint[]>([]);
  const [byBuilding, setByBuilding] = useState<ChartDataPoint[]>([]);
  const [byParty, setByParty] = useState<ChartDataPoint[]>([]);
  const [byCxPhase, setByCxPhase] = useState<ChartDataPoint[]>([]);
  const [trend, setTrend] = useState<TrendDataPoint[]>([]);
  const [openClosed, setOpenClosed] = useState<OpenClosedDataPoint[]>([]);
  const [bellCurve, setBellCurve] = useState<BellCurveDataPoint[]>([]);
  const [avgByEquip, setAvgByEquip] = useState<{ name: string; avg_days: number }[]>([]);
  const [avgByParty, setAvgByParty] = useState<{ name: string; avg_days: number }[]>([]);
  const [repeats, setRepeats] = useState<RepeatIssue[]>([]);
  const [tradeSummary, setTradeSummary] = useState<TradePartySummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.getByEquipmentType(),
      api.getByIssueType(),
      api.getByBuilding(),
      api.getByResponsibleParty(),
      api.getByCxPhase(),
      api.getTrend(granularity),
      api.getOpenVsClosed(),
      api.getBellCurve(),
      api.getAvgDaysByEquipment(),
      api.getAvgDaysByParty(),
      api.getRepeatIssues(),
      api.getTradeSummary(),
    ]).then(([eq, it, bld, party, cx, tr, oc, bc, ae, ap, rep, ts]) => {
      setByEquipment(eq as ChartDataPoint[]);
      setByIssueType(it as ChartDataPoint[]);
      setByBuilding(bld as ChartDataPoint[]);
      setByParty(party as ChartDataPoint[]);
      setByCxPhase(cx as ChartDataPoint[]);
      setTrend(tr as TrendDataPoint[]);
      setOpenClosed(oc as OpenClosedDataPoint[]);
      setBellCurve(bc as BellCurveDataPoint[]);
      setAvgByEquip(ae as { name: string; avg_days: number }[]);
      setAvgByParty(ap as { name: string; avg_days: number }[]);
      setRepeats(rep as RepeatIssue[]);
      setTradeSummary(ts as TradePartySummary[]);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [granularity]);

  if (loading) return <div className="loading">Loading analytics...</div>;

  return (
    <div>
      <div className="btn-group no-print" style={{ marginBottom: 20 }}>
        <button className={`btn btn-sm ${granularity === 'month' ? 'btn-primary' : ''}`} onClick={() => setGranularity('month')}>Monthly</button>
        <button className={`btn btn-sm ${granularity === 'week' ? 'btn-primary' : ''}`} onClick={() => setGranularity('week')}>Weekly</button>
      </div>

      <div className="charts-grid">
        {/* 1. Equipment Type */}
        <div className="chart-card">
          <div className="chart-card-title">Issue Count by Equipment Type</div>
          <div className="chart-card-body">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byEquipment.slice(0, 15)} layout="vertical" margin={{ left: 110 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={105} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563eb" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Issue Type */}
        <div className="chart-card">
          <div className="chart-card-title">Issue Count by Issue Type</div>
          <div className="chart-card-body">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byIssueType.slice(0, 15)} layout="vertical" margin={{ left: 160 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={155} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#16a34a" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Trend Over Time */}
        <div className="chart-card">
          <div className="chart-card-title">Issue Trend Over Time ({granularity})</div>
          <div className="chart-card-body">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#2563eb" strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Open vs Closed */}
        <div className="chart-card">
          <div className="chart-card-title">Open vs Closed Issues Over Time</div>
          <div className="chart-card-body">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={openClosed}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="open" stackId="1" stroke="#f59e0b" fill="#fef3c7" name="Open" />
                <Area type="monotone" dataKey="closed" stackId="1" stroke="#16a34a" fill="#dcfce7" name="Closed" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5. Responsible Party */}
        <div className="chart-card">
          <div className="chart-card-title">Issue Count by Responsible Party</div>
          <div className="chart-card-body">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byParty.slice(0, 10)} layout="vertical" margin={{ left: 110 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={105} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 6. Building */}
        <div className="chart-card">
          <div className="chart-card-title">Issue Count by Building / Area</div>
          <div className="chart-card-body">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byBuilding.slice(0, 10)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#06b6d4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 7. Bell Curve Distribution */}
        <div className="chart-card">
          <div className="chart-card-title">Issue Distribution Over Time (density visualization)</div>
          <div className="chart-card-body">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={bellCurve}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" tick={{ fontSize: 9 }} />
                <YAxis yAxisId="count" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="cumulative" orientation="right" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Area yAxisId="count" type="monotone" dataKey="count" stroke="#2563eb" fill="#dbeafe" name="Issue Count (density)" />
                <Line yAxisId="cumulative" type="monotone" dataKey="cumulative" stroke="#dc2626" strokeWidth={2} dot={false} name="Cumulative" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 8. CX Phase */}
        <div className="chart-card">
          <div className="chart-card-title">Issue Count by CX Phase</div>
          <div className="chart-card-body">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={byCxPhase}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={({ name, count }: { name: string; count: number }) => `${name}: ${count}`}
                >
                  {byCxPhase.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 9. Avg Days Open by Equipment */}
        <div className="chart-card">
          <div className="chart-card-title">Average Days Open by Equipment Type</div>
          <div className="chart-card-body">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={avgByEquip.slice(0, 12)} layout="vertical" margin={{ left: 110 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={105} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="avg_days" fill="#f59e0b" radius={[0, 4, 4, 0]} name="Avg Days" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 10. Avg Days Open by Party */}
        <div className="chart-card">
          <div className="chart-card-title">Average Days Open by Responsible Party</div>
          <div className="chart-card-body">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={avgByParty.slice(0, 10)} layout="vertical" margin={{ left: 110 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={105} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="avg_days" fill="#ec4899" radius={[0, 4, 4, 0]} name="Avg Days" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Repeat Issues Table */}
      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-header">Repeat / Recurring Issues</div>
        <div className="card-body">
          {repeats.length === 0 ? (
            <div style={{ color: 'var(--color-text-secondary)', padding: 20, textAlign: 'center' }}>
              No repeat issues detected yet.
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Equipment Tag</th>
                  <th>Equipment Type</th>
                  <th>Issue Type</th>
                  <th>Occurrences</th>
                </tr>
              </thead>
              <tbody>
                {repeats.map((r, i) => (
                  <tr key={i}>
                    <td><code>{r.equipment_tag}</code></td>
                    <td>{r.equipment_type}</td>
                    <td>{r.issue_type}</td>
                    <td><strong>{r.count}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Trade / Party Summary */}
      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-header">Trade / Responsible Party Summary</div>
        <div className="card-body">
          <table className="data-table">
            <thead>
              <tr>
                <th>Responsible Party</th>
                <th>Total</th>
                <th>Open</th>
                <th>Closed</th>
                <th>Avg Closure (days)</th>
              </tr>
            </thead>
            <tbody>
              {tradeSummary.map((t, i) => (
                <tr key={i}>
                  <td><strong>{t.name}</strong></td>
                  <td>{t.total}</td>
                  <td className="status-open">{t.open}</td>
                  <td className="status-closed">{t.closed}</td>
                  <td>{t.avg_closure_days ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
