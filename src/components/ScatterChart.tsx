import { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import type { MetricDataPoint } from '../../shared/types';

interface ScatterChartProps {
  dataA: MetricDataPoint[];
  dataB: MetricDataPoint[];
  metricAName: string;
  metricBName: string;
  pearson: number;
}

export function ScatterChart({ dataA, dataB, metricAName, metricBName, pearson }: ScatterChartProps) {
  const scatterData = useMemo(() => {
    return dataA.map((point, i) => [point.value, dataB[i]?.value || 0]);
  }, [dataA, dataB]);

  const regressionLine = useMemo(() => {
    if (scatterData.length < 2) return [];
    
    const n = scatterData.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    
    for (const [x, y] of scatterData) {
      sumX += x;
      sumY += y;
      sumXY += x * y;
      sumX2 += x * x;
    }
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    const minX = Math.min(...scatterData.map(d => d[0]));
    const maxX = Math.max(...scatterData.map(d => d[0]));
    
    return [
      [minX, slope * minX + intercept],
      [maxX, slope * maxX + intercept],
    ];
  }, [scatterData]);

  const option = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      formatter: (params: any) => {
        if (params.seriesName === '回归线') {
          return `回归线`;
        }
        return `${metricAName}: ${params.value[0].toFixed(2)}<br/>${metricBName}: ${params.value[1].toFixed(2)}`;
      },
      backgroundColor: 'rgba(15, 23, 42, 0.95)',
      borderColor: '#334155',
      textStyle: { color: '#E2E8F0' },
    },
    grid: {
      left: '10%',
      right: '10%',
      top: '15%',
      bottom: '15%',
    },
    xAxis: {
      type: 'value',
      name: metricAName,
      nameTextStyle: {
        color: '#94A3B8',
        fontSize: 12,
      },
      axisLine: { lineStyle: { color: '#475569' } },
      axisLabel: { color: '#94A3B8', fontSize: 10 },
      splitLine: { lineStyle: { color: '#1E293B' } },
    },
    yAxis: {
      type: 'value',
      name: metricBName,
      nameTextStyle: {
        color: '#94A3B8',
        fontSize: 12,
      },
      axisLine: { lineStyle: { color: '#475569' } },
      axisLabel: { color: '#94A3B8', fontSize: 10 },
      splitLine: { lineStyle: { color: '#1E293B' } },
    },
    series: [
      {
        name: '数据点',
        type: 'scatter',
        data: scatterData,
        symbolSize: 8,
        itemStyle: {
          color: {
            type: 'radial',
            x: 0.4,
            y: 0.3,
            r: 0.5,
            colorStops: [
              { offset: 0, color: '#06B6D4' },
              { offset: 1, color: '#0891B2' },
            ],
          },
          opacity: 0.7,
        },
      },
      {
        name: '回归线',
        type: 'line',
        data: regressionLine,
        lineStyle: {
          color: '#F59E0B',
          width: 2,
          type: 'dashed',
        },
        symbol: 'none',
        smooth: false,
      },
    ],
    graphic: {
      type: 'text',
      right: 20,
      top: 20,
      style: {
        text: `Pearson: ${pearson.toFixed(4)}`,
        fill: pearson > 0.7 ? '#8B5CF6' : pearson > 0.4 ? '#F59E0B' : '#64748B',
        fontSize: 16,
        fontWeight: 'bold',
      },
    },
  };

  return (
    <div className="w-full">
      <ReactECharts
        option={option}
        style={{ height: '400px', width: '100%' }}
        opts={{ renderer: 'canvas' }}
      />
    </div>
  );
}
