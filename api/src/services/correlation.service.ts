import { pearsonCorrelation } from '../utils/pearson';
import { mutualInformation } from '../utils/mutualInfo';
import { crossCorrelation, detectLaggedDependency } from '../utils/crossCorrelation';
import { hybridCausalDiscovery } from '../utils/pcAlgorithm';
import { fetchMetricData } from './prometheus.service';
import { cacheService } from './cache.service';
import { CacheKeys, type CorrelationResult, type GraphData, type GraphNode, type GraphEdge, type LaggedDependency, type CausalDiscoveryResult, type CausalGraph, type CausalEdge } from '../../../shared/types';
import { syncMetrics } from './prometheus.service';

export async function computeCorrelationMatrix(
  method: 'pearson' | 'mi' | 'both' = 'both',
  threshold: number = 0.3,
  enableLagAnalysis: boolean = true
): Promise<CorrelationResult[]> {
  const cacheKey = `${CacheKeys.CORRELATION_MATRIX}:${method}:${threshold}:${enableLagAnalysis}`;
  const cached = cacheService.get<CorrelationResult[]>(cacheKey);
  
  if (cached) {
    return cached;
  }

  const metrics = cacheService.get<any[]>(CacheKeys.METRICS_LIST) || [];
  const metricNames = metrics.slice(0, 15).map((m: any) => m.name);
  
  const results: CorrelationResult[] = [];
  
  const metricDataMap: Record<string, number[]> = {};
  for (const name of metricNames) {
    const data = await fetchMetricData(name);
    metricDataMap[name] = data.map(d => d.value);
  }

  for (let i = 0; i < metricNames.length; i++) {
    for (let j = i + 1; j < metricNames.length; j++) {
      const metricA = metricNames[i];
      const metricB = metricNames[j];
      const dataA = metricDataMap[metricA];
      const dataB = metricDataMap[metricB];

      const minLength = Math.min(dataA.length, dataB.length);
      const alignedA = dataA.slice(0, minLength);
      const alignedB = dataB.slice(0, minLength);

      let pearson = 0;
      let mi = 0;
      let crossCorrResult;
      let laggedDep: LaggedDependency | undefined;

      if (method === 'pearson' || method === 'both') {
        pearson = pearsonCorrelation(alignedA, alignedB);
      }
      if (method === 'mi' || method === 'both') {
        mi = mutualInformation(alignedA, alignedB, 10);
      }

      if (enableLagAnalysis) {
        crossCorrResult = crossCorrelation(alignedA, alignedB, 30);
        const lagResult = detectLaggedDependency(alignedA, alignedB, 30, 0.4);
        laggedDep = {
          hasLaggedCorrelation: lagResult.hasLaggedCorrelation,
          leadingSeries: lagResult.leadingSeries === 'x' ? 'A' : lagResult.leadingSeries === 'y' ? 'B' : 'none',
          lag: lagResult.lag,
          strength: lagResult.strength,
        };
      }

      const maxCorrelation = Math.max(
        Math.abs(pearson),
        mi,
        crossCorrResult ? Math.abs(crossCorrResult.maxCorrelation) : 0
      );
      
      if (maxCorrelation >= threshold || method === 'both') {
        results.push({
          metricA,
          metricB,
          pearson,
          mutualInformation: mi,
          crossCorrelation: crossCorrResult,
          laggedDependency: laggedDep,
          sampleCount: minLength,
        });
      }
    }
  }

  cacheService.set(cacheKey, results, 600);
  return results;
}

export async function computeGraphData(
  method: 'pearson' | 'mi' = 'pearson',
  threshold: number = 0.4,
  topN: number = 100
): Promise<GraphData> {
  const cacheKey = `${CacheKeys.CORRELATION_GRAPH}:${method}:${threshold}:${topN}`;
  const cached = cacheService.get<GraphData>(cacheKey);
  
  if (cached) {
    return cached;
  }

  const correlations = await computeCorrelationMatrix('both', threshold);
  const nodeSet = new Set<string>();
  
  const sortedCorrelations = [...correlations].sort((a, b) => {
    const valA = method === 'pearson' ? Math.abs(a.pearson) : a.mutualInformation;
    const valB = method === 'pearson' ? Math.abs(b.pearson) : b.mutualInformation;
    return valB - valA;
  }).slice(0, topN);

  for (const corr of sortedCorrelations) {
    nodeSet.add(corr.metricA);
    nodeSet.add(corr.metricB);
  }

  const nodeColors: Record<string, string> = {
    'node_cpu_': '#06B6D4',
    'node_memory_': '#8B5CF6',
    'node_network_': '#10B981',
    'node_disk_': '#F59E0B',
    'node_filesystem_': '#EF4444',
    'process_': '#EC4899',
    'http_requests_': '#6366F1',
    'go_': '#14B8A6',
  };

  const nodes: GraphNode[] = Array.from(nodeSet).map(name => {
    let color = '#64748B';
    let type = 'other';
    
    for (const [prefix, c] of Object.entries(nodeColors)) {
      if (name.startsWith(prefix)) {
        color = c;
        type = prefix.replace('_', '');
        break;
      }
    }

    return {
      id: name,
      name,
      type,
      val: 5,
      color,
    };
  });

  const links: GraphEdge[] = sortedCorrelations.map(corr => {
    const value = method === 'pearson' ? Math.abs(corr.pearson) : corr.mutualInformation;
    return {
      source: corr.metricA,
      target: corr.metricB,
      pearson: corr.pearson,
      mutualInformation: corr.mutualInformation,
      value,
    };
  });

  const graphData: GraphData = { nodes, links };
  cacheService.set(cacheKey, graphData, 600);
  
  return graphData;
}

export async function computePairCorrelation(
  metricA: string,
  metricB: string,
  start?: number,
  end?: number,
  maxLag: number = 60
): Promise<{
  pearson: number;
  mutualInformation: number;
  crossCorrelation: any;
  laggedDependency: any;
  dataA: any[];
  dataB: any[];
}> {
  const [dataA, dataB] = await Promise.all([
    fetchMetricData(metricA, start, end),
    fetchMetricData(metricB, start, end),
  ]);

  const minLength = Math.min(dataA.length, dataB.length);
  const alignedA = dataA.slice(0, minLength).map(d => d.value);
  const alignedB = dataB.slice(0, minLength).map(d => d.value);

  const pearson = pearsonCorrelation(alignedA, alignedB);
  const mi = mutualInformation(alignedA, alignedB, 10);
  const crossCorr = crossCorrelation(alignedA, alignedB, maxLag);
  const lagResult = detectLaggedDependency(alignedA, alignedB, maxLag, 0.4);

  const laggedDep = {
    hasLaggedCorrelation: lagResult.hasLaggedCorrelation,
    leadingSeries: lagResult.leadingSeries === 'x' ? 'A' : lagResult.leadingSeries === 'y' ? 'B' : 'none',
    lag: lagResult.lag,
    strength: lagResult.strength,
  };

  return {
    pearson,
    mutualInformation: mi,
    crossCorrelation: crossCorr,
    laggedDependency: laggedDep,
    dataA: dataA.slice(0, minLength),
    dataB: dataB.slice(0, minLength),
  };
}

export async function triggerCompute(force: boolean = false): Promise<{ success: boolean; pairsCount: number }> {
  if (force) {
    const keys = cacheService.getKeys().filter(k => k.startsWith(CacheKeys.CORRELATION_MATRIX));
    keys.forEach(k => cacheService.del(k));
  }
  
  const results = await computeCorrelationMatrix('both', 0);
  return {
    success: true,
    pairsCount: results.length,
  };
}

export async function computeCausalGraph(
  algorithm: 'pc' | 'time-lag' | 'hybrid' = 'hybrid',
  alpha: number = 0.05,
  maxLag: number = 30,
  confidenceThreshold: number = 0.5,
  topN: number = 50
): Promise<CausalDiscoveryResult> {
  const cacheKey = `${CacheKeys.CORRELATION_GRAPH}:causal:${algorithm}:${alpha}:${maxLag}:${confidenceThreshold}:${topN}`;
  const cached = cacheService.get<CausalDiscoveryResult>(cacheKey);
  
  if (cached) {
    return cached;
  }

  const startTime = Date.now();

  let metrics = cacheService.get<any[]>(CacheKeys.METRICS_LIST) || [];
  
  if (metrics.length === 0) {
    await syncMetrics();
    metrics = cacheService.get<any[]>(CacheKeys.METRICS_LIST) || [];
  }
  
  const metricNames = metrics.slice(0, 12).map((m: any) => m.name);
  
  if (metricNames.length < 2) {
    return {
      graph: { nodes: [], edges: [] },
      algorithm,
      confidenceThreshold,
      processingTime: Date.now() - startTime,
      independenceTests: 0,
    };
  }
  
  const metricDataMap: Record<string, number[]> = {};
  for (const name of metricNames) {
    const data = await fetchMetricData(name);
    metricDataMap[name] = data.map(d => d.value);
  }

  const dataMatrix = metricNames.map(name => metricDataMap[name]).filter(arr => arr && arr.length > 0);

  const nodeColors: Record<string, string> = {
    'node_cpu_': '#06B6D4',
    'node_memory_': '#8B5CF6',
    'node_network_': '#10B981',
    'node_disk_': '#F59E0B',
    'node_filesystem_': '#EF4444',
    'process_': '#EC4899',
    'http_requests_': '#6366F1',
    'go_': '#14B8A6',
  };

  const nodes: GraphNode[] = metricNames.map(name => {
    let color = '#64748B';
    let type = 'other';
    
    for (const [prefix, c] of Object.entries(nodeColors)) {
      if (name.startsWith(prefix)) {
        color = c;
        type = prefix.replace('_', '');
        break;
      }
    }

    return {
      id: name,
      name,
      type,
      val: 5,
      color,
    };
  });

  const hybridResult = hybridCausalDiscovery(dataMatrix, metricNames, alpha, maxLag);

  let edgesToUse: Array<{ from: number; to: number; confidence: number; method: 'pc' | 'time-lag' | 'hybrid' }>;
  
  const pcEdges = hybridResult?.pcResult?.directedEdges || [];
  const timeLagEdges = hybridResult?.timeLagEdges || [];
  const combinedEdges = hybridResult?.combinedEdges || [];
  
  if (algorithm === 'pc') {
    edgesToUse = pcEdges.map(e => ({ ...e, method: 'pc' as const }));
  } else if (algorithm === 'time-lag') {
    edgesToUse = timeLagEdges.map(e => ({ ...e, method: 'time-lag' as const }));
  } else {
    edgesToUse = combinedEdges;
  }

  const causalEdges: CausalEdge[] = edgesToUse
    .filter(e => e.confidence >= confidenceThreshold)
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, topN)
    .map(e => {
      const source = metricNames[e.from];
      const target = metricNames[e.to];
      return {
        source,
        target,
        weight: e.confidence,
        confidence: e.confidence,
        method: e.method,
        isDirected: true,
      };
    });

  const uniqueNodes = new Set<string>();
  causalEdges.forEach(e => {
    uniqueNodes.add(e.source);
    uniqueNodes.add(e.target);
  });

  const filteredNodes = nodes.filter(n => uniqueNodes.has(n.id));

  const graph: CausalGraph = {
    nodes: filteredNodes,
    edges: causalEdges,
  };

  const processingTime = Date.now() - startTime;

  const result: CausalDiscoveryResult = {
    graph,
    algorithm,
    confidenceThreshold,
    processingTime,
    independenceTests: hybridResult?.pcResult?.independenceTests || 0,
  };

  cacheService.set(cacheKey, result, 600);
  return result;
}
