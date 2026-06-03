export interface MetricDataPoint {
  timestamp: number;
  value: number;
}

export interface Metric {
  name: string;
  help: string;
  type: 'counter' | 'gauge' | 'histogram' | 'summary';
  labels: Record<string, string>;
  lastUpdated: number;
}

export interface LagCorrelationResult {
  lag: number;
  correlation: number;
  pValue?: number;
}

export interface CrossCorrelationResult {
  maxCorrelation: number;
  bestLag: number;
  correlations: LagCorrelationResult[];
  isLagged: boolean;
}

export interface LaggedDependency {
  hasLaggedCorrelation: boolean;
  leadingSeries: 'A' | 'B' | 'none';
  lag: number;
  strength: number;
}

export interface CorrelationResult {
  metricA: string;
  metricB: string;
  pearson: number;
  mutualInformation: number;
  crossCorrelation?: CrossCorrelationResult;
  laggedDependency?: LaggedDependency;
  pValue?: number;
  sampleCount: number;
}

export interface GraphNode {
  id: string;
  name: string;
  type: string;
  val: number;
  color: string;
}

export interface GraphEdge {
  source: string;
  target: string;
  pearson: number;
  mutualInformation: number;
  value: number;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphEdge[];
}

export interface PrometheusConfig {
  url: string;
  username?: string;
  password?: string;
  scrapeInterval: number;
  defaultTimeRange: number;
  defaultStep: number;
  timeout: number;
}

export interface CacheConfig {
  stdTTL: number;
  checkperiod: number;
  maxKeys: number;
}

export enum CacheKeys {
  METRICS_LIST = 'metrics:list',
  METRIC_DATA = 'metric:data:',
  CORRELATION_MATRIX = 'correlation:matrix',
  CORRELATION_GRAPH = 'correlation:graph',
  PROMETHEUS_CONFIG = 'config:prometheus',
}

export interface CausalEdge {
  source: string;
  target: string;
  weight: number;
  confidence: number;
  method: 'pc' | 'time-lag' | 'hybrid';
  pValue?: number;
  isDirected: boolean;
}

export interface CausalGraph {
  nodes: GraphNode[];
  edges: CausalEdge[];
}

export interface CausalDiscoveryResult {
  graph: CausalGraph;
  algorithm: string;
  confidenceThreshold: number;
  processingTime: number;
  independenceTests: number;
}

export interface MetricDetailResponse {
  pearson: number;
  mutualInformation: number;
  crossCorrelation: CrossCorrelationResult;
  laggedDependency: LaggedDependency;
  dataA: MetricDataPoint[];
  dataB: MetricDataPoint[];
}
