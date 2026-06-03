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

function pearsonAtLag(x: number[], y: number[], lag: number): number {
  const n = x.length;
  if (Math.abs(lag) >= n) return 0;

  let xShifted: number[];
  let yShifted: number[];

  if (lag >= 0) {
    xShifted = x.slice(lag);
    yShifted = y.slice(0, n - lag);
  } else {
    xShifted = x.slice(0, n + lag);
    yShifted = y.slice(-lag);
  }

  if (xShifted.length < 5) return 0;

  const m = xShifted.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;

  for (let i = 0; i < m; i++) {
    sumX += xShifted[i];
    sumY += yShifted[i];
    sumXY += xShifted[i] * yShifted[i];
    sumX2 += xShifted[i] * xShifted[i];
    sumY2 += yShifted[i] * yShifted[i];
  }

  const numerator = m * sumXY - sumX * sumY;
  const denominator = Math.sqrt((m * sumX2 - sumX * sumX) * (m * sumY2 - sumY * sumY));

  if (denominator === 0) return 0;

  return numerator / denominator;
}

export function crossCorrelation(
  x: number[],
  y: number[],
  maxLag: number = 60
): CrossCorrelationResult {
  if (x.length !== y.length || x.length < 10) {
    return {
      maxCorrelation: 0,
      bestLag: 0,
      correlations: [],
      isLagged: false,
    };
  }

  const correlations: LagCorrelationResult[] = [];
  let maxCorrelation = -1;
  let bestLag = 0;

  for (let lag = -maxLag; lag <= maxLag; lag++) {
    const corr = pearsonAtLag(x, y, lag);
    correlations.push({ lag, correlation: corr });

    if (Math.abs(corr) > Math.abs(maxCorrelation)) {
      maxCorrelation = corr;
      bestLag = lag;
    }
  }

  const zeroLagCorr = pearsonAtLag(x, y, 0);
  const isLagged = Math.abs(maxCorrelation) > Math.abs(zeroLagCorr) * 1.1;

  return {
    maxCorrelation,
    bestLag,
    correlations,
    isLagged,
  };
}

export function detectLaggedDependency(
  x: number[],
  y: number[],
  maxLag: number = 60,
  threshold: number = 0.5
): {
  hasLaggedCorrelation: boolean;
  leadingSeries: 'x' | 'y' | 'none';
  lag: number;
  strength: number;
} {
  const result = crossCorrelation(x, y, maxLag);

  if (Math.abs(result.maxCorrelation) < threshold) {
    return {
      hasLaggedCorrelation: false,
      leadingSeries: 'none',
      lag: 0,
      strength: 0,
    };
  }

  const leadingSeries = result.bestLag > 0 ? 'x' : 'y';

  return {
    hasLaggedCorrelation: result.isLagged,
    leadingSeries,
    lag: Math.abs(result.bestLag),
    strength: Math.abs(result.maxCorrelation),
  };
}

export function normalizedCrossCorrelation(
  x: number[],
  y: number[],
  maxLag: number = 60
): CrossCorrelationResult {
  const meanX = x.reduce((a, b) => a + b, 0) / x.length;
  const meanY = y.reduce((a, b) => a + b, 0) / y.length;

  const stdX = Math.sqrt(x.reduce((sum, val) => sum + (val - meanX) ** 2, 0) / x.length);
  const stdY = Math.sqrt(y.reduce((sum, val) => sum + (val - meanY) ** 2, 0) / y.length);

  if (stdX === 0 || stdY === 0) {
    return {
      maxCorrelation: 0,
      bestLag: 0,
      correlations: [],
      isLagged: false,
    };
  }

  const normalizedX = x.map(v => (v - meanX) / stdX);
  const normalizedY = y.map(v => (v - meanY) / stdY);

  return crossCorrelation(normalizedX, normalizedY, maxLag);
}

export function autoCorrelation(x: number[], maxLag: number = 60): LagCorrelationResult[] {
  const result: LagCorrelationResult[] = [];
  const n = x.length;
  const mean = x.reduce((a, b) => a + b, 0) / n;
  const variance = x.reduce((sum, val) => sum + (val - mean) ** 2, 0) / n;

  if (variance === 0) {
    return Array(maxLag + 1).fill(null).map((_, i) => ({ lag: i, correlation: i === 0 ? 1 : 0 }));
  }

  for (let lag = 0; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i < n - lag; i++) {
      sum += (x[i] - mean) * (x[i + lag] - mean);
    }
    const autocorr = sum / ((n - lag) * variance);
    result.push({ lag, correlation: autocorr });
  }

  return result;
}
