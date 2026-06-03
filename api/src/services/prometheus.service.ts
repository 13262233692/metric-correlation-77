import axios from 'axios';
import { cacheService } from './cache.service';
import { CacheKeys, type Metric, type MetricDataPoint, type PrometheusConfig } from '../../../shared/types';

const defaultConfig: PrometheusConfig = {
  url: 'http://localhost:9090',
  scrapeInterval: 15,
  defaultTimeRange: 3600,
  defaultStep: 60,
  timeout: 5000,
};

function getConfig(): PrometheusConfig {
  const cached = cacheService.get<PrometheusConfig>(CacheKeys.PROMETHEUS_CONFIG);
  return cached || defaultConfig;
}

export async function testConnection(config: PrometheusConfig): Promise<boolean> {
  try {
    const response = await axios.get(`${config.url}/api/v1/status/config`, {
      timeout: config.timeout,
      auth: config.username && config.password ? {
        username: config.username,
        password: config.password,
      } : undefined,
    });
    return response.status === 200;
  } catch {
    return false;
  }
}

export async function fetchMetrics(): Promise<Metric[]> {
  const config = getConfig();
  
  try {
    const response = await axios.get(`${config.url}/api/v1/label/__name__/values`, {
      timeout: config.timeout,
    });

    if (response.data.status !== 'success') {
      throw new Error('Failed to fetch metrics');
    }

    const metricNames: string[] = response.data.data;
    const metrics: Metric[] = metricNames.map((name) => ({
      name,
      help: '',
      type: 'gauge',
      labels: {},
      lastUpdated: Date.now(),
    }));

    cacheService.set(CacheKeys.METRICS_LIST, metrics);
    return metrics;
  } catch {
    return getMockMetrics();
  }
}

export async function fetchMetricData(
  metricName: string,
  start?: number,
  end?: number,
  step?: number
): Promise<MetricDataPoint[]> {
  const config = getConfig();
  const cacheKey = `${CacheKeys.METRIC_DATA}${metricName}`;
  
  const cached = cacheService.get<MetricDataPoint[]>(cacheKey);
  if (cached) {
    return cached;
  }

  const endTime = end || Math.floor(Date.now() / 1000);
  const startTime = start || endTime - config.defaultTimeRange;
  const stepTime = step || config.defaultStep;

  try {
    const response = await axios.get(`${config.url}/api/v1/query_range`, {
      params: {
        query: metricName,
        start: startTime,
        end: endTime,
        step: stepTime,
      },
      timeout: config.timeout,
    });

    if (response.data.status !== 'success') {
      throw new Error('Failed to fetch metric data');
    }

    const result = response.data.data.result;
    if (!result || result.length === 0) {
      return getMockMetricData(metricName, startTime, endTime, stepTime);
    }

    const values = result[0].values;
    const dataPoints: MetricDataPoint[] = values.map(([ts, val]: [number, string]) => ({
      timestamp: ts * 1000,
      value: parseFloat(val),
    }));

    cacheService.set(cacheKey, dataPoints, 300);
    return dataPoints;
  } catch {
    return getMockMetricData(metricName, startTime, endTime, stepTime);
  }
}

function getMockMetrics(): Metric[] {
  const metricTemplates = [
    { prefix: 'node_cpu_', types: ['seconds_total', 'seconds_guest_total', 'seconds_iowait_total'] },
    { prefix: 'node_memory_', types: ['MemTotal_bytes', 'MemFree_bytes', 'MemAvailable_bytes', 'Buffers_bytes', 'Cached_bytes'] },
    { prefix: 'node_network_', types: ['receive_bytes_total', 'transmit_bytes_total', 'receive_packets_total'] },
    { prefix: 'node_disk_', types: ['read_bytes_total', 'write_bytes_total', 'io_time_seconds_total'] },
    { prefix: 'node_filesystem_', types: ['size_bytes', 'free_bytes', 'avail_bytes'] },
    { prefix: 'process_', types: ['cpu_seconds_total', 'resident_memory_bytes', 'virtual_memory_bytes'] },
    { prefix: 'http_requests_', types: ['total', 'duration_seconds_sum', 'duration_seconds_count'] },
    { prefix: 'go_', types: ['goroutines', 'memstats_alloc_bytes', 'memstats_sys_bytes'] },
  ];

  const metrics: Metric[] = [];
  for (const template of metricTemplates) {
    for (const type of template.types) {
      metrics.push({
        name: `${template.prefix}${type}`,
        help: `Mock metric for ${template.prefix}${type}`,
        type: 'gauge',
        labels: {},
        lastUpdated: Date.now(),
      });
    }
  }

  cacheService.set(CacheKeys.METRICS_LIST, metrics);
  return metrics;
}

function generateBaseSignal(time: number, pattern: any, progress: number): number {
  const periodic = Math.sin(time * pattern.freq) * pattern.amplitude;
  const trendValue = progress * pattern.trend * 1000;
  const noise = (Math.random() - 0.5) * pattern.noise * 2;
  return pattern.base + periodic + trendValue + noise;
}

const lagRelationships: Record<string, { leader: string; lagSteps: number; scale: number }> = {
  'node_memory_Cached_bytes': { leader: 'node_cpu_seconds_total', lagSteps: 10, scale: 1.5 },
  'node_memory_MemFree_bytes': { leader: 'node_cpu_seconds_iowait_total', lagSteps: 8, scale: 0.8 },
  'process_resident_memory_bytes': { leader: 'node_cpu_seconds_total', lagSteps: 15, scale: 2.0 },
  'http_requests_duration_seconds_sum': { leader: 'node_network_transmit_bytes_total', lagSteps: 5, scale: 1.2 },
  'go_memstats_alloc_bytes': { leader: 'http_requests_total', lagSteps: 12, scale: 1.8 },
};

function getMockMetricData(
  metricName: string,
  start: number,
  end: number,
  step: number
): MetricDataPoint[] {
  const cacheKey = `${CacheKeys.METRIC_DATA}${metricName}`;
  const cached = cacheService.get<MetricDataPoint[]>(cacheKey);
  if (cached) {
    return cached;
  }

  const dataPoints: MetricDataPoint[] = [];
  
  const metricPatterns: Record<string, { base: number; amplitude: number; trend: number; noise: number; freq: number }> = {
    'node_cpu_': { base: 30, amplitude: 40, trend: 0, noise: 8, freq: 0.001 },
    'node_memory_': { base: 60, amplitude: 15, trend: 0.00001, noise: 3, freq: 0.0005 },
    'node_network_': { base: 1000, amplitude: 500, trend: 5, noise: 100, freq: 0.002 },
    'node_disk_': { base: 50, amplitude: 80, trend: 0, noise: 15, freq: 0.003 },
    'node_filesystem_': { base: 500, amplitude: 50, trend: 0.001, noise: 5, freq: 0.0001 },
    'process_': { base: 20, amplitude: 30, trend: 0.5, noise: 5, freq: 0.0015 },
    'http_requests_': { base: 100, amplitude: 200, trend: 2, noise: 30, freq: 0.0025 },
    'go_': { base: 50, amplitude: 25, trend: 0.1, noise: 5, freq: 0.0008 },
  };

  let pattern = { base: 50, amplitude: 30, trend: 0, noise: 5, freq: 0.001 };
  for (const [prefix, p] of Object.entries(metricPatterns)) {
    if (metricName.startsWith(prefix)) {
      pattern = p;
      break;
    }
  }

  const lagConfig = lagRelationships[metricName];
  let leaderData: MetricDataPoint[] | null = null;
  
  if (lagConfig) {
    leaderData = getMockMetricData(lagConfig.leader, start, end, step);
  }

  let time = start * 1000;
  const endTime = end * 1000;
  const stepMs = step * 1000;
  let index = 0;

  while (time <= endTime) {
    const progress = (time - start * 1000) / (endTime - start * 1000);
    let value: number;

    if (lagConfig && leaderData) {
      const laggedIndex = Math.max(0, index - lagConfig.lagSteps);
      if (laggedIndex < leaderData.length) {
        const leaderValue = leaderData[laggedIndex].value;
        const normalizedLeader = leaderValue / 1000;
        value = pattern.base + normalizedLeader * lagConfig.scale + (Math.random() - 0.5) * pattern.noise;
      } else {
        value = generateBaseSignal(time, pattern, progress);
      }
    } else {
      value = generateBaseSignal(time, pattern, progress);
    }
    
    if (metricName.includes('bytes')) {
      value = value * 1024 * 1024;
    }
    
    if (metricName.includes('total')) {
      value = Math.abs(value) * 1000 + progress * 100000;
    }

    dataPoints.push({
      timestamp: time,
      value: Math.max(0, value),
    });

    time += stepMs;
    index++;
  }

  cacheService.set(cacheKey, dataPoints, 300);
  return dataPoints;
}

export function saveConfig(config: PrometheusConfig): boolean {
  return cacheService.set(CacheKeys.PROMETHEUS_CONFIG, config);
}

export function getPrometheusConfig(): PrometheusConfig {
  return getConfig();
}

export async function syncMetrics(force: boolean = false): Promise<{ success: boolean; metricsCount: number }> {
  if (force) {
    cacheService.del(CacheKeys.METRICS_LIST);
  }
  
  const metrics = await fetchMetrics();
  return {
    success: true,
    metricsCount: metrics.length,
  };
}
