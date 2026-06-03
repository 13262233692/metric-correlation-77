import axios from 'axios';
import type { Metric, MetricDataPoint, CorrelationResult, GraphData, MetricDetailResponse, CausalDiscoveryResult } from '../../shared/types';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

export async function getMetrics(search?: string, type?: string): Promise<Metric[]> {
  const response = await api.get('/metrics', { params: { search, type } });
  return response.data;
}

export async function getMetricData(
  name: string,
  start?: number,
  end?: number,
  step?: number
): Promise<MetricDataPoint[]> {
  const response = await api.get(`/metrics/${name}/data`, { params: { start, end, step } });
  return response.data;
}

export async function syncMetrics(force?: boolean): Promise<{ success: boolean; metricsCount: number }> {
  const response = await api.post('/metrics/sync', { force });
  return response.data;
}

export async function getCorrelationMatrix(
  method?: 'pearson' | 'mi' | 'both',
  threshold?: number,
  enableLagAnalysis?: boolean
): Promise<CorrelationResult[]> {
  const response = await api.get('/correlation/matrix', { 
    params: { method, threshold, enableLagAnalysis } 
  });
  return response.data;
}

export async function getCorrelationGraph(
  method?: 'pearson' | 'mi',
  threshold?: number,
  topN?: number
): Promise<GraphData> {
  const response = await api.get('/correlation/graph', { params: { method, threshold, topN } });
  return response.data;
}

export async function getCausalGraph(
  algorithm?: 'pc' | 'time-lag' | 'hybrid',
  alpha?: number,
  maxLag?: number,
  confidenceThreshold?: number,
  topN?: number
): Promise<CausalDiscoveryResult> {
  const response = await api.get('/correlation/causal-graph', { 
    params: { algorithm, alpha, maxLag, confidenceThreshold, topN } 
  });
  return response.data;
}

export async function getPairCorrelation(
  metricA: string,
  metricB: string,
  start?: number,
  end?: number,
  maxLag?: number
): Promise<MetricDetailResponse> {
  const response = await api.get(`/correlation/${metricA}/${metricB}`, { 
    params: { start, end, maxLag } 
  });
  return response.data;
}

export async function triggerCompute(force?: boolean): Promise<{ success: boolean; pairsCount: number }> {
  const response = await api.post('/correlation/compute', { force });
  return response.data;
}

export async function getPrometheusConfig(): Promise<{ url: string; status: 'connected' | 'disconnected' }> {
  const response = await api.get('/config/prometheus');
  return response.data;
}

export async function updatePrometheusConfig(config: {
  url: string;
  username?: string;
  password?: string;
}): Promise<{ success: boolean; connected: boolean }> {
  const response = await api.post('/config/prometheus', config);
  return response.data;
}

export default api;
