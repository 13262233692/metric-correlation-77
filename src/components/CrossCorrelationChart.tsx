import { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import type { CrossCorrelationResult } from '../../shared/types';

interface CrossCorrelationChartProps {
  data: CrossCorrelationResult;
  metricAName: string;
  metricBName: string;
}

export function CrossCorrelationChart({ data, metricAName, metricBName }: CrossCorrelationChartProps) {
  const chartData = useMemo(() => {
    return data.correlations.map(item => [item.lag, item.correlation]);
  }, [data]);

  const bestLagPoint = useMemo(() => {
    return chartData.find(d => d[0] === data.bestLag);
  }, [chartData, data.bestLag]);

  const option = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      formatter: (params: any) => {
        const lag = params[0].value[0];
        const corr = params[0].value[1];
        let direction = '';
        if (lag > 0) {
          direction = `${metricAName} 领先 ${Math.abs(lag)} 步`;
        } else if (lag < 0) {
          direction = `${metricBName} 领先 ${Math.abs(lag)} 步`;
        } else {
          direction = '同步';
        }
        return `滞后: ${lag}<br/>相关系数: ${corr.toFixed(4)}<br/>${direction}`;
      },
      backgroundColor: 'rgba(15, 23, 42, 0.95)',
      borderColor: '#334155',
      textStyle: { color: '#E2E8F0' },
    },
    grid: {
      left: '8%',
      right: '5%',
      top: '15%',
      bottom: '15%',
    },
    xAxis: {
      type: 'value',
      name: '滞后 (步)',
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
      name: '相关系数',
      nameTextStyle: {
        color: '#94A3B8',
        fontSize: 12,
      },
      min: -1,
      max: 1,
      axisLine: { lineStyle: { color: '#475569' } },
      axisLabel: { color: '#94A3B8', fontSize: 10 },
      splitLine: { lineStyle: { color: '#1E293B' } },
    },
    series: [
      {
        name: '互相关',
        type: 'line',
        data: chartData,
        smooth: true,
        lineStyle: {
          color: '#06B6D4',
          width: 2,
        },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(6, 182, 212, 0.4)' },
              { offset: 1, color: 'rgba(6, 182, 212, 0)' },
            ],
          },
        },
        symbol: 'circle',
        symbolSize: 6,
        itemStyle: {
          color: (params: any) => {
            if (params.data[0] === data.bestLag) {
              return '#F59E0B';
            }
            return '#06B6D4';
          },
        },
        markLine: {
          silent: true,
          symbol: 'none',
          data: [
            { xAxis: 0, lineStyle: { color: '#64748B', type: 'dashed', width: 1 } },
            { yAxis: 0, lineStyle: { color: '#64748B', type: 'dashed', width: 1 } },
          ],
        },
      },
      {
        name: '最佳滞后',
        type: 'scatter',
        data: bestLagPoint ? [bestLagPoint] : [],
        symbol: 'circle',
        symbolSize: 12,
        itemStyle: {
          color: '#F59E0B',
          borderColor: '#fff',
          borderWidth: 2,
        },
        label: {
          show: true,
          position: 'top',
          formatter: `最佳滞后: ${data.bestLag}`,
          color: '#F59E0B',
          fontSize: 12,
          fontWeight: 'bold',
        },
      },
    ],
    graphic: data.isLagged ? [
      {
        type: 'text',
        right: 20,
        top: 20,
        style: {
          text: '检测到滞后关联 ✓',
          fill: '#10B981',
          fontSize: 14,
          fontWeight: 'bold',
        },
      },
    ] : [],
  };

  return (
    <div className="w-full">
      <ReactECharts
        option={option}
        style={{ height: '350px', width: '100%' }}
        opts={{ renderer: 'canvas' }}
      />
    </div>
  );
}
