const BASE = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

// Dashboard
export const getDashboardMetrics = () => request('/analytics/dashboard');
export const getHealth = () => request('/health');

// Analytics
export const getByEquipmentType = () => request('/analytics/by-equipment-type');
export const getByIssueType = () => request('/analytics/by-issue-type');
export const getByBuilding = () => request('/analytics/by-building');
export const getByResponsibleParty = () => request('/analytics/by-responsible-party');
export const getByCxPhase = () => request('/analytics/by-cx-phase');
export const getOpenVsClosed = () => request('/analytics/open-vs-closed');
export const getTrend = (granularity = 'month') => request(`/analytics/trend?granularity=${granularity}`);
export const getBellCurve = () => request('/analytics/bell-curve');
export const getAvgDaysByEquipment = () => request('/analytics/avg-days-by-equipment');
export const getAvgDaysByParty = () => request('/analytics/avg-days-by-party');
export const getRepeatIssues = () => request('/analytics/repeat-issues');
export const getAgingBuckets = () => request('/analytics/aging-buckets');
export const getTradeSummary = () => request('/analytics/trade-summary');
export const getSparePartsRecs = () => request('/analytics/spare-parts');

// Issues
export const getIssues = (params: Record<string, string>) => {
  const qs = new URLSearchParams(params).toString();
  return request(`/issues?${qs}`);
};
export const getIssue = (id: number) => request(`/issues/${id}`);
export const updateIssue = (id: number, data: Record<string, string>) =>
  request(`/issues/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
export const getFilterOptions = () => request('/issues/filters/options');
export const exportCsv = (params: Record<string, string>) => {
  const qs = new URLSearchParams(params).toString();
  return fetch(`${BASE}/issues/export/csv?${qs}`);
};

// Import
export const uploadPreview = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${BASE}/import/preview`, { method: 'POST', body: formData });
  if (!res.ok) throw new Error('Upload failed');
  return res.json();
};
export const confirmImport = (data: { tempPath: string; filename: string; fileType: string; mapping: Record<string, string> }) =>
  request('/import/confirm', { method: 'POST', body: JSON.stringify(data) });
export const getImportHistory = () => request('/import/history');
export const deleteImport = (id: string) => request(`/import/${id}`, { method: 'DELETE' });

// Rules
export const getEquipmentRules = () => request('/rules/equipment');
export const addEquipmentRule = (data: Record<string, unknown>) =>
  request('/rules/equipment', { method: 'POST', body: JSON.stringify(data) });
export const updateEquipmentRule = (id: number, data: Record<string, unknown>) =>
  request(`/rules/equipment/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteEquipmentRule = (id: number) =>
  request(`/rules/equipment/${id}`, { method: 'DELETE' });

export const getIssueTypeRules = () => request('/rules/issue-type');
export const addIssueTypeRule = (data: Record<string, unknown>) =>
  request('/rules/issue-type', { method: 'POST', body: JSON.stringify(data) });
export const updateIssueTypeRule = (id: number, data: Record<string, unknown>) =>
  request(`/rules/issue-type/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteIssueTypeRule = (id: number) =>
  request(`/rules/issue-type/${id}`, { method: 'DELETE' });

export const getSparePartRules = () => request('/rules/spare-parts');
export const addSparePartRule = (data: Record<string, unknown>) =>
  request('/rules/spare-parts', { method: 'POST', body: JSON.stringify(data) });
export const updateSparePartRule = (id: number, data: Record<string, unknown>) =>
  request(`/rules/spare-parts/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteSparePartRule = (id: number) =>
  request(`/rules/spare-parts/${id}`, { method: 'DELETE' });

export const reclassifyAll = () => request('/rules/reclassify', { method: 'POST' });

// Views
export const getSavedViews = () => request('/rules/views');
export const saveView = (data: Record<string, unknown>) =>
  request('/rules/views', { method: 'POST', body: JSON.stringify(data) });
export const deleteView = (id: string) => request(`/rules/views/${id}`, { method: 'DELETE' });

// Seed
export const seedData = () => request('/seed', { method: 'POST' });
