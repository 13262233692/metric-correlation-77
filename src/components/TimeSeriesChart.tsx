import { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import type { MetricDataPoint } from '../../shared/types';

interface TimeSeriesChartProps {
  dataA: MetricDataPoint[];
  dataB: MetricDataPoint[];
  metricAName: string;
  metricBName: string;
}

export function TimeSeriesChart({ dataA, dataB, metricAName, metricBName }: TimeSeriesChartProps) {
  const seriesData = useMemo(() => {
    return {
      a: dataA.map(d => [d.timestamp, d.value]),
      b: dataB.map(d => [d.timestamp, d.value]),
    };
  }, [dataA, dataB]);

  const option = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(15, 23, 42, 0.95)',
      borderColor: '#334155',
      textStyle: { color: '#E2E8F0' },
    },
    legend: {
      data: [metricAName, metricBName],
      textStyle: { color: '#94A3B8' },
      top: 10,
    },
    grid: {
      left: '5%',
      right: '5%',
      top: '18%',
      bottom: '12%',
    },
    xAxis: {
      type: 'time',
      axisLine: { lineStyle: { color: '#475569' } },
      axisLabel: { color: '#94A3B8', fontSize: 10 },
      splitLine: { lineStyle: { color: '#1E293B' } },
    },
    yAxis: [
      {
        type: 'value',
        name: metricAName,
        nameTextStyle: { color: '#06B6D4', fontSize: 10 },
        axisLine: { lineStyle: { color: '#06B6D4' } },
        axisLabel: { color: '#06B6D4', fontSize: 10 },
        splitLine: { lineStyle: { color: '#1E293B' } },
      },
      {
        type: 'value',
        name: metricBName,
        nameTextStyle: { color: '#8B5CF6', fontSize: 10 },
        axisLine: { lineStyle: { color: '#8B5CF6' } },
        axisLabel: { color: '#8B5CF6', fontSize: 10 },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: metricAName,
        type: 'line',
        yAxisIndex: 0,
        data: seriesData.a,
        smooth: true,
        lineStyle: { color: '#06B6D4', width: 2 },
        itemStyle: { color: '#06B6D4' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(6, 182, 212, 0.3)' },
              { offset: 1, color: 'rgba(6, 182, 212, 0)' },
            ],
          },
        },
        showSymbol: false,
      },
      {
        name: metricBName,
        type: 'line',
        yAxisIndex: 1,
        data: seriesData.b,
        smooth: true,
        lineStyle: { color: '#8B5CF6', width: 2 },
        itemStyle: { color: '#8B5CF6' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(139, 92, 246, 0.3)' },
              { offset: 1, color: 'rgba(139, 92, 246, 0)' },
            ],
          },
        },
        showSymbol: false,
      },
    ],
    dataZoom: [
      {
        type: 'inside',
        start: 0,
        end: 100,
      },
      {
        type: 'slider',
        start: 0,
        end: 100,
        bottom: 10,
        height: 20,
        borderColor: '#334155',
        fillerColor: 'rgba(6, 182, 212, 0.2)',
        handleStyle: { color: '#06B6D4' },
        textStyle: { color: '#94A3B8' },
      },
    ],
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
