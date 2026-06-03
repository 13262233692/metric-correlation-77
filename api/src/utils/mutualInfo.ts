export function entropy(probabilities: number[]): number {
  let e = 0;
  for (const p of probabilities) {
    if (p > 0) {
      e -= p * Math.log2(p);
    }
  }
  return e;
}

export function histogram(data: number[], bins: number = 10): number[] {
  if (data.length === 0) return Array(bins).fill(0);

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const binWidth = range / bins;

  const hist = Array(bins).fill(0);
  for (const value of data) {
    let binIndex = Math.floor((value - min) / binWidth);
    if (binIndex >= bins) binIndex = bins - 1;
    if (binIndex < 0) binIndex = 0;
    hist[binIndex]++;
  }

  return hist;
}

export function jointHistogram(x: number[], y: number[], bins: number = 10): number[][] {
  if (x.length !== y.length || x.length === 0) {
    return Array(bins).fill(null).map(() => Array(bins).fill(0));
  }

  const minX = Math.min(...x);
  const maxX = Math.max(...x);
  const minY = Math.min(...y);
  const maxY = Math.max(...y);

  const rangeX = maxX - minX || 1;
  const rangeY = maxY - minY || 1;

  const binWidthX = rangeX / bins;
  const binWidthY = rangeY / bins;

  const jointHist: number[][] = Array(bins).fill(null).map(() => Array(bins).fill(0));

  for (let i = 0; i < x.length; i++) {
    let binX = Math.floor((x[i] - minX) / binWidthX);
    let binY = Math.floor((y[i] - minY) / binWidthY);

    if (binX >= bins) binX = bins - 1;
    if (binX < 0) binX = 0;
    if (binY >= bins) binY = bins - 1;
    if (binY < 0) binY = 0;

    jointHist[binX][binY]++;
  }

  return jointHist;
}

export function mutualInformation(x: number[], y: number[], bins: number = 10): number {
  if (x.length !== y.length || x.length === 0) {
    return 0;
  }

  const n = x.length;
  const histX = histogram(x, bins);
  const histY = histogram(y, bins);
  const jointHist = jointHistogram(x, y, bins);

  const probX = histX.map(count => count / n);
  const probY = histY.map(count => count / n);

  const hX = entropy(probX);
  const hY = entropy(probY);

  let hXY = 0;
  for (let i = 0; i < bins; i++) {
    for (let j = 0; j < bins; j++) {
      const p = jointHist[i][j] / n;
      if (p > 0) {
        hXY -= p * Math.log2(p);
      }
    }
  }

  const mi = hX + hY - hXY;

  const maxH = Math.max(hX, hY);
  if (maxH === 0) return 0;

  return Math.max(0, Math.min(1, mi / maxH));
}
