import { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import type { CorrelationResult, Metric } from '../../shared/types';

interface HeatmapChartProps {
  correlations: CorrelationResult[];
  metrics: Metric[];
  method: 'pearson' | 'mi';
}

export function HeatmapChart({ correlations, metrics, method }: HeatmapChartProps) {
  const heatmapData = useMemo(() => {
    const metricNames = metrics.slice(0, 10).map(m => m.name);
    const data: [number, number, number][] = [];
    
    const correlationMap = new Map<string, number>();
    correlations.forEach(c => {
      const key = `${c.metricA}-${c.metricB}`;
      const value = method === 'pearson' ? Math.abs(c.pearson) : c.mutualInformation;
      correlationMap.set(key, value);
      correlationMap.set(`${c.metricB}-${c.metricA}`, value);
    });

    metricNames.forEach((nameA, i) => {
      metricNames.forEach((nameB, j) => {
        if (i === j) {
          data.push([i, j, 1]);
        } else {
          const value = correlationMap.get(`${nameA}-${nameB}`) || 0;
          data.push([i, j, value]);
        }
      });
    });

    return { data, metricNames };
  }, [correlations, metrics, method]);

  const option = {
    backgroundColor: 'transparent',
    tooltip: {
      position: 'top',
      formatter: (params: any) => {
        const value = params.value[2];
        return `${heatmapData.metricNames[params.value[0]]}<br/>${heatmapData.metricNames[params.value[1]]}<br/>${method === 'pearson' ? 'Pearson' : '互信息'}: ${value.toFixed(4)}`;
      },
      backgroundColor: 'rgba(15, 23, 42, 0.95)',
      borderColor: '#334155',
      textStyle: { color: '#E2E8F0' },
    },
    grid: {
      left: '15%',
      right: '10%',
      top: '10%',
      bottom: '15%',
    },
    xAxis: {
      type: 'category',
      data: heatmapData.metricNames,
      axisLabel: {
        color: '#94A3B8',
        fontSize: 9,
        rotate: 45,
        interval: 0,
      },
      axisLine: { lineStyle: { color: '#475569' } },
      splitArea: { show: true, areaStyle: { color: ['rgba(30, 41, 59, 0.5)', 'transparent'] } },
    },
    yAxis: {
      type: 'category',
      data: heatmapData.metricNames,
      axisLabel: {
        color: '#94A3B8',
        fontSize: 9,
      },
      axisLine: { lineStyle: { color: '#475569' } },
      splitArea: { show: true, areaStyle: { color: ['rgba(30, 41, 59, 0.5)', 'transparent'] } },
    },
    visualMap: {
      min: 0,
      max: 1,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: '0%',
      textStyle: { color: '#94A3B8' },
      inRange: {
        color: ['#1E293B', '#06B6D4', '#8B5CF6'],
      },
    },
    series: [
      {
        name: method === 'pearson' ? 'Pearson相关系数' : '互信息',
        type: 'heatmap',
        data: heatmapData.data,
        label: {
          show: false,
        },
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowColor: 'rgba(6, 182, 212, 0.5)',
          },
        },
      },
    ],
  };

  return (
    <div className="w-full">
      <ReactECharts
        option={option}
        style={{ height: '500px', width: '100%' }}
        opts={{ renderer: 'canvas' }}
      />
    </div>
  );
}
