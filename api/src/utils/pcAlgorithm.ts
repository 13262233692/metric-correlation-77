import { pearsonCorrelation } from './pearson';
import { crossCorrelation } from './crossCorrelation';

export interface PCResult {
  adjacencyMatrix: boolean[][];
  directedEdges: Array<{ from: number; to: number; confidence: number }>;
  pValues: number[][];
  separationSets: Map<string, number[][]>;
  independenceTests: number;
}

export function partialCorrelation(
  x: number[],
  y: number[],
  z: number[][],
  n: number
): number {
  if (z.length === 0) {
    return pearsonCorrelation(x, y);
  }

  const k = z.length;
  const allVars = [x, y, ...z];
  const m = allVars.length;

  const corrMatrix: number[][] = [];
  for (let i = 0; i < m; i++) {
    corrMatrix[i] = [];
    for (let j = 0; j < m; j++) {
      corrMatrix[i][j] = pearsonCorrelation(allVars[i], allVars[j]);
    }
  }

  const precisionMatrix = invertMatrix(corrMatrix);
  
  const partialCorr = -precisionMatrix[0][1] / Math.sqrt(precisionMatrix[0][0] * precisionMatrix[1][1]);
  
  return partialCorr;
}

function invertMatrix(matrix: number[][]): number[][] {
  const n = matrix.length;
  const augmented: number[][] = [];

  for (let i = 0; i < n; i++) {
    augmented[i] = [...matrix[i], ...Array(n).fill(0)];
    augmented[i][n + i] = 1;
  }

  for (let i = 0; i < n; i++) {
    let pivotRow = i;
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(augmented[j][i]) > Math.abs(augmented[pivotRow][i])) {
        pivotRow = j;
      }
    }

    [augmented[i], augmented[pivotRow]] = [augmented[pivotRow], augmented[i]];

    const pivot = augmented[i][i];
    for (let j = i; j < 2 * n; j++) {
      augmented[i][j] /= pivot;
    }

    for (let j = 0; j < n; j++) {
      if (j !== i) {
        const factor = augmented[j][i];
        for (let k = i; k < 2 * n; k++) {
          augmented[j][k] -= factor * augmented[i][k];
        }
      }
    }
  }

  const inverse: number[][] = [];
  for (let i = 0; i < n; i++) {
    inverse[i] = augmented[i].slice(n);
  }

  return inverse;
}

export function fisherZTransform(r: number, n: number, k: number): number {
  const z = 0.5 * Math.log((1 + r) / (1 - r));
  const se = 1 / Math.sqrt(n - k - 3);
  return Math.abs(z) / se;
}

export function pValueFromZ(zScore: number): number {
  return 2 * (1 - normalCDF(Math.abs(zScore)));
}

function normalCDF(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp(-x * x / 2);
  const prob = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - prob : prob;
}

export function testConditionalIndependence(
  x: number[],
  y: number[],
  z: number[][],
  n: number,
  alpha: number = 0.05
): { independent: boolean; pValue: number; partialCorr: number } {
  const partialCorr = partialCorrelation(x, y, z, n);
  const zScore = fisherZTransform(partialCorr, n, z.length);
  const pValue = pValueFromZ(zScore);

  return {
    independent: pValue > alpha,
    pValue,
    partialCorr,
  };
}

export function pcAlgorithm(
  data: number[][],
  variableNames: string[],
  alpha: number = 0.05,
  maxCondSetSize: number = 3
): PCResult {
  const n = data[0].length;
  const p = data.length;

  const adjacencyMatrix: boolean[][] = [];
  const pValues: number[][] = [];
  for (let i = 0; i < p; i++) {
    adjacencyMatrix[i] = [];
    pValues[i] = [];
    for (let j = 0; j < p; j++) {
      adjacencyMatrix[i][j] = i !== j;
      pValues[i][j] = 0;
    }
  }

  const separationSets = new Map<string, number[][]>();
  let independenceTests = 0;

  for (let d = 0; d <= maxCondSetSize; d++) {
    let changed = false;

    for (let i = 0; i < p; i++) {
      for (let j = i + 1; j < p; j++) {
        if (!adjacencyMatrix[i][j]) continue;

        const neighbors = getNeighbors(i, j, adjacencyMatrix);

        if (neighbors.length < d) continue;

        const combinations = getCombinations(neighbors, d);

        for (const condSet of combinations) {
          independenceTests++;

          const condData = condSet.map(idx => data[idx]);
          const result = testConditionalIndependence(
            data[i],
            data[j],
            condData,
            n,
            alpha
          );

          pValues[i][j] = result.pValue;
          pValues[j][i] = result.pValue;

          if (result.independent) {
            adjacencyMatrix[i][j] = false;
            adjacencyMatrix[j][i] = false;

            const key = `${i}-${j}`;
            if (!separationSets.has(key)) {
              separationSets.set(key, []);
            }
            separationSets.get(key)!.push(condSet);

            changed = true;
            break;
          }
        }
      }
    }

    if (!changed) break;
  }

  const directedEdges = orientEdges(adjacencyMatrix, separationSets, pValues);

  return {
    adjacencyMatrix,
    directedEdges,
    pValues,
    separationSets,
    independenceTests,
  };
}

function getNeighbors(i: number, exclude: number, adj: boolean[][]): number[] {
  const neighbors: number[] = [];
  for (let k = 0; k < adj.length; k++) {
    if (k !== i && k !== exclude && adj[i][k]) {
      neighbors.push(k);
    }
  }
  return neighbors;
}

function getCombinations<T>(arr: T[], k: number): T[][] {
  if (k === 0) return [[]];
  if (arr.length < k) return [];

  const result: T[][] = [];

  for (let i = 0; i <= arr.length - k; i++) {
    const head = arr[i];
    const tailCombinations = getCombinations(arr.slice(i + 1), k - 1);
    for (const tail of tailCombinations) {
      result.push([head, ...tail]);
    }
  }

  return result;
}

function orientEdges(
  adj: boolean[][],
  separationSets: Map<string, number[][]>,
  pValues: number[][]
): Array<{ from: number; to: number; confidence: number }> {
  const p = adj.length;
  const directed: Array<{ from: number; to: number; confidence: number }> = [];
  const directedMatrix: ('none' | 'directed' | 'undirected')[][] = [];

  for (let i = 0; i < p; i++) {
    directedMatrix[i] = [];
    for (let j = 0; j < p; j++) {
      directedMatrix[i][j] = adj[i][j] ? 'undirected' : 'none';
    }
  }

  for (let i = 0; i < p; i++) {
    for (let j = 0; j < p; j++) {
      for (let k = 0; k < p; k++) {
        if (i === j || i === k || j === k) continue;
        if (!adj[i][j] || !adj[j][k] || adj[i][k]) continue;

        const key1 = `${i}-${k}`;
        const sepSet = separationSets.get(key1);

        if (sepSet && !sepSet.some(s => s.includes(j))) {
          directedMatrix[i][j] = 'directed';
          directedMatrix[k][j] = 'directed';
          directedMatrix[j][i] = 'none';
          directedMatrix[j][k] = 'none';

          directed.push({
            from: i, to: j, confidence: 1 - pValues[i][j]
          });
          directed.push({
            from: k, to: j, confidence: 1 - pValues[k][j]
          });
        }
      }
    }
  }

  let changed = true;
  while (changed) {
    changed = false;

    for (let i = 0; i < p; i++) {
      for (let j = 0; j < p; j++) {
        if (directedMatrix[i][j] !== 'undirected') continue;

        if (directedMatrix[j][i] === 'directed') {
          directedMatrix[i][j] = 'none';
          changed = true;
          continue;
        }

        for (let k = 0; k < p; k++) {
          if (directedMatrix[k][i] === 'directed' && directedMatrix[j][k] === 'directed') {
            directedMatrix[i][j] = 'none';
            directedMatrix[j][i] = 'directed';
            directed.push({
              from: j, to: i, confidence: Math.min(1 - pValues[k][i], 1 - pValues[j][k])
            });
            changed = true;
            break;
          }
        }
      }
    }
  }

  for (let i = 0; i < p; i++) {
    for (let j = 0; j < p; j++) {
      if (directedMatrix[i][j] === 'undirected') {
        directed.push({
          from: i, to: j, confidence: 1 - pValues[i][j]
        });
        directed.push({
          from: j, to: i, confidence: 1 - pValues[j][i]
        });
      }
    }
  }

  return directed;
}

export function inferCausalityFromTimeLag(
  data: number[][],
  variableNames: string[],
  maxLag: number = 30
): Array<{ from: number; to: number; confidence: number; lag: number }> {
  const p = data.length;
  const causalEdges: Array<{ from: number; to: number; confidence: number; lag: number }> = [];

  for (let i = 0; i < p; i++) {
    for (let j = i + 1; j < p; j++) {
      const ccResult = crossCorrelation(data[i], data[j], maxLag);
      
      if (ccResult.isLagged && Math.abs(ccResult.maxCorrelation) > 0.4) {
        let from: number, to: number, lag: number;
        
        if (ccResult.bestLag > 0) {
          from = i;
          to = j;
          lag = ccResult.bestLag;
        } else {
          from = j;
          to = i;
          lag = Math.abs(ccResult.bestLag);
        }

        causalEdges.push({
          from,
          to,
          confidence: Math.abs(ccResult.maxCorrelation),
          lag,
        });
      }
    }
  }

  return causalEdges;
}

export function hybridCausalDiscovery(
  data: number[][],
  variableNames: string[],
  alpha: number = 0.05,
  maxLag: number = 30
): {
  pcResult: PCResult;
  timeLagEdges: Array<{ from: number; to: number; confidence: number; lag: number }>;
  combinedEdges: Array<{ from: number; to: number; confidence: number; method: 'pc' | 'time-lag' | 'hybrid' }>;
} {
  const pcResult = pcAlgorithm(data, variableNames, alpha);
  const timeLagEdges = inferCausalityFromTimeLag(data, variableNames, maxLag);

  const combinedEdgesMap = new Map<string, { from: number; to: number; confidence: number; method: 'pc' | 'time-lag' | 'hybrid' }>();

  for (const edge of pcResult.directedEdges) {
    const key = `${edge.from}-${edge.to}`;
    combinedEdgesMap.set(key, { ...edge, method: 'pc' });
  }

  for (const edge of timeLagEdges) {
    const key = `${edge.from}-${edge.to}`;
    const existing = combinedEdgesMap.get(key);
    if (existing) {
      existing.confidence = Math.max(existing.confidence, edge.confidence);
      existing.method = 'hybrid';
    } else {
      combinedEdgesMap.set(key, {
        from: edge.from,
        to: edge.to,
        confidence: edge.confidence,
        method: 'time-lag',
      });
    }
  }

  return {
    pcResult,
    timeLagEdges,
    combinedEdges: Array.from(combinedEdgesMap.values()),
  };
}
