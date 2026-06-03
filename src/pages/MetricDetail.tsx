import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, TrendingUp } from 'lucide-react';
import { ScatterChart } from '../components/ScatterChart';
import { TimeSeriesChart } from '../components/TimeSeriesChart';
import { CrossCorrelationChart } from '../components/CrossCorrelationChart';
import { getPairCorrelation } from '../lib/api';
import type { MetricDataPoint, CrossCorrelationResult, LaggedDependency } from '../../shared/types';

export function MetricDetail() {
  const { metricA, metricB } = useParams<{ metricA: string; metricB: string }>();
  const navigate = useNavigate();
  
  const [isLoading, setIsLoading] = useState(true);
  const [data, setData] = useState<{
    pearson: number;
    mutualInformation: number;
    crossCorrelation: CrossCorrelationResult;
    laggedDependency: LaggedDependency;
    dataA: MetricDataPoint[];
    dataB: MetricDataPoint[];
  } | null>(null);

  useEffect(() => {
    if (metricA && metricB) {
      loadData(decodeURIComponent(metricA), decodeURIComponent(metricB));
    }
  }, [metricA, metricB]);

  async function loadData(ma: string, mb: string) {
    setIsLoading(true);
    try {
      const result = await getPairCorrelation(ma, mb);
      setData(result);
    } catch (error) {
      console.error('Failed to load metric detail:', error);
    } finally {
      setIsLoading(false);
    }
  }

  const getCorrelationStrength = (value: number, isPearson: boolean) => {
    const absValue = isPearson ? Math.abs(value) : value;
    if (absValue >= 0.7) return { label: '强关联', color: 'text-purple-400', bg: 'bg-purple-500/20' };
    if (absValue >= 0.5) return { label: '中等关联', color: 'text-cyan-400', bg: 'bg-cyan-500/20' };
    if (absValue >= 0.3) return { label: '弱关联', color: 'text-green-400', bg: 'bg-green-500/20' };
    return { label: '无关联', color: 'text-slate-400', bg: 'bg-slate-500/20' };
  };

  const decodedMetricA = metricA ? decodeURIComponent(metricA) : '';
  const decodedMetricB = metricB ? decodeURIComponent(metricB) : '';

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/correlation')}
          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-all"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-white">指标关联详情</h1>
          <p className="text-slate-400 text-sm">深度分析两个指标之间的相关性</p>
        </div>
      </div>

      <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="px-4 py-2 bg-cyan-500/20 rounded-lg border border-cyan-500/30">
              <span className="text-cyan-400 font-mono text-sm">{decodedMetricA}</span>
            </div>
            <span className="text-slate-500 text-2xl">⟷</span>
            <div className="px-4 py-2 bg-purple-500/20 rounded-lg border border-purple-500/30">
              <span className="text-purple-400 font-mono text-sm">{decodedMetricB}</span>
            </div>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-500"></div>
        </div>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Pearson</h3>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getCorrelationStrength(data.pearson, true).bg} ${getCorrelationStrength(data.pearson, true).color}`}>
                  {getCorrelationStrength(data.pearson, true).label}
                </span>
              </div>
              <div className="text-center py-4">
                <span className={`text-4xl font-bold ${getCorrelationStrength(data.pearson, true).color}`}>
                  {data.pearson.toFixed(4)}
                </span>
              </div>
              <p className="text-xs text-slate-400 text-center">
                线性相关系数
              </p>
            </div>

            <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">互信息</h3>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getCorrelationStrength(data.mutualInformation, false).bg} ${getCorrelationStrength(data.mutualInformation, false).color}`}>
                  {getCorrelationStrength(data.mutualInformation, false).label}
                </span>
              </div>
              <div className="text-center py-4">
                <span className={`text-4xl font-bold ${getCorrelationStrength(data.mutualInformation, false).color}`}>
                  {data.mutualInformation.toFixed(4)}
                </span>
              </div>
              <p className="text-xs text-slate-400 text-center">
                非线性依赖
              </p>
            </div>

            <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  最大滞后相关
                </h3>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${data.crossCorrelation.isLagged ? 'bg-green-500/20 text-green-400' : 'bg-slate-500/20 text-slate-400'}`}>
                  {data.crossCorrelation.isLagged ? '检测到滞后' : '同步'}
                </span>
              </div>
              <div className="text-center py-4">
                <span className={`text-4xl font-bold ${getCorrelationStrength(data.crossCorrelation.maxCorrelation, true).color}`}>
                  {data.crossCorrelation.maxCorrelation.toFixed(4)}
                </span>
              </div>
              <p className="text-xs text-slate-400 text-center">
                滞后 {data.crossCorrelation.bestLag} 步
              </p>
            </div>

            <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  领先指标
                </h3>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${data.laggedDependency.hasLaggedCorrelation ? 'bg-orange-500/20 text-orange-400' : 'bg-slate-500/20 text-slate-400'}`}>
                  {data.laggedDependency.hasLaggedCorrelation ? '因果关系' : '无关'}
                </span>
              </div>
              <div className="text-center py-4">
                <span className="text-2xl font-bold text-orange-400">
                  {data.laggedDependency.leadingSeries === 'A' ? decodedMetricA.slice(0, 15) + '...' : 
                   data.laggedDependency.leadingSeries === 'B' ? decodedMetricB.slice(0, 15) + '...' : '无'}
                </span>
              </div>
              <p className="text-xs text-slate-400 text-center">
                领先 {data.laggedDependency.lag} 个时间步
              </p>
            </div>
          </div>

          <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">散点图分析</h3>
            <ScatterChart
              dataA={data.dataA}
              dataB={data.dataB}
              metricAName={decodedMetricA}
              metricBName={decodedMetricB}
              pearson={data.pearson}
            />
          </div>

          <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">滞后互相关分析</h3>
            <p className="text-sm text-slate-400 mb-4">
              检测两个指标之间是否存在时间滞后的关联关系。正滞后表示指标A领先，负滞后表示指标B领先。
            </p>
            <CrossCorrelationChart
              data={data.crossCorrelation}
              metricAName={decodedMetricA}
              metricBName={decodedMetricB}
            />
          </div>

          <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">时间序列对比</h3>
            <TimeSeriesChart
              dataA={data.dataA}
              dataB={data.dataB}
              metricAName={decodedMetricA}
              metricBName={decodedMetricB}
            />
          </div>

          <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">分析说明</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-3">
                <h4 className="text-cyan-400 font-medium">Pearson 相关系数解读</h4>
                <ul className="text-sm text-slate-400 space-y-2">
                  <li>• <span className="text-purple-400">|r| ≥ 0.7</span>: 强线性相关</li>
                  <li>• <span className="text-cyan-400">0.5 ≤ |r| {'<'} 0.7</span>: 中等线性相关</li>
                  <li>• <span className="text-green-400">0.3 ≤ |r| {'<'} 0.5</span>: 弱线性相关</li>
                  <li>• <span className="text-slate-400">|r| {'<'} 0.3</span>: 无线性相关</li>
                </ul>
              </div>
              <div className="space-y-3">
                <h4 className="text-purple-400 font-medium">互信息解读</h4>
                <ul className="text-sm text-slate-400 space-y-2">
                  <li>• <span className="text-purple-400">MI ≥ 0.7</span>: 强非线性依赖</li>
                  <li>• <span className="text-cyan-400">0.5 ≤ MI {'<'} 0.7</span>: 中等非线性依赖</li>
                  <li>• <span className="text-green-400">0.3 ≤ MI {'<'} 0.5</span>: 弱非线性依赖</li>
                  <li>• <span className="text-slate-400">MI {'<'} 0.3</span>: 无明显依赖</li>
                </ul>
              </div>
              <div className="space-y-3">
                <h4 className="text-orange-400 font-medium">滞后关联解读</h4>
                <ul className="text-sm text-slate-400 space-y-2">
                  <li>• <span className="text-orange-400">滞后 {'>'} 0</span>: 指标A领先于指标B</li>
                  <li>• <span className="text-cyan-400">滞后 = 0</span>: 两个指标同步变化</li>
                  <li>• <span className="text-green-400">滞后 {'<'} 0</span>: 指标B领先于指标A</li>
                  <li>• <span className="text-slate-400">峰值位置</span>: 最大相关性对应的滞后步长</li>
                </ul>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="flex items-center justify-center h-96">
          <p className="text-slate-400">未找到数据</p>
        </div>
      )}
    </div>
  );
}
