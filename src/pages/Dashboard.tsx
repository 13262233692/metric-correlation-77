import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Link2, Zap, Clock, GitBranch, ArrowRight } from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { HeatmapChart } from '../components/HeatmapChart';
import { getMetrics, getCorrelationMatrix } from '../lib/api';
import { useAppStore } from '../store/useAppStore';
import type { CorrelationResult, Metric } from '../../shared/types';

export function Dashboard() {
  const navigate = useNavigate();
  const { setMetrics, setCorrelationMatrix, correlationMethod, setCorrelationMethod } = useAppStore();
  const [correlations, setCorrelations] = useState<CorrelationResult[]>([]);
  const [metrics, setMetricsState] = useState<Metric[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [correlationMethod]);

  async function loadData() {
    setIsLoading(true);
    try {
      const [metricsData, correlationData] = await Promise.all([
        getMetrics(),
        getCorrelationMatrix('both', 0),
      ]);
      
      setMetrics(metricsData);
      setMetricsState(metricsData);
      setCorrelationMatrix(correlationData);
      setCorrelations(correlationData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  }

  const strongCorrelations = correlations.filter(c => 
    Math.abs(c.pearson) >= 0.7 || c.mutualInformation >= 0.7
  ).length;

  const weakCorrelations = correlations.filter(c => 
    (Math.abs(c.pearson) >= 0.3 && Math.abs(c.pearson) < 0.5) ||
    (c.mutualInformation >= 0.3 && c.mutualInformation < 0.5)
  ).length;

  const laggedCorrelations = correlations.filter(c => 
    c.laggedDependency?.hasLaggedCorrelation && 
    c.laggedDependency.strength >= 0.5
  ).length;

  const hiddenDependencies = correlations.filter(c => 
    c.laggedDependency?.hasLaggedCorrelation && 
    Math.abs(c.pearson) < 0.3 &&
    c.laggedDependency.strength >= 0.6
  ).length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">仪表板</h1>
        <p className="text-slate-400">监控指标关联性概览和隐藏依赖发现</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <StatCard
          title="指标总数"
          value={metrics.length}
          icon={Activity}
          color="cyan"
          trend={5}
        />
        <StatCard
          title="强关联对数"
          value={strongCorrelations}
          icon={Link2}
          color="purple"
          trend={12}
        />
        <StatCard
          title="滞后关联"
          value={laggedCorrelations}
          icon={GitBranch}
          color="orange"
          trend={8}
        />
        <StatCard
          title="隐藏依赖"
          value={hiddenDependencies}
          icon={Zap}
          color="green"
        />
        <StatCard
          title="平均计算耗时"
          value="1.2s"
          icon={Clock}
          color="cyan"
        />
      </div>

      <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold text-white">关联热力图</h2>
            <p className="text-sm text-slate-400">矩阵形式展示指标间的关联强度</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setCorrelationMethod('pearson')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                correlationMethod === 'pearson'
                  ? 'bg-cyan-500 text-white'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
              }`}
            >
              Pearson
            </button>
            <button
              onClick={() => setCorrelationMethod('mi')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                correlationMethod === 'mi'
                  ? 'bg-purple-500 text-white'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
              }`}
            >
              互信息
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-96">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-500"></div>
          </div>
        ) : (
          <HeatmapChart
            correlations={correlations}
            metrics={metrics}
            method={correlationMethod}
          />
        )}
      </div>

      <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-6">
        <h2 className="text-xl font-semibold text-white mb-4">强关联指标对 Top 5</h2>
        <div className="space-y-3">
          {correlations
            .sort((a, b) => b.mutualInformation - a.mutualInformation)
            .slice(0, 5)
            .map((corr, index) => (
              <div
                key={`${corr.metricA}-${corr.metricB}`}
                onClick={() => navigate(`/metrics/${encodeURIComponent(corr.metricA)}/${encodeURIComponent(corr.metricB)}`)}
                className="flex items-center gap-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700/50 hover:border-purple-500/30 transition-all cursor-pointer group"
              >
                <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center text-purple-400 font-bold text-sm">
                  {index + 1}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-white font-mono text-sm">{corr.metricA}</span>
                    <span className="text-slate-500">⟷</span>
                    <span className="text-white font-mono text-sm">{corr.metricB}</span>
                  </div>
                </div>
                <div className="flex gap-6">
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Pearson</p>
                    <p className={`font-mono font-bold ${
                      Math.abs(corr.pearson) >= 0.7 ? 'text-purple-400' :
                      Math.abs(corr.pearson) >= 0.5 ? 'text-cyan-400' :
                      'text-slate-400'
                    }`}>
                      {corr.pearson.toFixed(4)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">互信息</p>
                    <p className={`font-mono font-bold ${
                      corr.mutualInformation >= 0.7 ? 'text-purple-400' :
                      corr.mutualInformation >= 0.5 ? 'text-cyan-400' :
                      'text-slate-400'
                    }`}>
                      {corr.mutualInformation.toFixed(4)}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 transition-colors" />
                </div>
              </div>
            ))}
        </div>
      </div>

      <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-6">
        <h2 className="text-xl font-semibold text-white mb-2">滞后关联发现 Top 5</h2>
        <p className="text-sm text-slate-400 mb-4">发现传统Pearson系数无法检测到的时间滞后依赖关系</p>
        <div className="space-y-3">
          {correlations
            .filter(c => c.laggedDependency?.hasLaggedCorrelation && c.laggedDependency.strength >= 0.4)
            .sort((a, b) => (b.laggedDependency?.strength || 0) - (a.laggedDependency?.strength || 0))
            .slice(0, 5)
            .map((corr, index) => {
              const leadingMetric = corr.laggedDependency?.leadingSeries === 'A' ? corr.metricA : corr.metricB;
              const laggingMetric = corr.laggedDependency?.leadingSeries === 'A' ? corr.metricB : corr.metricA;
              const lag = corr.laggedDependency?.lag || 0;
              
              return (
                <div
                  key={`lagged-${corr.metricA}-${corr.metricB}`}
                  onClick={() => navigate(`/metrics/${encodeURIComponent(corr.metricA)}/${encodeURIComponent(corr.metricB)}`)}
                  className="flex items-center gap-4 p-4 bg-gradient-to-r from-orange-500/10 to-transparent rounded-xl border border-orange-500/20 hover:border-orange-500/40 transition-all cursor-pointer group"
                >
                  <div className="w-8 h-8 rounded-lg bg-orange-500/20 flex items-center justify-center text-orange-400 font-bold text-sm">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-orange-400 font-mono text-sm">{leadingMetric}</span>
                      <span className="text-orange-500 flex items-center gap-1">
                        <ArrowRight className="w-3 h-3" />
                        领先 {lag} 步
                        <ArrowRight className="w-3 h-3" />
                      </span>
                      <span className="text-white font-mono text-sm">{laggingMetric}</span>
                    </div>
                  </div>
                  <div className="flex gap-4 items-center">
                    <div className="text-right">
                      <p className="text-xs text-slate-500">同步Pearson</p>
                      <p className={`font-mono font-bold ${
                        Math.abs(corr.pearson) >= 0.5 ? 'text-cyan-400' :
                        Math.abs(corr.pearson) >= 0.3 ? 'text-yellow-400' :
                        'text-slate-500'
                      }`}>
                        {corr.pearson.toFixed(4)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">最大滞后相关</p>
                      <p className="font-mono font-bold text-orange-400">
                        {corr.crossCorrelation?.maxCorrelation.toFixed(4) || '0.0000'}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-orange-400 transition-colors" />
                  </div>
                </div>
              );
            })}
          {correlations.filter(c => c.laggedDependency?.hasLaggedCorrelation && c.laggedDependency.strength >= 0.4).length === 0 && (
            <div className="text-center py-8 text-slate-500">
              <GitBranch className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>暂未检测到明显的滞后关联</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
